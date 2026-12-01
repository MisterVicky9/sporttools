"""Adds the Heart/Shadow/Chase/Waste zone columns from a FanGraphs hitter export (split by team) to hitters-data.json.
Usage: python tools/add_hitter_zone_cols.py fangraphs_hitters.csv [hitters-data.json]"""
import json, sys, pandas as pd
p = sys.argv[2] if len(sys.argv) > 2 else 'hitters-data.json'
d = json.load(open(p)); n = [c['name'] for c in d['columns']]
g = pd.read_csv(sys.argv[1], encoding='utf-8-sig', low_memory=False)
g = g.loc[:, ~g.columns.duplicated()].drop_duplicates(['PlayerId', 'Season', 'Team']).set_index(['PlayerId', 'Season', 'Team'])
new = [z + '-' + m for z in 'HCSW' for m in ('Swing%', 'Contact%', 'Zone%')]
new = [c for c in new if c not in n]
for c in new:
    d['columns'].append({'name': c, 'kind': 'stat', 'type': 'num', 'fmt': 'pct', 'agg': 'wavg'})
hit = 0
for r in d['rows']:
    k = (int(r[n.index('PlayerId')]), int(r[n.index('Season')]), r[n.index('Team')])
    ok = k in g.index; hit += ok
    for c in new: r.append(round(float(g.at[k, c]), 6) if ok and pd.notna(g.at[k, c]) else None)
print(len(new), 'columns added;', hit, 'of', len(d['rows']), 'rows matched')
json.dump(d, open(p, 'w'), separators=(',', ':'))
