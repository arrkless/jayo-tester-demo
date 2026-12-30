'use strict';
// Master release regression gate. The required checks are deliberately explicit:
// a wildcard test discovery must never silently drop a map check.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const repo = path.resolve(__dirname, "..");
const gate = "tests/master-map-fixes.cjs";
const tests = [
  "tests/latest-main-arenas.cjs",
  "tests/latest-main-arena-mobile-camera.cjs",
  "tests/latest-main-arena-preview-transition.cjs",
  "tests/latest-main-arena-start.cjs"
];
const browser = "scripts/check-mobile-selection.cjs";
const arenas = ['sunstone', 'future', 'coliseum', 'jade', 'paradise'];
const unitDefault = "site";
const browserDefault = "previews/latest-main";
const workflow = ".github/workflows/deploy.yml";
const mobileWorkflow = ".github/workflows/mobile-qa.yml";

function readRequired(file) {
  const full = path.join(repo, file);
  assert(fs.existsSync(full) && fs.statSync(full).isFile(), 'MASTER MAP FIXES: required file missing: ' + file);
  return fs.readFileSync(full, 'utf8');
}
function preflight() {
  for (const file of [...tests, browser]) readRequired(file);
  const ci = readRequired(workflow);
  const mobile = readRequired(mobileWorkflow);
  assert.match(mobile, /^on:\s*\n  workflow_dispatch:\s*\npermissions:/m, 'MASTER MAP FIXES: mobile QA must be manual-only');
  assert(mobile.includes('node ' + gate + ' --browser ' + browserDefault), 'MASTER MAP FIXES: manual mobile browser gate removed');
  assert(!ci.includes('mobile-qa:') && !ci.includes('playwright'), 'MASTER MAP FIXES: browser QA leaked into automatic deploy');
  assert(!/continue-on-error:\s*true/.test(mobile), 'MASTER MAP FIXES: manual QA must not ignore failures');
  assert(!/continue-on-error:\s*true/.test(ci), 'MASTER MAP FIXES: workflow must not ignore failing checks');
  assert(/\n  pull_request:\s*\n\s+branches:\s*\[main\]/.test(ci), 'MASTER MAP FIXES: required checks must run against pull requests to main');
  const release = readRequired('scripts/check-release.sh');
  assert(release.includes('node ' + gate + ' "$destination"'), 'MASTER MAP FIXES: required unit gate removed from release script');
  assert(ci.includes('bash scripts/check-release.sh site'), 'MASTER MAP FIXES: build no longer tests the actual release artifact');
  const deploy = ci.split(/\n  deploy:\s*\n/)[1] || '';
  assert(/needs:\s*\[\s*build\s*\]/.test(deploy), 'MASTER MAP FIXES: Pages deploy must depend on verified build');
  assert(!/^\s*if:\s*always\(\)/m.test(deploy), 'MASTER MAP FIXES: publication must not bypass failed gates');
  assert(deploy.includes("if: github.event_name != 'pull_request' && github.ref == 'refs/heads/main'"), 'MASTER MAP FIXES: only verified main may publish, never a PR');
}
function run(file, root) {
  const result = spawnSync(process.execPath, [path.join(repo, file), root], {
    cwd: repo, env: process.env, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024,
    timeout: 11 * 60 * 1000
  });
  process.stdout.write(result.stdout || '');
  process.stderr.write(result.stderr || '');
  if (result.error) throw result.error;
  assert.equal(result.status, 0, 'MASTER MAP FIXES: failed ' + file);
  return result.stdout || '';
}
function verifyUnit(root) {
  const selection = run(tests[0], root);
  assert.match(selection, /MAP FIXES PASS: 150 ordered preview pairs across 6 widths, 30 map-start paths/);
  assert.match(selection, /five 10-second thumbnail pans before selection, safe overscan and reduced motion/);
  const camera = run(tests[1], root);
  const rows = camera.split(/\r?\n/).filter(line => line.startsWith('{')).map(JSON.parse);
  assert.deepEqual(rows.map(row => row.id).sort(), [...arenas].sort(), 'all five actual GLBs must be checked');
  for (const row of rows) {
    assert(row.cases >= 63936 && row.hidden > 0, row.id + ': missing camera coverage');
    assert(row.viewports.length >= 9, row.id + ': missing mobile viewport coverage');
    for (const [w, h] of [[376,509],[613,304]]) assert(row.viewports.some(v => v[0] === w && v[1] === h), row.id + ': missing actual battle canvas');
    assert(row.triangles <= 200000 && row.peakDraws <= 40, row.id + ': exceeded mobile geometry budget');
  }
  assert(rows.reduce((sum,row) => sum + row.cases, 0) >= 319680);
  assert.match(camera, /PASS: all 5 arenas \d+ camera states/);
  const transition = run(tests[2], root);
  assert.match(transition, /PASS: 25 ordered preview pairs, slow-fetch rapid taps, obsolete decode, first-frame visibility, and preview-to-battle transition/);
  for (const id of arenas) assert(transition.includes('CUTAWAY RENDERER ' + id + ': 96 fixed camera states, 16 dodge-pan shifts'), id + ': missing actual renderer cutout coverage');
  assert.match(transition, /CUTAWAY RENDERER PASS: all 5 arenas, 480 fixed camera states, 80 dodge-pan shifts, exact visible index ranges, protected geometry, full preview\/overview and restored battle cutouts/);
  const startup = run(tests[3], root);
  assert.match(startup, /PASS: 5 chosen-map readiness gates, wrong-map\/timeout\/GPU failure/);
  console.log('MASTER MAP FIXES PASS: all five pre-selection pans, 150 picker transitions, 30 starts, >=319680 camera states, renderer handoff');
}
function verifyBrowser(root) {
  const output = run(browser, root);
  // Require actual recorded browser passes before AND after the athlete-selection test.
  const marker = size => 'MAP THUMBNAILS PASS: ' + size + ' all five panning before first tap, clipped to stable cards and labels, same predecoded WebPs, no preview canvases';
  assert(output.split(marker('390x844')).length - 1 >= 2, 'portrait pans must pass before and after athlete selection');
  assert(output.includes(marker('844x390')), 'landscape pans must pass before first selection');
  assert.match(output, /MOBILE BROWSER PASS: ([1-9]\d*)\/\1 live selected rigs/);
  console.log('MASTER MAP MOBILE PASS: all five real thumbnail pans in portrait and landscape, before selection and after athlete carousel');
}
preflight();
const args = process.argv.slice(2);
const mode = args[0] === '--browser';
const root = path.resolve((mode ? args[1] : args[0]) || (mode ? browserDefault : unitDefault));
if (mode) verifyBrowser(root); else verifyUnit(root);
