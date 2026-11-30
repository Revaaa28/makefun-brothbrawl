// Playtest BROTHBRAWL in headless Chromium: real keys through the real menus
// for both human players, a feedback-driven campaign fight to a ledger, an
// AI-vs-AI demo best-of-3 to a declared winner, then the four staged shots
// from shots.json (plus the cover-B variant for an eyeball pick). Live
// captures go to playtest-frames/ — screenshots/ only ever holds the four
// staged shots. Usage: node playtest.mjs <baseUrl>
import { chromium } from '/home/hatch/workspace/tools/pwcli/node_modules/playwright/index.mjs';
import fs from 'node:fs';

const base = process.argv[2] ?? 'http://localhost:8093';
const root = '/home/hatch/workspace/mf-fighting-build-v3';
const framesDir = root + '/playtest-frames';
const shotsDir = root + '/screenshots';
fs.mkdirSync(framesDir, { recursive: true });
fs.mkdirSync(shotsDir, { recursive: true });

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  ${detail ?? ''}`);
}

const browser = await chromium.launch({ args: ['--no-sandbox'] });
const requests = [];
const errors = [];

function newPage() {
  return browser.newPage({ viewport: { width: 1280, height: 720 } }).then(async (page) => {
    page.on('request', (r) => requests.push(r.url()));
    page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });
    return page;
  });
}

const G = (page) => page.evaluate(() => window.__game.state());
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(page, fn, timeoutMs, label) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await fn()) return true;
    await sleep(250);
  }
  throw new Error(`timeout waiting for ${label}`);
}

// ---- Page 1: title + versus 2P with real keys ----
async function versusChecks() {
  const page = await newPage();
  await page.goto(base + '/');
  await sleep(800);
  let s = await G(page);
  check('title loads', s.screen === 'title', `screen=${s.screen}`);
  // Menu: VERSUS is item 0; F selects it.
  await page.keyboard.press('KeyF');
  await sleep(400);
  s = await G(page);
  check('select screen opens', s.screen === 'select', `screen=${s.screen}`);
  // P1 cursor starts at 0 (BULUK); MEI is index 2: D, D, then F locks.
  await page.keyboard.press('KeyD');
  await page.keyboard.press('KeyD');
  await page.keyboard.press('KeyF');
  await sleep(200);
  // P2 cursor starts at 1 (CILI); BULUK is index 0: ArrowLeft, then K locks.
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('KeyK');
  await sleep(600);
  s = await G(page);
  check('versus fight starts', s.screen === 'fight' && s.a?.id === 'mei' && s.b?.id === 'buluk', `screen=${s.screen} a=${s.a?.id} b=${s.b?.id}`);
  await waitFor(page, async () => (await G(page)).phase === 'fight', 5000, 'fight phase');
  // P1 walks right: x should grow.
  const x0 = (await G(page)).a.x;
  await page.keyboard.down('KeyD');
  await sleep(700);
  await page.keyboard.up('KeyD');
  const x1 = (await G(page)).a.x;
  check('P1 walks', x1 > x0, `${x0} -> ${x1}`);
  // P1 jabs: F, then the state should read attack within a beat. Poll:
  // under five parallel pages the game can run ahead of wall time, so a
  // single sample at a fixed delay can miss a short jab.
  await page.keyboard.press('KeyF');
  let jabbed = false;
  try { jabbed = await waitFor(page, async () => (await G(page)).a.state === 'attack', 600, 'P1 jab'); } catch { jabbed = false; }
  s = await G(page);
  check('P1 jab fires', jabbed, `state=${s.a.state}`);
  await sleep(800);
  // P1 guards: hold S, state should read guard.
  await page.keyboard.down('KeyS');
  await sleep(200);
  s = await G(page);
  check('P1 guard holds', s.a.state === 'guard', `state=${s.a.state}`);
  await page.keyboard.up('KeyS');
  // P2 walks left and jabs.
  const bx0 = (await G(page)).b.x;
  await page.keyboard.down('ArrowLeft');
  await sleep(700);
  await page.keyboard.up('ArrowLeft');
  const bx1 = (await G(page)).b.x;
  check('P2 walks', bx1 < bx0, `${bx0} -> ${bx1}`);
  await page.keyboard.press('KeyK');
  let jabbed2 = false;
  try { jabbed2 = await waitFor(page, async () => (await G(page)).b.state === 'attack', 600, 'P2 jab'); } catch { jabbed2 = false; }
  s = await G(page);
  check('P2 jab fires', jabbed2, `state=${s.b.state}`);
  await sleep(500);
  // P1 throws at a guarding P2: the throw must land (unblockable). First
  // close the gap — the walks above leave the pair anywhere from 18 to
  // 100+ px apart depending on page timing, and a throw only reaches 52.
  for (let i = 0; i < 20; i += 1) {
    s = await G(page);
    if (Math.abs(s.a.x - s.b.x) <= 110) break;
    await page.keyboard.down('KeyD');
    await sleep(300);
    await page.keyboard.up('KeyD');
    await sleep(100);
  }
  s = await G(page);
  check('P1 closes in for the throw', Math.abs(s.a.x - s.b.x) <= 120, `gap=${Math.abs(s.a.x - s.b.x)}`);
  const hpBefore = s.b.hp;
  await page.keyboard.down('ArrowDown'); // P2 holds guard
  await sleep(150);
  await page.keyboard.press('KeyR'); // P1 throw
  let threw = false;
  try {
    threw = await waitFor(page, async () => {
      const log = await page.evaluate(() => window.__game.match.log.map((e) => e.type));
      return log.includes('throw');
    }, 4000, 'P1 throw lands');
  } catch { threw = false; }
  await page.keyboard.up('ArrowDown');
  s = await G(page);
  check('P1 throw beats guard', threw && s.b.hp < hpBefore, `throw=${threw} hp ${hpBefore} -> ${s.b.hp}`);
  await sleep(500);
  // A live frame for the eyeball pile.
  await page.screenshot({ path: framesDir + '/0-live-versus.jpg', type: 'jpeg', quality: 88 });
  await page.close();
}

// ---- Page 2: campaign, driven by a feedback bot with real keys ----
async function campaignChecks() {
  const page = await newPage();
  await page.goto(base + '/');
  await sleep(800);
  // Menu: S, S to CAMPAIGN (item 2), F selects.
  await page.keyboard.press('KeyS');
  await page.keyboard.press('KeyS');
  await page.keyboard.press('KeyF');
  await sleep(400);
  let s = await G(page);
  check('campaign select opens', s.screen === 'select', `screen=${s.screen}`);
  // P1 locks BULUK (cursor 0, F). Rival is pre-locked; the fight starts.
  await page.keyboard.press('KeyF');
  await sleep(600);
  s = await G(page);
  check('campaign fight starts', s.screen === 'fight' && s.a?.id === 'buluk', `screen=${s.screen} a=${s.a?.id} b=${s.b?.id}`);
  await waitFor(page, async () => (await G(page)).phase === 'fight', 5000, 'fight phase');
  // Feedback bot: approach when far, strike when in range, guard sometimes.
  const start = Date.now();
  let lastAction = 0;
  let won = false;
  while (Date.now() - start < 300000) {
    s = await G(page);
    if (s.screen === 'ledger') { won = s.winner === 'buluk'; break; }
    if (s.screen !== 'fight') { await sleep(300); continue; }
    if (s.phase !== 'fight') { await sleep(300); continue; }
    const now = Date.now();
    if (now - lastAction < 260) { await sleep(60); continue; }
    lastAction = now;
    const gap = Math.abs(s.a.x - s.b.x);
    if (gap > 190) {
      const dir = s.b.x > s.a.x ? 'KeyD' : 'KeyA';
      await page.keyboard.down(dir);
      await sleep(240);
      await page.keyboard.up(dir);
    } else if (Math.random() < 0.14) {
      await page.keyboard.down('KeyS');
      await sleep(300);
      await page.keyboard.up('KeyS');
    } else if (s.a.meter >= 50 && Math.random() < 0.4) {
      await page.keyboard.press('KeyH');
    } else {
      await page.keyboard.press(Math.random() < 0.55 ? 'KeyF' : 'KeyG');
    }
  }
  s = await G(page);
  check('campaign reaches a ledger', s.screen === 'ledger', `screen=${s.screen} winner=${s.winner} log=${s.log}`);
  check('campaign ledger names a winner', !!s.winner, `winner=${s.winner}`);
  await page.screenshot({ path: framesDir + '/0-live-ledger.jpg', type: 'jpeg', quality: 88 });
  await page.close();
}

// ---- Page 3: demo AI-vs-AI best-of-3 ----
async function demoChecks() {
  const page = await newPage();
  await page.goto(base + '/');
  await sleep(800);
  await page.keyboard.press('KeyM');
  await sleep(600);
  let s = await G(page);
  check('demo starts', s.screen === 'fight', `screen=${s.screen}`);
  await waitFor(page, async () => {
    const st = await G(page);
    return st.screen === 'ledger';
  }, 300000, 'demo ledger');
  s = await G(page);
  check('demo best-of-3 completes', s.screen === 'ledger' && !!s.winner, `winner=${s.winner} log=${s.log}`);
  const log = await page.evaluate(() => window.__game.match.log.map((e) => e.type));
  const types = [...new Set(log)];
  check('demo log shows hits', types.includes('hit'), `types=${types.join(',')}`);
  check('demo log shows a block or clash', types.includes('block') || types.includes('clash'), `types=${types.join(',')}`);
  await page.screenshot({ path: framesDir + '/0-live-demo.jpg', type: 'jpeg', quality: 88 });
  await page.close();
}

// ---- Page 4: staged shots ----
async function shotChecks() {
  const shots = JSON.parse(fs.readFileSync(root + '/shots.json', 'utf8'));
  const page = await newPage();
  for (const shot of shots) {
    await page.goto(base + '/' + shot.query);
    await waitFor(page, async () => {
      const st = await G(page);
      return st.shotReady === true;
    }, 60000, `shot ${shot.name}`);
    const st = await G(page);
    if (st.shotError) throw new Error(`shot ${shot.name}: ${st.shotError}`);
    await page.screenshot({ path: shotsDir + '/' + shot.name, type: 'jpeg', quality: 92 });
    const size = fs.statSync(shotsDir + '/' + shot.name).size;
    check(`shot ${shot.name} within caps`, size <= 262144, `${size} bytes`);
  }
  // Cover-B variant for the eyeball pick (lives in playtest-frames, not screenshots/).
  await page.goto(base + '/?shot=coverb&seed=11');
  await waitFor(page, async () => (await G(page)).shotReady === true, 60000, 'coverb');
  const stb = await G(page);
  check('coverb stages (block variant)', !stb.shotError, stb.shotError ?? 'ok');
  await page.screenshot({ path: framesDir + '/1-coverb.jpg', type: 'jpeg', quality: 92 });
  await page.close();
}

// ---- Mirror match check (same fighter both sides) ----
async function mirrorCheck() {
  const page = await newPage();
  await page.goto(base + '/');
  await sleep(800);
  await page.keyboard.press('KeyF');
  await sleep(400);
  // P1 locks BULUK (cursor 0). P2 cursor to 0 (ArrowLeft from 1), locks BULUK.
  await page.keyboard.press('KeyF');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('KeyK');
  await sleep(600);
  const s = await G(page);
  check('mirror match tints side 2', s.screen === 'fight' && s.b?.mirror === true, `screen=${s.screen} mirror=${s.b?.mirror}`);
  await page.close();
}

await Promise.all([versusChecks(), campaignChecks(), demoChecks(), shotChecks(), mirrorCheck()]).catch((e) => {
  console.log('PLAYTEST ERROR', e.message);
});

const external = requests.filter((u) => !u.startsWith(base) && !u.startsWith('http://localhost') && !u.startsWith('http://127.0.0.1'));
check('zero external requests', external.length === 0, `${requests.length} requests, ${external.length} external`);
check('zero console/page errors', errors.length === 0, errors.slice(0, 3).join(' | '));

await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks pass`);
if (failed.length > 0) process.exitCode = 1;
