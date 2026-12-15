'use strict';
/* The Old Study — three evenings in the same room.
   Each level flips seven details in the right-hand picture. */

const LEVELS = [
  {
    id: 1,
    name: 'Dawn in the Study',
    palette: 'dawn',
    seconds: 180,
    hints: 3,
    radiusScale: 1,
    diffs: ['moon', 'clock', 'bookgap', 'cup', 'candle', 'bird', 'rug'],
    blurb: 'First light, cold tea, and seven things out of place.',
  },
  {
    id: 2,
    name: 'Afternoon Chapters',
    palette: 'afternoon',
    seconds: 150,
    hints: 3,
    radiusScale: 0.92,
    diffs: ['cat', 'lamp', 'picture', 'plant', 'glasses', 'spines', 'curtain'],
    blurb: 'The cat is awake and somebody has been tidying. Badly.',
  },
  {
    id: 3,
    name: 'By Lamplight',
    palette: 'lamplit',
    seconds: 120,
    hints: 2,
    radiusScale: 0.82,
    diffs: ['moon', 'cat', 'bookgap', 'picture', 'candle', 'globe', 'cup'],
    blurb: 'Last chapter. Smaller clues, less time, same old room.',
  },
];

/* Grade bands for a finished level, by score. */
const GRADES = [
  { min: 9200, grade: 'S', note: 'Nothing in this room escapes you.' },
  { min: 7600, grade: 'A', note: 'A librarian would hire you on sight.' },
  { min: 5800, grade: 'B', note: 'Sharp eyes, minor dust.' },
  { min: 3800, grade: 'C', note: 'The cat noticed more, but he is smug.' },
  { min: 0,    grade: 'D', note: 'The study keeps its secrets tonight.' },
];

function gradeFor(score) {
  return GRADES.find((g) => score >= g.min) || GRADES[GRADES.length - 1];
}

/* A clean run with no hints and half the clock left lands near par. */
function parScore(levelDef) {
  let comboPay = 0;
  for (let i = 0; i < levelDef.diffs.length; i++) comboPay += 1000 + i * 150;
  return comboPay + Math.round(levelDef.seconds / 2) * 10;
}
