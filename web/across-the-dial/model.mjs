export const norm = s => s.normalize('NFKD').replace(/\p{M}/gu, '').toLocaleLowerCase('en-CA').trim();
export const findTitles = (titles, term) => {
  const q = norm(term);
  return titles.filter(([name]) => norm(name).includes(q));
};
export const dayNumber = row => Number(row[1].slice(4));
export function byDay(rows, code, days) {
  const counts = Array(days).fill(0);
  for (const row of rows) if (!code || code === row[0]) counts[dayNumber(row)-1]++;
  return counts;
}
export const byStart = (a,b) => a[1].localeCompare(b[1]) || a[2].localeCompare(b[2]) || a[0].localeCompare(b[0]);
