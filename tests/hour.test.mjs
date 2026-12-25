import test from 'node:test';
import assert from 'node:assert/strict';
import {hour, tieReason, duration} from '../web/hour.mjs';

const row = (code,start,duration,title,end='      ') => '2' + code + ' '.repeat(14) + start + end + duration + title;
const day = (...lines) => ({boundary:6*3600, rows:lines.map((line,i) => [i+1,line])});

test('overlapping program rows stay underneath commercials, promos and non-commercial spots', () => {
  const sample = hour(day(
    row('PGR','200000','010000','Program','210000'),
    row('PRC','200000','000005','Bumper'),
    row('COM','200005','000030','Ad'),
    row('PRO','200035','000010','Trailer'),
    row('NRN','200045','000010','Other')
  ),72000);
  assert.equal(sample.ads,30);
  assert.equal(sample.promos,15);
  assert.equal(sample.overlap,false);
  assert.deepEqual([0,5,35,45,55,3599].map(t => sample.timeline[t].kind),
    ['promo','ad','promo','other','show','show']);
  assert.deepEqual(sample.shows,['Program']);
});

test('include clipped ads but exclude adjacent spots outside the local hour', () => {
  const sample = hour(day(
    row('COM','195930','000030','Ends at start'),
    row('COM','195945','000030','Spans start'),
    row('COM','205950','000030','Spans end'),
    row('COM','210000','000030','Starts at end')
  ),72000);
  assert.deepEqual(sample.spots.map(p => p.line), [2,3]);
  assert.equal(sample.ads,25);
  assert.equal(sample.timeline[15],null);
  assert.equal(sample.timeline[3599].line,3);
  assert.deepEqual([...sample.split], [[15,1],[10,1]]);
});

test('honour midnight, reporting boundaries, segmented and paid programs', () => {
  const source = day(
    row('PFS','233000','001000','Part one','234000'),
    row('SEG','234000','002000','Part two','000000'),
    row('PGI','000000','003000','Paid','003000'),
    row('COM','000015','000015','Spot')
  );
  assert.equal(hour(source,5*3600),null);
  assert.equal(hour(source,29*3600+1),null);
  assert.equal(hour(source,29*3600).ads,0);
  assert.equal(hour(source,86400).ads,15);
  const midnight = hour(source,84600);
  assert.deepEqual(midnight.shows,['Part one','Part two','Paid']);
  assert.equal(midnight.timeline[1799].type,'SEG');
  assert.equal(midnight.timeline[1800].type,'PGI');
});

test('sum each second once and flag conflicts or missing durations', () => {
  const sample = hour(day(
    row('COM','200000','000030','A'),
    row('COM','200015','000030','B'),
    row('PRC','200040','000010','C'),
    row('COM','200100','      ','D')
  ),72000);
  assert.equal(sample.ads,45);
  assert.equal(sample.promos,5);
  assert.equal(sample.timeline[41].type,'COM');
  assert.ok(sample.overlap && sample.missing);
  assert.equal(tieReason(sample,sample),'');
});

test('equal airtime can conceal different numbers of spots', () => {
  const left = hour(day(row('COM','200000','000015','A'),row('COM','200015','000015','B')),72000);
  const right = hour(day(row('COM','200000','000030','C')),72000);
  assert.equal(tieReason(left,right),'2 × 15s = 1 × 30s');
  assert.equal(tieReason(right,left),'1 × 30s = 2 × 15s');
  assert.equal(tieReason(left,left),'');
  assert.equal(duration(775),'12m 55s');
});
