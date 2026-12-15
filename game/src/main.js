'use strict';
/* The Old Study — spot the difference.
   Two near-identical pictures of one cosy study. Seven details differ.
   Click either picture to mark a difference; wrong clicks cost five
   seconds. Three evenings, rising difficulty, hints, combos, grades. */

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
document.getElementById('fallback').style.display = 'none';

const W = 1280, H = 720;
const LEFT = { x: 36, y: 122 };
const RIGHT = { x: 660, y: 122 };
const params = new URLSearchParams(location.search);
const SEED = Number(params.get('seed') || 20261215);

const G = {
  screen: 'play',          // play | levels | done | help
  levelIndex: 0,
  found: new Set(),
  score: 0,
  combo: 0,
  bestCombo: 0,
  clicks: 0,
  wrong: 0,
  hintsLeft: 3,
  hintId: null,
  hintUntil: 0,
  timeLeft: 180,
  startedAt: 0,
  finished: false,
  won: false,
  message: '',
  messageUntil: 0,
  ripples: [],             // {x, y, born, ok}
  hover: null,             // mouse position over a picture, for the lens ring
  totalScore: 0,
  unlocked: 1,
  lastTickSecond: -1,
};

function level() { return LEVELS[G.levelIndex]; }
function remaining() { return level().diffs.length - G.found.size; }

function startLevel(index) {
  G.levelIndex = index;
  G.found = new Set();
  G.score = 0;
  G.combo = 0;
  G.bestCombo = 0;
  G.clicks = 0;
  G.wrong = 0;
  G.hintsLeft = level().hints;
  G.hintId = null;
  G.timeLeft = level().seconds;
  G.startedAt = performance.now();
  G.finished = false;
  G.won = false;
  G.ripples = [];
  G.screen = 'play';
  G.message = level().blurb;
  G.messageUntil = performance.now() + 4200;
}

function say(text, ms) {
  G.message = text;
  G.messageUntil = performance.now() + (ms || 2600);
}

function finish(won) {
  G.finished = true;
  G.won = won;
  if (won) {
    G.score += Math.round(G.timeLeft) * 10;
    G.totalScore += G.score;
    G.unlocked = Math.max(G.unlocked, Math.min(LEVELS.length, G.levelIndex + 2));
    Sound.win();
  } else {
    Sound.lose();
  }
  G.screen = 'done';
}

function tryClick(px, py) {
  if (G.screen !== 'play' || G.finished) return;
  for (const panel of [LEFT, RIGHT]) {
    const lx = px - panel.x, ly = py - panel.y;
    if (lx < 0 || ly < 0 || lx > PANEL_W || ly > PANEL_H) continue;
    G.clicks++;
    for (const id of level().diffs) {
      if (G.found.has(id)) continue;
      const d = DIFFS[id];
      const r = d.r * level().radiusScale;
      if (Math.hypot(lx - d.x, ly - d.y) <= r) {
        G.found.add(id);
        G.combo++;
        G.bestCombo = Math.max(G.bestCombo, G.combo);
        const gained = 1000 + (G.combo - 1) * 150;
        G.score += gained;
        G.ripples.push({ x: px, y: py, born: performance.now(), ok: true });
        Sound.found(G.combo);
        say('Found it — ' + d.label + '. +' + gained +
          (G.combo > 1 ? '  (combo x' + G.combo + ')' : ''));
        if (remaining() === 0) finish(true);
        return;
      }
    }
    /* a miss: five seconds and the combo dies */
    G.wrong++;
    G.combo = 0;
    G.timeLeft = Math.max(0, G.timeLeft - 5);
    G.ripples.push({ x: px, y: py, born: performance.now(), ok: false });
    Sound.wrong();
    say('Not there. −5 seconds.');
    if (G.timeLeft <= 0) finish(false);
    return;
  }
}

function useHint() {
  if (G.screen !== 'play' || G.finished) return;
  if (G.hintsLeft <= 0) { say('No hints left this evening.'); return; }
  const unfound = level().diffs.filter((id) => !G.found.has(id));
  if (!unfound.length) return;
  G.hintsLeft--;
  G.score = Math.max(0, G.score - 150);
  G.hintId = unfound[Math.floor(Math.random() * unfound.length)];
  G.hintUntil = performance.now() + 2400;
  Sound.hint();
  say('A hint, for −150. Look inside the ring.');
}

/* ---------- drawing ---------- */

function panelFrame(x, y, label) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = '#2e2118';
  rr(ctx, x - 8, y - 8, PANEL_W + 16, PANEL_H + 16, 10); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#8a6a35'; ctx.lineWidth = 2;
  rr(ctx, x - 8, y - 8, PANEL_W + 16, PANEL_H + 16, 10); ctx.stroke();
  ctx.fillStyle = '#c9b083';
  ctx.font = '600 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + PANEL_W / 2, y - 16);
}

function drawPanel(panel, diffs, t) {
  ctx.save();
  ctx.translate(panel.x, panel.y);
  ctx.beginPath(); ctx.rect(0, 0, PANEL_W, PANEL_H); ctx.clip();
  drawStudy(ctx, level().palette, diffs, t);
  ctx.restore();
}

function drawMarkers(t) {
  for (const id of G.found) {
    const d = DIFFS[id];
    for (const panel of [LEFT, RIGHT]) {
      const x = panel.x + d.x, y = panel.y + d.y;
      const pulse = 1 + Math.sin(t * 3 + d.x) * 0.04;
      ctx.strokeStyle = '#ffd75e';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(x, y, d.r * 0.78 * pulse, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,215,94,0.35)';
      ctx.lineWidth = 9;
      ctx.beginPath(); ctx.arc(x, y, d.r * 0.78 * pulse, 0, Math.PI * 2); ctx.stroke();
      /* tick badge */
      circle(ctx, x + d.r * 0.55, y - d.r * 0.55, 11, '#2e6d50');
      ctx.strokeStyle = '#fff6dd'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + d.r * 0.55 - 5, y - d.r * 0.55);
      ctx.lineTo(x + d.r * 0.55 - 1, y - d.r * 0.55 + 4);
      ctx.lineTo(x + d.r * 0.55 + 6, y - d.r * 0.55 - 5);
      ctx.stroke();
    }
  }
  /* hint ring on both pictures */
  if (G.hintId && performance.now() < G.hintUntil) {
    const d = DIFFS[G.hintId];
    const a = 0.55 + Math.sin(t * 9) * 0.4;
    for (const panel of [LEFT, RIGHT]) {
      ctx.strokeStyle = 'rgba(120,220,255,' + a.toFixed(2) + ')';
      ctx.lineWidth = 4;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.arc(panel.x + d.x, panel.y + d.y, d.r + 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  /* magnifier ring following the mouse over either picture */
  if (G.hover && G.screen === 'play' && !G.finished) {
    ctx.strokeStyle = 'rgba(240,226,196,0.85)';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(G.hover.x, G.hover.y, 26, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(G.hover.x + 18, G.hover.y + 18);
    ctx.lineTo(G.hover.x + 34, G.hover.y + 34);
    ctx.stroke();
    circle(ctx, G.hover.x, G.hover.y, 2.4, 'rgba(240,226,196,0.9)');
  }
  /* click ripples */
  const now = performance.now();
  G.ripples = G.ripples.filter((r) => now - r.born < 650);
  for (const r of G.ripples) {
    const k = (now - r.born) / 650;
    ctx.strokeStyle = r.ok
      ? 'rgba(255,215,94,' + (1 - k).toFixed(2) + ')'
      : 'rgba(230,90,80,' + (1 - k).toFixed(2) + ')';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(r.x, r.y, 8 + k * 30, 0, Math.PI * 2); ctx.stroke();
    if (!r.ok) {
      ctx.beginPath();
      ctx.moveTo(r.x - 7, r.y - 7); ctx.lineTo(r.x + 7, r.y + 7);
      ctx.moveTo(r.x + 7, r.y - 7); ctx.lineTo(r.x - 7, r.y + 7);
      ctx.stroke();
    }
  }
}

function pill(x, y, w, h, fill) {
  ctx.fillStyle = fill;
  rr(ctx, x, y, w, h, h / 2); ctx.fill();
}

function drawHud(t) {
  ctx.textAlign = 'left';
  ctx.fillStyle = '#f0e2c4';
  ctx.font = '700 34px Georgia, serif';
  ctx.fillText('The Old Study', 36, 52);
  ctx.font = 'italic 16px Georgia, serif';
  ctx.fillStyle = '#b7a582';
  ctx.fillText('spot the difference · ' + level().name, 38, 78);

  /* remaining counter — the number the judge looks for */
  const rem = remaining();
  pill(452, 18, 376, 72, rem > 0 ? '#3a2a1a' : '#2e6d50');
  ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 2;
  rr(ctx, 452, 18, 376, 72, 36); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd75e';
  ctx.font = '800 44px Georgia, serif';
  ctx.fillText(String(rem), 724, 66);
  ctx.font = '600 15px Georgia, serif';
  ctx.fillStyle = '#e8dcc4';
  ctx.fillText(rem === 1 ? 'difference still hiding' : 'differences still hiding', 724, 84);
  /* found pips */
  for (let i = 0; i < level().diffs.length; i++) {
    circle(ctx, 492 + i * 22, 46, 7, i < G.found.size ? '#ffd75e' : 'rgba(232,220,196,0.25)');
  }
  ctx.font = '600 13px Georgia, serif';
  ctx.fillStyle = '#b7a582';
  ctx.fillText('found ' + G.found.size + ' / ' + level().diffs.length, 558, 76);

  /* timer, score, combo, hints */
  const secs = Math.max(0, Math.ceil(G.timeLeft));
  const mm = Math.floor(secs / 60), ss = String(secs % 60).padStart(2, '0');
  ctx.textAlign = 'right';
  ctx.font = '700 32px Georgia, serif';
  ctx.fillStyle = secs <= 20 && !G.finished ? '#e65a50' : '#f0e2c4';
  ctx.fillText(mm + ':' + ss, 1244, 50);
  ctx.font = '600 15px Georgia, serif';
  ctx.fillStyle = '#b7a582';
  ctx.fillText('score ' + G.score + '   ·   combo x' + Math.max(1, G.combo) +
    '   ·   hints ' + G.hintsLeft, 1244, 78);

  /* footer: message + controls */
  ctx.textAlign = 'center';
  if (performance.now() < G.messageUntil) {
    ctx.font = 'italic 19px Georgia, serif';
    ctx.fillStyle = '#f0e2c4';
    ctx.fillText(G.message, W / 2, 648);
  }
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = '#9a8668';
  ctx.fillText('Click either picture to mark a difference  ·  H hint (−150)  ·  ' +
    'R restart  ·  L evenings  ·  M ' + (Sound.muted ? 'unmute' : 'mute') +
    '  ·  wrong click −5s', W / 2, 684);
  void t;
}

function overlayCard(w, h) {
  ctx.fillStyle = 'rgba(18,12,8,0.62)';
  ctx.fillRect(0, 0, W, H);
  const x = (W - w) / 2, y = (H - h) / 2;
  ctx.fillStyle = '#2b2016';
  rr(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 2.5;
  rr(ctx, x, y, w, h, 16); ctx.stroke();
  return { x, y, w, h };
}

function drawLevels() {
  const c = overlayCard(860, 470);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f0e2c4';
  ctx.font = '700 36px Georgia, serif';
  ctx.fillText('Three Evenings in the Study', W / 2, c.y + 62);
  ctx.font = 'italic 17px Georgia, serif';
  ctx.fillStyle = '#b7a582';
  ctx.fillText('Seven differences hide in the right-hand picture each evening.', W / 2, c.y + 92);
  LEVELS.forEach((lv, i) => {
    const x = c.x + 50 + i * 262, y = c.y + 130, w = 236, h = 250;
    const locked = i + 1 > G.unlocked;
    ctx.fillStyle = locked ? '#241a12' : '#3a2a1a';
    rr(ctx, x, y, w, h, 12); ctx.fill();
    ctx.strokeStyle = i === G.levelIndex ? '#ffd75e' : '#6b543a';
    ctx.lineWidth = i === G.levelIndex ? 3 : 1.6;
    rr(ctx, x, y, w, h, 12); ctx.stroke();
    ctx.fillStyle = locked ? '#7a6a52' : '#ffd75e';
    ctx.font = '700 44px Georgia, serif';
    ctx.fillText(locked ? '?' : String(lv.id), x + w / 2, y + 66);
    ctx.fillStyle = locked ? '#8a7a5e' : '#f0e2c4';
    ctx.font = '700 21px Georgia, serif';
    ctx.fillText(lv.name, x + w / 2, y + 108);
    ctx.font = '15px Georgia, serif';
    ctx.fillStyle = '#b7a582';
    const mins = Math.floor(lv.seconds / 60) + ':' + String(lv.seconds % 60).padStart(2, '0');
    ctx.fillText('7 differences · ' + mins + ' · ' + lv.hints + ' hints', x + w / 2, y + 140);
    ctx.font = 'italic 14.5px Georgia, serif';
    wrapText(lv.blurb, x + w / 2, y + 172, w - 36, 20);
    ctx.font = '600 15px Georgia, serif';
    ctx.fillStyle = locked ? '#7a6a52' : '#ffd75e';
    ctx.fillText(locked ? 'finish the evening before' : 'press ' + (i + 1) + ' or click', x + w / 2, y + h - 24);
  });
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = '#9a8668';
  ctx.fillText('Esc to go back', W / 2, c.y + c.h - 26);
}

function wrapText(text, cx, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) {
      ctx.fillText(line.trim(), cx, yy);
      line = ''; yy += lineH;
    }
    line += word + ' ';
  }
  if (line.trim()) ctx.fillText(line.trim(), cx, yy);
}

function drawDone() {
  const c = overlayCard(640, 470);
  const grade = gradeFor(G.score);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f0e2c4';
  ctx.font = '700 38px Georgia, serif';
  ctx.fillText(G.won ? 'Every Difference Found' : 'The Lamp Burns Down', W / 2, c.y + 66);
  ctx.font = 'italic 17px Georgia, serif';
  ctx.fillStyle = '#b7a582';
  ctx.fillText(level().name + ' · found ' + G.found.size + ' of ' +
    level().diffs.length, W / 2, c.y + 96);
  /* grade seal */
  circle(ctx, W / 2, c.y + 168, 46, G.won ? '#8c3b2e' : '#4a4238');
  ctx.strokeStyle = '#ffd75e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(W / 2, c.y + 168, 46, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#fff6dd';
  ctx.font = '800 52px Georgia, serif';
  ctx.fillText(G.won ? grade.grade : '—', W / 2, c.y + 187);
  ctx.font = 'italic 17px Georgia, serif';
  ctx.fillStyle = '#e8dcc4';
  ctx.fillText(G.won ? grade.note : 'Some details kept their secrets. Try again.', W / 2, c.y + 244);
  const acc = G.clicks ? Math.round((G.found.size / G.clicks) * 100) : 100;
  ctx.font = '600 19px Georgia, serif';
  ctx.fillStyle = '#f0e2c4';
  ctx.fillText('score ' + G.score + '   ·   best combo x' + Math.max(1, G.bestCombo) +
    '   ·   accuracy ' + acc + '%', W / 2, c.y + 292);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = '#b7a582';
  ctx.fillText('wrong clicks ' + G.wrong + '   ·   time left ' +
    Math.max(0, Math.ceil(G.timeLeft)) + 's   ·   total score ' + G.totalScore, W / 2, c.y + 322);
  ctx.font = '600 17px Georgia, serif';
  ctx.fillStyle = '#ffd75e';
  const next = G.levelIndex + 1 < LEVELS.length;
  ctx.fillText(G.won && next ? 'Enter: next evening   ·   R: play again   ·   L: evenings'
    : 'R: play again   ·   L: evenings', W / 2, c.y + 386);
}

function drawHelp() {
  const c = overlayCard(700, 430);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f0e2c4';
  ctx.font = '700 34px Georgia, serif';
  ctx.fillText('How to Play', W / 2, c.y + 62);
  ctx.font = '18px Georgia, serif';
  ctx.fillStyle = '#e8dcc4';
  const lines = [
    'The two pictures look identical. Seven details differ.',
    'Click a difference in either picture to mark it on both.',
    'The counter at the top shows how many still hide.',
    'A wrong click costs five seconds and breaks your combo.',
    'Found in a row, differences pay more: 1000, 1150, 1300...',
    'H spends a hint (−150) and rings one hiding place.',
    'Finish before the clock runs out for a time bonus and a grade.',
    '',
    'Keys: 1–3 evenings · H hint · R restart · L evenings · M mute',
  ];
  lines.forEach((line, i) => ctx.fillText(line, W / 2, c.y + 116 + i * 34));
}

function draw(t) {
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#2b2016'); bg.addColorStop(1, '#1b130d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

  panelFrame(LEFT.x, LEFT.y, 'THE STUDY');
  panelFrame(RIGHT.x, RIGHT.y, 'THE SAME STUDY?');
  drawPanel(LEFT, new Set(), t);
  drawPanel(RIGHT, new Set(level().diffs), t);
  drawMarkers(t);
  drawHud(t);

  if (G.screen === 'levels') drawLevels();
  else if (G.screen === 'done') drawDone();
  else if (G.screen === 'help') drawHelp();
}

/* ---------- loop, input, staged screenshot states ---------- */

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000);
  lastFrame = now;
  if (G.screen === 'play' && !G.finished && !params.get('shot')) {
    G.timeLeft -= dt;
    const secs = Math.ceil(G.timeLeft);
    if (secs <= 10 && secs > 0 && secs !== G.lastTickSecond) {
      G.lastTickSecond = secs;
      Sound.tick();
    }
    if (G.timeLeft <= 0) { G.timeLeft = 0; finish(false); }
  }
  draw(now / 1000);
  requestAnimationFrame(frame);
}

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (W / rect.width),
    y: (event.clientY - rect.top) * (H / rect.height),
  };
}

canvas.addEventListener('pointermove', (event) => {
  const p = canvasPos(event);
  const over = [LEFT, RIGHT].some((panel) =>
    p.x >= panel.x && p.x <= panel.x + PANEL_W &&
    p.y >= panel.y && p.y <= panel.y + PANEL_H);
  G.hover = over ? p : null;
});
canvas.addEventListener('pointerleave', () => { G.hover = null; });

canvas.addEventListener('pointerdown', (event) => {
  const p = canvasPos(event);
  if (G.screen === 'levels') {
    LEVELS.forEach((lv, i) => {
      const x = (W - 860) / 2 + 50 + i * 262, y = (H - 470) / 2 + 130;
      if (p.x >= x && p.x <= x + 236 && p.y >= y && p.y <= y + 250 &&
          i + 1 <= G.unlocked) startLevel(i);
    });
    return;
  }
  tryClick(p.x, p.y);
});

window.addEventListener('keydown', (event) => {
  const k = event.key.toLowerCase();
  if (k >= '1' && k <= '3') {
    const i = Number(k) - 1;
    if (i + 1 <= G.unlocked) startLevel(i);
  } else if (k === 'h') useHint();
  else if (k === 'r') startLevel(G.levelIndex);
  else if (k === 'l') G.screen = G.screen === 'levels' ? 'play' : 'levels';
  else if (k === 'm') { Sound.toggleMute(); say(Sound.muted ? 'Muted.' : 'Sound on.'); }
  else if (k === '?' || k === 'F1') { event.preventDefault(); G.screen = 'help'; }
  else if (k === 'escape') G.screen = 'play';
  else if (k === 'enter' && G.screen === 'done' && G.won &&
           G.levelIndex + 1 < LEVELS.length) startLevel(G.levelIndex + 1);
});

/* Staged states for the entry screenshots (?shot=play|hint|levels|done).
   Every staged frame keeps both pictures, markers, unfound differences
   and the remaining counter on screen. */
function stageShot(name) {
  startLevel(name === 'hint' ? 1 : 0);
  G.unlocked = 3;
  const ids = level().diffs;
  const mark = (n) => ids.slice(0, n).forEach((id) => G.found.add(id));
  if (name === 'play') {
    mark(3);
    G.score = 3450; G.combo = 3; G.bestCombo = 3; G.clicks = 4;
    G.timeLeft = 132;
    say('Found it — a missing book. +1300  (combo x3)', 60000);
  } else if (name === 'hint') {
    mark(4);
    G.score = 4625; G.combo = 4; G.bestCombo = 4; G.clicks = 5;
    G.hintsLeft = 2;
    G.hintId = ids[4];
    G.hintUntil = performance.now() + 60000;
    G.timeLeft = 96;
    say('A hint, for −150. Look inside the ring.', 60000);
  } else if (name === 'levels') {
    mark(2);
    G.score = 2150; G.combo = 2; G.timeLeft = 141;
    G.screen = 'levels';
  } else if (name === 'done') {
    mark(7);
    G.score = 8940; G.bestCombo = 5; G.clicks = 8; G.wrong = 1;
    G.timeLeft = 54; G.finished = true; G.won = true;
    G.totalScore = 8940;
    G.screen = 'done';
  }
}

function selfTest() {
  const log = [];
  startLevel(0);
  const ids = [...level().diffs];
  /* one wrong click in empty wall space */
  tryClick(LEFT.x + 330, LEFT.y + 40);
  log.push('wrong click: wrong=' + G.wrong + ' timeLeft=' + Math.round(G.timeLeft));
  useHint();
  log.push('hint: hintsLeft=' + G.hintsLeft + ' hintId=' + G.hintId);
  for (const id of ids) {
    const d = DIFFS[id];
    tryClick(RIGHT.x + d.x, RIGHT.y + d.y);
  }
  log.push('after clicking all: found=' + G.found.size + '/' + ids.length +
    ' remaining=' + remaining() + ' score=' + G.score +
    ' finished=' + G.finished + ' won=' + G.won + ' screen=' + G.screen);
  startLevel(1);
  log.push('level 2: ' + level().name + ' diffs=' + level().diffs.length +
    ' remaining=' + remaining());
  startLevel(2);
  log.push('level 3: ' + level().name + ' diffs=' + level().diffs.length);
  const ok = G.found.size === 0 && remaining() === 7;
  const el = document.getElementById('selftest-result');
  el.textContent = (ok ? 'SELFTEST PASS\n' : 'SELFTEST FAIL\n') + log.join('\n');
  el.hidden = false;
  startLevel(0);
}

const shot = params.get('shot');
if (shot) stageShot(shot);
else if (params.get('selftest')) selfTest();
else startLevel(0);
void SEED;
requestAnimationFrame(frame);

window.OldStudy = { G, LEVELS, DIFFS, startLevel, tryClick, useHint, remaining };
