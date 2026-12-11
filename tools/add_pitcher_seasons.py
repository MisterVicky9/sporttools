"""Rebuilds vickyplus-data.json from a FanGraphs pitching export (split by team) covering more seasons.
Existing rows keep gmLI, K%+, BB%+ and vFA (pi) (not in the export); rows only in the old file (position players on the mound) are kept.
New seasons get vFA (sc) in vFA (pi) and gmLI stays blank. K%+ and BB%+ for new rows are 100 * rate / league rate (no park factor, which is what FanGraphs' K%+ and BB%+ match best).
Usage: python tools/add_pitcher_seasons.py fangraphs_pitching.csv [vickyplus-data.json]"""
import json, sys, os, math, pandas as pd
p = sys.argv[2] if len(sys.argv) > 2 else 'vickyplus-data.json'
d = json.load(open(p))
for c in d['columns']:
    if c['name'] == 'WAR': c['name'] = 'fWAR'   # FanGraphs WAR, to sit beside vWAR
cols = [c['name'] for c in d['columns']]
g = pd.read_csv(sys.argv[1], encoding='utf-8-sig', low_memory=False)
g = g.loc[:, ~g.columns.duplicated()].drop_duplicates(['Season', 'PlayerId', 'Team'])
key = lambda s, i, t: (int(s), int(float(i)), t)
old = {key(r[cols.index('Season')], r[cols.index('PlayerId')], r[cols.index('Team')]): r for r in d['rows']}
SRC = {'fWAR': 'WAR'}
keep = {'vFA (pi)': 'vFA (sc)', 'gmLI': None, 'K%+': None, 'BB%+': None}
clean = lambda v: None if v is None or (isinstance(v, float) and math.isnan(v)) else (int(v) if hasattr(v, 'item') and float(v).is_integer() and not isinstance(v, float) else (v.item() if hasattr(v, 'item') else v))
lg = g.groupby('Season')[['SO', 'BB', 'TBF']].sum()
def plus(rec, rate, col):
    s = int(rec['Season'])
    return 100 * rec[rate] / (lg.at[s, col] / lg.at[s, 'TBF'])
EXTRA = [c for c in ('R', 'ER', 'Pitches') if c not in cols and c in g.columns]
for c in EXTRA: d['columns'].append({'name': c, 'kind': 'stat', 'type': 'num', 'fmt': 'int', 'agg': 'sum'})
rows, seen = [], set()
for rec in g.to_dict('records'):
    k = key(rec['Season'], rec['PlayerId'], rec['Team']); seen.add(k); o = old.get(k)
    out = []
    for c in cols:
        if c in keep:
            v = o[cols.index(c)] if o else (rec.get(keep[c]) if keep[c] else (plus(rec, c[:-1], 'SO' if c[0] == 'K' else 'BB') if c != 'gmLI' and pd.notna(rec.get(c[:-1])) else None))
        else:
            v = rec.get(SRC.get(c, c))
        out.append(clean(v))
    rows.append(out + [clean(rec.get(c)) for c in EXTRA])
rows += [r + [None] * len(EXTRA) for k, r in old.items() if k not in seen]
d['rows'] = rows
json.dump(d, open(p, 'w'), separators=(',', ':'))
print(len(rows), 'rows;', sum(k not in seen for k in old), 'old-only rows kept')
