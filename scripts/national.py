"""Index every named PGR start in a STAR2 archive. Preserve duplicate source lines."""
import calendar
from collections import defaultdict
from datetime import date
import gzip
import hashlib
import json
from pathlib import Path
import re
from zipfile import ZipFile

from logs import packed


def decode(raw):
    if raw.startswith((b'\xff\xfe', b'\xfe\xff')):
        return raw.decode('utf-16')
    try:
        return raw.decode('utf-8-sig')
    except UnicodeDecodeError:
        return raw.decode('cp1252')


def index(archive, month, retrieved, target):
    year, m = map(int, month.split('-'))
    dates = {date(year, m, d).strftime('%y%m%d') for d in range(1, calendar.monthrange(year, m)[1]+1)}
    records = defaultdict(dict)
    files = []
    seen_dates = set()
    codes = set()
    count = rows = 0
    with ZipFile(archive) as logs:
        for name in sorted(n for n in logs.namelist() if n.lower().endswith('.log')):
            file_no = len(files)
            files.append(name)
            before = rows
            for line_no, line in enumerate(decode(logs.read(name)).split('\n'), 1):
                line = line.rstrip('\r')
                if not line.strip():
                    continue
                rows += 1
                if line[1:4] != 'PGR':
                    continue
                code, stamp, clock, title = line[6:12].strip(), line[12:18], line[18:24], line[36:86].strip()
                if (not title or not code or stamp not in dates or len(line) < 86 or
                        not re.fullmatch(r'(?:[01]\d|2[0-3])[0-5]\d[0-5]\d', clock)):
                    raise ValueError(f'Invalid PGR at {name} line {line_no}')
                records[title].setdefault((code, stamp, clock), []).append([file_no, line_no, line])
                seen_dates.add(stamp)
                codes.add(code)
                count += 1
            if before == rows:
                raise ValueError(f'Empty station log {name}')
    if len(files) < 100 or len(codes) < 100 or count < 100000 or dates != seen_dates:
        raise ValueError('Unexpected national coverage. Review archive before publishing.')
    target.mkdir()
    titles, batch = [], []
    # Pack records by title, with a smaller shard to fetch on each selection.
    parts = 0
    size = 0
    for title in sorted(records, key=lambda t: (-len(records[t]), t)):
        starts = records[title]
        titles.append([title, len(starts), len({k[0] for k in starts}), parts, len(batch)])
        batch.append([[*k, v] for k, v in sorted(starts.items())])
        size += len(starts)
        if size >= 1500 or len(titles) == len(records):
            (target / f'{parts}.json.gz').write_bytes(gzip.compress(packed(batch), compresslevel=6, mtime=0))
            batch = []
            size = 0
            parts += 1
    (target / 'titles.json.gz').write_bytes(gzip.compress(packed(titles), mtime=0))
    meta = dict(month=month, retrieved=retrieved, sha256=hashlib.sha256(archive.read_bytes()).hexdigest(),
                url=f'https://applications.crtc.gc.ca/OpenData/Television%20Logs/STAR2/{year}/{month}.zip',
                files=files, rows=rows, codes=len(codes), lines=count, starts=sum(t[1] for t in titles),
                days=len(dates), parts=parts, titles=len(titles))
    (target / 'manifest.json').write_bytes(packed(meta))
    return meta


def publish(folders, dest):
    import shutil
    months = []
    for folder in folders:
        src = folder / 'national'
        if not src.exists():
            continue
        meta = json.loads((src/'manifest.json').read_text())
        if folder.name != meta['month'] or any(not (src / f'{p}.json.gz').exists() for p in range(meta['parts'])):
            raise ValueError('Incomplete national index')
        shutil.copytree(src, dest / folder.name / 'national')
        months.append(folder.name)
    if not months:
        raise ValueError('Missing national index')
    (dest/'national.json').write_bytes(packed(months))


if __name__ == '__main__':
    import argparse
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('month')
    p.add_argument('archive', type=Path)
    p.add_argument('target', type=Path)
    args = p.parse_args()
    manifest = index(args.archive, args.month, date.today().isoformat(), args.target)
    print(manifest['starts'], 'distinct starts')
