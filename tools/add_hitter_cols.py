import json, sys, pandas as pd
fg, allbb, fb, hhfb = sys.argv[1:5]
d = json.load(open('hitters-data.json')); n = [c['name'] for c in d['columns']]
rd = lambda p: pd.read_csv(p, encoding='utf-8-sig').drop_duplicates(['player_id', 'year']).set_index(['player_id', 'year'])
a, f, h = rd(allbb), rd(fb).reindex(rd(allbb).index), rd(hhfb).reindex(rd(allbb).index)
sc = pd.DataFrame({'FB EV': f.launch_speed.where(f.bip >= 5), 'HH FB Share': h.bip.fillna(0) / a.bip.where(a.bip > 0)})
g = pd.read_csv(fg, encoding='utf-8-sig', low_memory=False).drop_duplicates(['PlayerId', 'Season', 'Team']).set_index(['PlayerId', 'Season', 'Team'])
new = [('O-Swing%', 'pct'), ('Z-Swing%', 'pct'), ('FB EV', 'd1'), ('HH FB Share', 'pct')]
for k, _ in new:
    if k in n: sys.exit(k + ' already in the data')
cols = {k: [] for k, _ in new}; hit = 0
for r in d['rows']:
    pid, s, t, m = int(r[n.index('PlayerId')]), int(r[n.index('Season')]), r[n.index('Team')], r[n.index('MLBAMID')]
    gk, sk = (pid, s, t), (int(m), s) if m == m and m is not None else None
    for k in ('O-Swing%', 'Z-Swing%'): cols[k].append(None if gk not in g.index or pd.isna(g.at[gk, k]) else round(float(g.at[gk, k]), 6))
    for k in ('FB EV', 'HH FB Share'): cols[k].append(None if sk is None or sk not in sc.index or pd.isna(sc.at[sk, k]) else round(float(sc.at[sk, k]), 6))
for k, fmt in new:
    d['columns'].append({'name': k, 'kind': 'stat', 'type': 'num', 'fmt': fmt, 'agg': 'wavg'})
    for r, v in zip(d['rows'], cols[k]): r.append(v)
    print(k, sum(v is not None for v in cols[k]), '/', len(cols[k]))
json.dump(d, open('hitters-data.json', 'w'), separators=(',', ':'))
