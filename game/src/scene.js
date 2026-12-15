'use strict';
/* The Old Study — scene painter.
   One cosy study, drawn twice from the same parameters. The right-hand
   picture receives a set of difference ids; each id flips exactly one
   detail (a colour, a missing object, a moved hand...). Everything is
   canvas paths: no images, no fonts beyond the system serif. */

const PANEL_W = 584;
const PANEL_H = 480;

/* Every flippable detail, with the hit circle used by the game logic.
   Coordinates are panel-local. */
const DIFFS = {
  moon:    { x: 492, y: 78,  r: 34, label: 'the moon changed phase' },
  bird:    { x: 438, y: 168, r: 30, label: 'a bird on the sill' },
  curtain: { x: 408, y: 104, r: 34, label: 'the curtain tie' },
  clock:   { x: 86,  y: 82,  r: 38, label: 'the clock hands' },
  picture: { x: 262, y: 92,  r: 44, label: 'the painting' },
  bookgap: { x: 176, y: 196, r: 34, label: 'a missing book' },
  spines:  { x: 96,  y: 262, r: 38, label: 'the book spines' },
  plant:   { x: 52,  y: 330, r: 36, label: 'a flower on the plant' },
  cat:     { x: 150, y: 402, r: 46, label: 'the cat woke up' },
  cup:     { x: 352, y: 348, r: 32, label: 'the teacup' },
  glasses: { x: 292, y: 372, r: 34, label: 'the spectacles' },
  candle:  { x: 428, y: 330, r: 32, label: 'the candle flame' },
  lamp:    { x: 512, y: 286, r: 40, label: 'the lampshade' },
  globe:   { x: 540, y: 392, r: 36, label: 'the globe' },
  rug:     { x: 330, y: 452, r: 42, label: 'the rug stripe' },
};

const PALETTES = {
  dawn: {
    wallTop: '#5d4a3a', wallBot: '#43332a', floor: '#4a3421', floorLine: '#382716',
    skyTop: '#2e3d5c', skyBot: '#c98a5a', trim: '#2e2118', shelf: '#3a281a',
    glow: 'rgba(255,190,110,0.16)',
  },
  afternoon: {
    wallTop: '#7a6248', wallBot: '#5b4633', floor: '#5c4028', floorLine: '#48311d',
    skyTop: '#7fb2d9', skyBot: '#dcebf2', trim: '#3d2c1e', shelf: '#4a3421',
    glow: 'rgba(255,230,170,0.10)',
  },
  lamplit: {
    wallTop: '#46352b', wallBot: '#2f231c', floor: '#3a2818', floorLine: '#2a1c10',
    skyTop: '#141c33', skyBot: '#2c3a5e', trim: '#211710', shelf: '#2e2014',
    glow: 'rgba(255,175,90,0.22)',
  },
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}

/* Deterministic pseudo-random from an integer seed, so both pictures and
   every replay agree pixel for pixel. */
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const BOOK_COLOURS = ['#8c3b2e', '#2e5d50', '#31517d', '#b07d2b', '#6d3b63',
  '#7a4a2b', '#476b2f', '#93354f', '#2b6d7a', '#a35a2e'];

function drawBooks(ctx, x, y, w, seed, flipSpines, gapAt) {
  const rand = rng(seed);
  let cx = x;
  let i = 0;
  while (cx < x + w - 12) {
    const bw = 11 + rand() * 9;
    const bh = 40 + rand() * 14;
    if (gapAt !== null && Math.abs(cx + bw / 2 - gapAt) < 13) {
      cx += bw + 7; i++; continue; /* the missing book leaves a gap */
    }
    let colour = BOOK_COLOURS[Math.floor(rand() * BOOK_COLOURS.length)];
    if (flipSpines && i % 3 === 0) colour = '#c9a227';
    ctx.fillStyle = colour;
    rr(ctx, cx, y - bh, bw, bh, 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,235,190,0.75)';
    ctx.fillRect(cx + 2, y - bh + 6, bw - 4, 2);
    ctx.fillRect(cx + 2, y - 10, bw - 4, 2);
    cx += bw + 2.5; i++;
  }
}

function drawStudy(ctx, paletteName, diffs, t) {
  const P = PALETTES[paletteName] || PALETTES.dawn;
  const has = (id) => diffs.has(id);
  const rand = rng(20261215);

  /* wall and floor */
  let g = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  g.addColorStop(0, P.wallTop); g.addColorStop(1, P.wallBot);
  ctx.fillStyle = g; ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  ctx.fillStyle = P.floor; ctx.fillRect(0, 396, PANEL_W, 84);
  ctx.strokeStyle = P.floorLine; ctx.lineWidth = 2;
  for (let x = -40; x < PANEL_W; x += 74) {
    ctx.beginPath(); ctx.moveTo(x, 396); ctx.lineTo(x - 26, PANEL_H); ctx.stroke();
  }
  ctx.fillStyle = P.trim; ctx.fillRect(0, 388, PANEL_W, 9);
  /* faint wallpaper diamonds */
  ctx.fillStyle = 'rgba(255,240,210,0.045)';
  for (let y = 26; y < 380; y += 46) {
    for (let x = 22 + ((y / 46) % 2) * 23; x < PANEL_W; x += 46) {
      ctx.beginPath();
      ctx.moveTo(x, y - 7); ctx.lineTo(x + 7, y); ctx.lineTo(x, y + 7);
      ctx.lineTo(x - 7, y); ctx.closePath(); ctx.fill();
    }
  }

  /* rug, with one flippable stripe */
  ctx.fillStyle = '#6e2f2a';
  ctx.beginPath();
  ctx.moveTo(150, 470); ctx.lineTo(210, 414); ctx.lineTo(452, 414);
  ctx.lineTo(520, 470); ctx.closePath(); ctx.fill();
  ctx.fillStyle = has('rug') ? '#2e5d50' : '#c9a227';
  ctx.beginPath();
  ctx.moveTo(196, 452); ctx.lineTo(232, 426); ctx.lineTo(436, 426);
  ctx.lineTo(476, 452); ctx.lineTo(452, 452); ctx.lineTo(424, 434);
  ctx.lineTo(244, 434); ctx.lineTo(220, 452); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(240,215,170,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(168, 464); ctx.lineTo(220, 420); ctx.lineTo(446, 420);
  ctx.lineTo(502, 464); ctx.stroke();

  /* window, moon, stars, curtains, bird */
  const wx = 396, wy = 34, ww = 150, wh = 168;
  g = ctx.createLinearGradient(0, wy, 0, wy + wh);
  g.addColorStop(0, P.skyTop); g.addColorStop(1, P.skyBot);
  ctx.fillStyle = g; ctx.fillRect(wx, wy, ww, wh);
  ctx.fillStyle = 'rgba(255,255,240,0.9)';
  for (let i = 0; i < 26; i++) {
    const sx = wx + 8 + rand() * (ww - 16), sy = wy + 8 + rand() * 90;
    ctx.fillRect(sx, sy, 2, 2);
  }
  /* distant rooftops */
  ctx.fillStyle = 'rgba(20,24,40,0.55)';
  ctx.beginPath();
  ctx.moveTo(wx, wy + wh);
  ctx.lineTo(wx, wy + wh - 34); ctx.lineTo(wx + 34, wy + wh - 52);
  ctx.lineTo(wx + 70, wy + wh - 34); ctx.lineTo(wx + 104, wy + wh - 58);
  ctx.lineTo(wx + ww, wy + wh - 38); ctx.lineTo(wx + ww, wy + wh);
  ctx.closePath(); ctx.fill();
  /* moon: crescent normally, full when flipped */
  circle(ctx, 492, 78, 21, '#f4e9c8');
  if (!has('moon')) circle(ctx, 503, 70, 18, P.skyTop);
  else {
    circle(ctx, 484, 72, 4, 'rgba(190,175,140,0.8)');
    circle(ctx, 498, 86, 3, 'rgba(190,175,140,0.8)');
  }
  ctx.strokeStyle = P.trim; ctx.lineWidth = 7;
  ctx.strokeRect(wx, wy, ww, wh);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh);
  ctx.moveTo(wx, wy + wh / 2); ctx.lineTo(wx + ww, wy + wh / 2);
  ctx.stroke();
  ctx.fillStyle = P.trim; ctx.fillRect(wx - 8, wy + wh, ww + 16, 9);
  /* curtains; the left tie-back is a difference */
  ctx.fillStyle = '#7a3040';
  for (const side of [0, 1]) {
    const cx0 = side === 0 ? wx - 16 : wx + ww - 18;
    ctx.beginPath();
    ctx.moveTo(cx0, wy - 8);
    ctx.quadraticCurveTo(cx0 + 30, wy + 70, cx0 + (side === 0 ? 12 : 22), wy + wh + 4);
    ctx.lineTo(cx0 + 34, wy + wh + 4);
    ctx.quadraticCurveTo(cx0 + 22, wy + 60, cx0 + 32, wy - 8);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(cx0 + 10, wy, 4, wh);
    ctx.fillStyle = '#7a3040';
  }
  ctx.fillStyle = '#c9a227';
  ctx.fillRect(wx - 14, has('curtain') ? wy + 128 : wy + 88, 36, 7);
  ctx.fillRect(wx + ww - 20, wy + 88, 36, 7);
  /* bird on the sill, only in the flipped picture */
  if (has('bird')) {
    ctx.fillStyle = '#31517d';
    ctx.beginPath(); ctx.ellipse(438, 168, 17, 12, -0.3, 0, Math.PI * 2); ctx.fill();
    circle(ctx, 452, 158, 8, '#31517d');
    ctx.fillStyle = '#e0e6ee';
    ctx.beginPath(); ctx.ellipse(436, 172, 10, 7, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b07d2b';
    ctx.beginPath(); ctx.moveTo(459, 158); ctx.lineTo(468, 161); ctx.lineTo(459, 164);
    ctx.closePath(); ctx.fill();
    circle(ctx, 454, 156, 2, '#10141c');
    ctx.strokeStyle = '#31517d'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(424, 174); ctx.lineTo(408, 184); ctx.stroke();
  }

  /* wall clock; hands jump when flipped */
  circle(ctx, 86, 82, 34, '#e8dcc4');
  ctx.strokeStyle = P.trim; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(86, 82, 34, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#4a3826';
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    ctx.fillRect(86 + Math.sin(a) * 27 - 1.5, 82 - Math.cos(a) * 27 - 1.5, 3, 3);
  }
  const hourA = (has('clock') ? 9.6 : 4.15) * Math.PI / 6;
  const minA = (has('clock') ? 2.2 : 10.6) * Math.PI / 6;
  ctx.strokeStyle = '#2e2118'; ctx.lineCap = 'round';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(86, 82);
  ctx.lineTo(86 + Math.sin(hourA) * 17, 82 - Math.cos(hourA) * 17); ctx.stroke();
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(86, 82);
  ctx.lineTo(86 + Math.sin(minA) * 25, 82 - Math.cos(minA) * 25); ctx.stroke();
  circle(ctx, 86, 82, 3.5, '#8c3b2e');

  /* framed painting: a boat, or mountains when flipped */
  ctx.fillStyle = '#8a6a35'; rr(ctx, 206, 48, 112, 88, 4); ctx.fill();
  ctx.fillStyle = '#c9b083'; rr(ctx, 212, 54, 100, 76, 2); ctx.fill();
  g = ctx.createLinearGradient(0, 54, 0, 130);
  g.addColorStop(0, '#a8c4d4'); g.addColorStop(1, '#e5d3a8');
  ctx.fillStyle = g; ctx.fillRect(216, 58, 92, 68);
  if (!has('picture')) {
    circle(ctx, 292, 74, 9, '#e8b34b');
    ctx.fillStyle = '#31517d'; ctx.fillRect(216, 104, 92, 22);
    ctx.fillStyle = '#5d3a22';
    ctx.beginPath(); ctx.moveTo(238, 104); ctx.lineTo(282, 104);
    ctx.lineTo(272, 114); ctx.lineTo(246, 114); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f2ead8';
    ctx.beginPath(); ctx.moveTo(260, 102); ctx.lineTo(260, 74);
    ctx.lineTo(278, 102); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(256, 102); ctx.lineTo(256, 80);
    ctx.lineTo(242, 102); ctx.closePath(); ctx.fill();
  } else {
    circle(ctx, 234, 72, 8, '#e8b34b');
    ctx.fillStyle = '#476b5d';
    ctx.beginPath(); ctx.moveTo(216, 126); ctx.lineTo(248, 82);
    ctx.lineTo(272, 110); ctx.lineTo(290, 90); ctx.lineTo(308, 126);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f2ead8';
    ctx.beginPath(); ctx.moveTo(240, 94); ctx.lineTo(248, 82);
    ctx.lineTo(256, 94); ctx.lineTo(250, 90); ctx.lineTo(244, 96);
    ctx.closePath(); ctx.fill();
  }

  /* bookshelf with three shelves */
  ctx.fillStyle = P.shelf; rr(ctx, 34, 140, 196, 196, 4); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(44, 150, 176, 176);
  const shelfYs = [212, 278, 336];
  shelfYs.forEach((sy, idx) => {
    drawBooks(ctx, 50, sy, 164, 700 + idx * 131,
      has('spines') && idx === 1,
      has('bookgap') && idx === 0 ? 176 : null);
    ctx.fillStyle = P.shelf; ctx.fillRect(42, sy, 180, 8);
  });
  /* a little vase on the top shelf */
  ctx.fillStyle = '#2e5d50';
  ctx.beginPath();
  ctx.moveTo(58, 196); ctx.quadraticCurveTo(50, 176, 58, 166);
  ctx.lineTo(70, 166); ctx.quadraticCurveTo(78, 176, 70, 196);
  ctx.closePath(); ctx.fill();

  /* plant in the corner; one flower is a difference */
  ctx.fillStyle = '#8c4a2e';
  ctx.beginPath(); ctx.moveTo(34, 384); ctx.lineTo(72, 384);
  ctx.lineTo(66, 348); ctx.lineTo(40, 348); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a35a35'; ctx.fillRect(32, 342, 42, 9);
  ctx.strokeStyle = '#2f5d3a'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
  const leaves = [[53, 344, 30, 300], [53, 344, 52, 292], [53, 344, 76, 304],
    [53, 344, 40, 316], [53, 344, 68, 322]];
  for (const [x1, y1, x2, y2] of leaves) {
    ctx.beginPath(); ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) / 2 + 6, (y1 + y2) / 2, x2, y2); ctx.stroke();
    ctx.fillStyle = '#3d7a4a';
    ctx.beginPath(); ctx.ellipse(x2, y2, 11, 6, Math.atan2(y2 - y1, x2 - x1), 0, Math.PI * 2);
    ctx.fill();
  }
  const flowers = has('plant') ? [[30, 296], [76, 300], [52, 288]] : [[30, 296], [76, 300]];
  for (const [fx, fy] of flowers) {
    for (let p = 0; p < 5; p++) {
      const a = p * Math.PI * 2 / 5;
      circle(ctx, fx + Math.cos(a) * 6, fy + Math.sin(a) * 6, 5, '#c95d7a');
    }
    circle(ctx, fx, fy, 3.5, '#e8b34b');
  }

  /* armchair and cat */
  ctx.fillStyle = '#5d3a4a';
  rr(ctx, 104, 330, 104, 74, 16); ctx.fill();
  rr(ctx, 96, 362, 30, 48, 12); ctx.fill();
  rr(ctx, 186, 362, 30, 48, 12); ctx.fill();
  ctx.fillStyle = '#6e4657'; rr(ctx, 122, 378, 70, 26, 10); ctx.fill();
  ctx.fillStyle = '#3d2c1e';
  ctx.fillRect(112, 406, 10, 16); ctx.fillRect(192, 406, 10, 16);
  const awake = has('cat');
  ctx.fillStyle = '#c97e3d';
  ctx.beginPath(); ctx.ellipse(152, 392, 34, 17, 0, 0, Math.PI * 2); ctx.fill();
  circle(ctx, 182, 380, 15, '#c97e3d');
  for (const ex of [172, 190]) {
    ctx.beginPath(); ctx.moveTo(ex - 6, 372); ctx.lineTo(ex, 358);
    ctx.lineTo(ex + 7, 370); ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = '#a8642c'; ctx.lineWidth = 3;
  for (const sx of [136, 148, 160]) {
    ctx.beginPath(); ctx.moveTo(sx, 380); ctx.lineTo(sx + 3, 396); ctx.stroke();
  }
  ctx.strokeStyle = '#c97e3d'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath();
  if (awake) { ctx.moveTo(120, 396); ctx.quadraticCurveTo(102, 372, 112, 348); }
  else { ctx.moveTo(120, 398); ctx.quadraticCurveTo(104, 404, 98, 392); }
  ctx.stroke();
  if (awake) {
    circle(ctx, 177, 378, 2.6, '#1c1410');
    circle(ctx, 188, 378, 2.6, '#1c1410');
  } else {
    ctx.strokeStyle = '#7a4a1e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(177, 378, 3.4, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.beginPath(); ctx.arc(188, 378, 3.4, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    ctx.fillStyle = 'rgba(240,230,210,0.85)';
    ctx.font = 'italic 15px Georgia, serif';
    ctx.fillText('z', 202, 362); ctx.fillText('z', 212, 348);
  }

  /* desk with papers, cup, spectacles, candle, lamp, globe */
  ctx.fillStyle = '#6b4a2c'; rr(ctx, 238, 384, 320, 14, 3); ctx.fill();
  ctx.fillStyle = 'rgba(255,225,180,0.35)'; ctx.fillRect(238, 384, 320, 3);
  ctx.fillStyle = '#4a3421';
  ctx.fillRect(252, 398, 14, 44); ctx.fillRect(530, 398, 14, 44);
  ctx.fillRect(486, 398, 58, 34);
  ctx.fillStyle = '#c9a227'; circle(ctx, 515, 415, 4, '#c9a227');
  /* papers and an open book */
  ctx.fillStyle = '#efe6d0';
  ctx.save(); ctx.translate(330, 380); ctx.rotate(-0.06);
  ctx.fillRect(-34, -6, 68, 10); ctx.restore();
  ctx.fillStyle = '#e2d4b4';
  ctx.beginPath(); ctx.moveTo(398, 384); ctx.quadraticCurveTo(398, 366, 376, 364);
  ctx.lineTo(376, 382); ctx.quadraticCurveTo(390, 380, 398, 384); ctx.fill();
  ctx.beginPath(); ctx.moveTo(398, 384); ctx.quadraticCurveTo(398, 366, 420, 364);
  ctx.lineTo(420, 382); ctx.quadraticCurveTo(406, 380, 398, 384); ctx.fill();
  ctx.strokeStyle = 'rgba(90,70,50,0.6)'; ctx.lineWidth = 1.4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo(380, 370 + i * 4); ctx.lineTo(394, 372 + i * 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(402, 372 + i * 4); ctx.lineTo(416, 370 + i * 4); ctx.stroke();
  }
  /* teacup: blue with steam, or red without */
  ctx.fillStyle = has('cup') ? '#a83a32' : '#31517d';
  ctx.beginPath(); ctx.moveTo(338, 344); ctx.lineTo(366, 344);
  ctx.quadraticCurveTo(364, 362, 352, 363);
  ctx.quadraticCurveTo(340, 362, 338, 344); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = has('cup') ? '#a83a32' : '#31517d'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(368, 352, 7, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = '#e8dcc4'; ctx.beginPath();
  ctx.ellipse(352, 366, 19, 4, 0, 0, Math.PI * 2); ctx.fill();
  if (!has('cup')) {
    ctx.strokeStyle = 'rgba(245,240,225,0.75)'; ctx.lineWidth = 2.4;
    for (const sx of [346, 356]) {
      ctx.beginPath(); ctx.moveTo(sx, 338);
      ctx.bezierCurveTo(sx - 4, 330, sx + 4, 324, sx, 314); ctx.stroke();
    }
  }
  /* spectacles, present unless flipped away */
  if (!has('glasses')) {
    ctx.strokeStyle = '#2b2b33'; ctx.lineWidth = 2.6;
    circle(ctx, 280, 372, 11); ctx.stroke();
    circle(ctx, 306, 372, 11); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(291, 370); ctx.quadraticCurveTo(293, 365, 295, 370); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(269, 370); ctx.lineTo(256, 362); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(317, 370); ctx.lineTo(330, 362); ctx.stroke();
  }
  /* candle: lit or snuffed */
  ctx.fillStyle = '#e8dcc4'; rr(ctx, 422, 336, 13, 46, 3); ctx.fill();
  ctx.fillStyle = '#8a6a35'; ctx.beginPath();
  ctx.ellipse(428, 384, 17, 5, 0, 0, Math.PI * 2); ctx.fill();
  if (!has('candle')) {
    const flicker = Math.sin(t * 7) * 1.6;
    const fg = ctx.createRadialGradient(428, 326, 2, 428, 326, 34);
    fg.addColorStop(0, 'rgba(255,205,120,0.85)');
    fg.addColorStop(1, 'rgba(255,160,60,0)');
    ctx.fillStyle = fg; circle(ctx, 428, 326, 34, fg);
    ctx.fillStyle = '#f6b84b';
    ctx.beginPath(); ctx.moveTo(428 + flicker, 310);
    ctx.quadraticCurveTo(436, 326, 428, 334);
    ctx.quadraticCurveTo(420, 326, 428 + flicker, 310); ctx.fill();
    ctx.fillStyle = '#fff0c0'; circle(ctx, 428, 328, 3.4, '#fff0c0');
  } else {
    ctx.strokeStyle = 'rgba(200,200,205,0.6)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(428, 334);
    ctx.bezierCurveTo(424, 326, 432, 320, 428, 310); ctx.stroke();
  }
  /* desk lamp: green shade or red */
  ctx.strokeStyle = '#2b2b33'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(516, 384); ctx.lineTo(510, 322); ctx.stroke();
  ctx.fillStyle = '#2b2b33'; ctx.beginPath();
  ctx.ellipse(516, 386, 20, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = has('lamp') ? '#a83a32' : '#2e6d50';
  ctx.beginPath(); ctx.moveTo(486, 300); ctx.lineTo(538, 300);
  ctx.lineTo(526, 268); ctx.lineTo(498, 268); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,220,150,0.9)';
  ctx.beginPath(); ctx.ellipse(512, 300, 26, 5, 0, 0, Math.PI * 2); ctx.fill();
  /* globe on a stand beside the desk */
  ctx.strokeStyle = '#8a6a35'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(540, 424); ctx.lineTo(540, 440); ctx.stroke();
  ctx.fillStyle = '#5d3a22'; ctx.beginPath();
  ctx.ellipse(540, 444, 22, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(540, 392, 30, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = '#31517d'; ctx.fillRect(510, 362, 60, 60);
  ctx.fillStyle = has('globe') ? '#b07d2b' : '#476b2f';
  ctx.beginPath(); ctx.ellipse(528, 380, 15, 10, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(552, 404, 12, 8, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(540, 366, 9, 6, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#8a6a35'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(540, 392, 31, 0.4, Math.PI - 0.4); ctx.stroke();

  /* warm light wash */
  g = ctx.createRadialGradient(470, 300, 40, 470, 300, 420);
  g.addColorStop(0, P.glow); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, PANEL_W, PANEL_H);

  /* soft vignette so the corners of the room fall away */
  g = ctx.createRadialGradient(292, 230, 240, 292, 240, 470);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(10,6,4,0.34)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, PANEL_W, PANEL_H);
}
