import {fields} from './model.mjs';

export const length = 3600;
const dayLength = 86400;
function seconds(time) {
  if (!/^\d\d[0-5]\d[0-5]\d$/.test(time)) return NaN;
  return Number(time.slice(0,2))*3600 + Number(time.slice(2,4))*60 + Number(time.slice(4));
}
const kinds = {PGR:'show', PGI:'show', PFS:'show', SEG:'show', COM:'ad', PRO:'promo', PRC:'promo'};

// Program rows often span the entire slot, including every spot. Keep them
// underneath the spots. Never add program durations to the ad tally.
export function hour(day, start) {
  if (start < day.boundary || start + length > day.boundary + dayLength) return null;
  const pieces = [];
  let missing = false;
  for (const [index,[line,raw]] of day.rows.entries()) {
    const f = fields(raw);
    const kind = kinds[f.type] || 'other';
    const time = seconds(f.start);
    const at = time < day.boundary ? time + dayLength : time;
    const duration = kind === 'show' && f.end ?
      (seconds(f.end) - at + 2*dayLength) % dayLength : seconds(f.duration);
    if (!Number.isFinite(duration)) {
      if (at >= start && at < start + length) missing = true;
      continue;
    }
    const from = Math.max(at - start, 0), to = Math.min(at + duration - start, length);
    if (to > from) pieces.push({index, line, from, to, kind, type:f.type, title:f.title});
  }
  pieces.sort((a,b) => a.from - b.from || a.index - b.index);
  // One sample per logged second. If two COM records overlap, retain both
  // records and count the shared seconds once. COM takes visual precedence.
  const timeline = new Array(length).fill(null);
  let overlap = false;
  for (const kind of ['show','other','promo','ad']) {
    for (const piece of pieces.filter(p => p.kind === kind)) {
      for (let i = piece.from; i < piece.to; i++) {
        if (timeline[i] && timeline[i].kind !== 'show') overlap = true;
        timeline[i] = piece;
      }
    }
  }
  const spots = pieces.filter(p => p.kind === 'ad');
  const split = new Map();
  for (const spot of spots) {
    const time = spot.to - spot.from;
    split.set(time, (split.get(time) || 0) + 1);
  }
  const ads = timeline.filter(p => p?.kind === 'ad').length;
  const promos = timeline.filter(p => p?.kind === 'promo').length;
  const shows = [...new Set(pieces.filter(p => p.kind === 'show').map(p => p.title).filter(Boolean))];
  return {pieces, timeline, spots, split, ads, promos, shows, overlap, missing};
}

export function duration(seconds) {
  const mins = Math.floor(seconds / 60);
  return (mins ? mins + 'm ' : '') + (seconds % 60) + 's';
}

// Explain a tie directly from the two length distributions.
export function tieReason(a,b) {
  if (a.overlap || b.overlap) return '';
  const left = [], right = [];
  for (const time of new Set([...a.split.keys(), ...b.split.keys()])) {
    const diff = (a.split.get(time) || 0) - (b.split.get(time) || 0);
    if (diff) (diff > 0 ? left : right).push(Math.abs(diff) + ' × ' + time + 's');
  }
  if (!left.length || !right.length) return '';
  return left.join(' + ') + ' = ' + right.join(' + ');
}
