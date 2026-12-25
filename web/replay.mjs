import {clock} from './model.mjs';
import {hour, duration, tieReason, length} from './hour.mjs';

const el = id => document.getElementById(id);
const percent = n => (n/length*100) + '%';
const many = n => n + (n === 1 ? ' spot' : ' spots');
const names = {ad:'Ad', promo:'Promo', show:'Program', other:'Other'};
let frame;

export function pause() {
  cancelAnimationFrame(frame);
  frame = null;
  el('play').textContent = '▶︎ Play';
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});

function describe(a,b,pick) {
  const diff = a.ads - b.ads;
  const winner = diff === 0 ? 'tie' : diff > 0 ? a.code : b.code;
  const feedback = !pick ? '' : pick === winner ? 'You got it! ' : 'Surprise! ';
  if (diff) return feedback + winner + ' logged ' + duration(Math.abs(diff)) + ' more ad time.';
  const reason = tieReason(a,b);
  return feedback + 'A tie! ' + duration(a.ads) + ' of ads each.' + (reason ? '  ' + reason : '');
}

export function renderReplay({state, dayA, dayB, stations, label, node, sourceRecords, reveal, pick, offset}) {
  pause();
  const rows = [dayA, dayB].map((day,i) => {
    const result = hour(day,state.t);
    if (!result) return null;
    const code = i ? state.b : state.a;
    const {city,network} = stations[code];
    return {...result, day, code, city, network};
  });
  const [a,b] = rows;
  const available = !!(a && b);
  const quiz = available && state.quiz === '1';
  el('receipt').hidden = el('result').hidden = el('resultLink').hidden = !available || quiz;
  el('guess').hidden = !quiz;
  el('challengeLink').hidden = !available;
  el('copied').replaceChildren();
  el('airDate').textContent = label + ' · ' + clock(state.t) + ' local';
  el('gameTitle').textContent = available ? 'Which station ran more ad time?' : 'Try another hour';
  for (const id of ['stations','strips','onNow','math','evidence']) el(id).replaceChildren();
  if (!available) {
    el('copied').textContent = 'This hour crosses a reporting-day boundary. Try a time that fits both station days.';
    return;
  }
  for (const row of rows) {
    row.label = row.city + ' · ' + row.network + ' ' + row.code;
    row.titles = row.shows.length > 2 ? row.shows[0] + ' + ' + (row.shows.length - 1) + ' more programs'
      : row.shows.join(' / ') || 'No program listed';
  }
  if (quiz) {
    rows.forEach((row,i) => {
      const card = node('div',null,'puzzle');
      const tickets = node('div',null,'tickets');
      tickets.setAttribute('aria-hidden','true');
      for (const spot of row.spots) tickets.append(node('i'));
      card.append(node('b',row.label), node('p',row.titles), node('strong',many(row.spots.length)), tickets);
      el('stations').append(card);
      const button = el(i ? 'guessB' : 'guessA');
      button.textContent = a.city === b.city ? row.code : row.city;
      button.onclick = () => reveal(row.code);
    });
    el('tie').onclick = () => reveal('tie');
    return;
  }

  el('verdict').textContent = describe(a,b,pick);
  const warnings = [];
  for (const row of rows) {
    const band = node('div',null,'stationBand');
    const head = node('div',null,'bandHead');
    head.append(node('b',row.label),node('span',row.titles),
      node('strong',many(row.spots.length) + ' · ' + duration(row.ads)));
    const track = node('div',null,'track gap');
    track.setAttribute('aria-hidden','true');
    // Draw one contiguous colour per row. Thinner spots keep their exact widths.
    let edge = 0;
    while (edge < length) {
      const item = row.timeline[edge];
      let end = edge + 1;
      while (end < length && item === row.timeline[end]) end++;
      if (item) {
        const chip = node('span',null,item.kind);
        chip.style.left = percent(edge);
        chip.style.width = percent(end-edge);
        chip.title = clock(state.t + edge) + ' · ' + item.type + ' · ' + item.title;
        track.append(chip);
      }
      edge = end;
    }
    track.onclick = event => {
      const box = track.getBoundingClientRect();
      pause();
      seek(Math.floor(length * (event.clientX - box.left) / box.width));
    };
    row.needle = node('i');
    track.append(row.needle);
    band.append(head,track);
    el('strips').append(band);
    row.current = node('button');
    row.current.setAttribute('aria-controls','evidence');
    row.current.onclick = () => {
      pause();
      const record = sourceRecords(row.day,[row.active.index],row.code,row.code + ' · Filed entry',true);
      el('evidence').replaceChildren(record);
      record.open = true;
      record.querySelector('summary').focus();
    };
    el('onNow').append(row.current);

    const card = node('article',null,'card');
    const top = node('div',null,'bill');
    top.append(node('b',row.label), node('p',many(row.spots.length) + ' · ' + duration(row.ads) + ' of ads'),
      node('small',duration(row.promos) + ' of promotions excluded'));
    const list = node('div',null,'split');
    for (const [time,count] of [...row.split].sort(([x],[y]) => x-y)) {
      const line = node('div');
      const fill = node('i');
      fill.style.width = (100 * count*time / Math.max(a.ads,b.ads,1)) + '%';
      line.append(fill,node('span',count + ' × ' + time + 's'),node('b',duration(count*time)));
      list.append(line);
    }
    top.append(list);
    card.append(top, sourceRecords(row.day, row.pieces.map(p => p.index), row.code, 'Inspect the hour’s log'));
    el('math').append(card);
    if (row.overlap) warnings.push(row.code + ' has overlapping spots. Totals count each second once, with ads first. Individual lengths can add up to more.');
    if (row.missing) warnings.push(row.code + ' has rows without a valid duration. These are omitted.');
  }
  el('alerts').textContent = warnings.join(' ');
  const stops = [...new Set(rows.flatMap(row => row.spots.map(p => p.from)))].sort((x,y) => x-y);
  const scrub = el('scrub');
  function seek(second) {
    const t = Math.min(length - 1, Math.max(0, second));
    el('evidence').replaceChildren();
    scrub.value = t;
    const text = clock(state.t + t);
    scrub.setAttribute('aria-valuetext', text);
    el('stamp').textContent = text;
    el('nextSpot').disabled = !stops.length || t >= stops.at(-1);
    el('prevSpot').disabled = !stops.length || t <= stops[0];
    for (const row of rows) {
      row.needle.style.left = percent(t);
      const item = row.timeline[t];
      if (item === row.active) continue;
      row.active = item;
      row.current.disabled = !item;
      const entry = item ? names[item.kind] + ' · ' + (item.title || item.type) : 'No matching row';
      row.current.replaceChildren(node('b',row.code), document.createTextNode(entry));
      if (item) row.current.append(node('small','Inspect line ' + item.line + ' · ' + item.type + ' ↗'));
    }
  }
  const jump = second => {pause(); seek(second);};
  el('prevSpot').onclick = () => jump(stops.findLast(n => n < Number(scrub.value)));
  el('nextSpot').onclick = () => jump(stops.find(n => n > Number(scrub.value)));
  scrub.oninput = () => jump(Number(scrub.value));
  el('play').onclick = () => {
    if (frame != null) {pause(); return;}
    const start = performance.now();
    const at = Number(scrub.value) === length - 1 ? 0 : Number(scrub.value);
    seek(at);
    el('play').textContent = 'Ⅱ Pause';
    function tick(now) {
      const second = at + Math.floor(Math.max(now - start,0) * .06);
      if (second !== Number(scrub.value)) seek(second);
      if (second >= length - 1) pause();
      else frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  };
  seek(offset);
}
