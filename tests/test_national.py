import gzip
import json
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT/'scripts'))
from national import decode


class National(unittest.TestCase):
    def test_mixed_files(self):
        for enc in ['utf-8-sig', 'utf-16', 'cp1252']:
            self.assertEqual(decode('Québec'.encode(enc)), 'Québec')

    def test_title_integrity(self):
        for folder in sorted((ROOT/'snapshots').glob('????-??/national')):
            meta = json.loads((folder/'manifest.json').read_bytes())
            def unpack(name):
                return json.loads(gzip.decompress((folder/(str(name)+'.json.gz')).read_bytes()))
            titles = unpack('titles')
            self.assertEqual(sum(t[1] for t in titles), meta['starts'])
            self.assertEqual(len(titles), meta['titles'])
            if meta['month']!='2026-10':
                continue
            self.assertEqual((meta['rows'],meta['codes']), (5343856,218))
            entry = next(t for t in titles if t[0]=='The Littlest Hobo')
            rows = unpack(entry[3])[entry[4]]
            self.assertEqual(len({tuple(r[:3]) for r in rows}),832)
            self.assertEqual(len({r[0] for r in rows}),31)
            self.assertEqual(len({r[1] for r in rows if r[0]=='ASN'}),31)
            for row in rows:
                for idx, n, text in row[3]:
                    self.assertEqual(text[36:86].strip(), entry[0])
                    self.assertIn('.log',meta['files'][idx])
                    self.assertGreater(n,0)
