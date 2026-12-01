import json, sys, pandas as pd
fg, allbb, fb, hhfb, pfb, hhpfb = sys.argv[1:7]
d = json.load(open(sys.argv[7] if len(sys.argv) > 7 else 'hitters-data.json')); n = [c['name'] for c in d['columns']]
rd = lambda p: pd.read_csv(p, encoding='utf-8-sig').drop_duplicates(['player_id', 'year']).set_index(['player_id', 'year'])
a = rd(allbb)
SPL = {'FB': fb, 'HH FB': hhfb, 'Pull FB': pfb, 'HH Pull FB': hhpfb}
PER = [('BBE', 'bip', 'int', 'sum'), ('HR', 'hrs', 'int', 'sum'), ('EV', 'launch_speed', 'd1', 'wavg'), ('LA', 'launch_angle', 'd1', 'wavg'), ('Dist', 'bbdist', 'd1', 'wavg'),
       ('Barrel%', 'barrels_per_bbe_percent', 'pct', 'wavg'), ('wOBA', 'woba', 'd3', 'wavg'), ('xwOBA', 'xwoba', 'd3', 'wavg'), ('SLG', 'slg', 'd3', 'wavg'), ('xSLG', 'xslg', 'd3', 'wavg')]
sc, meta = pd.DataFrame(index=a.index), []
for lab, p in SPL.items():
    s = rd(p).reindex(a.index); ok = s.bip >= 5
    sc[lab + ' BBE'] = s.bip.fillna(0); sc[lab + '%' if lab != 'FB' else 'FB% (sc)'] = s.bip.fillna(0) / a.bip.where(a.bip > 0); sc[lab + ' HR'] = s.hrs.fillna(0); sc[lab + ' HR%'] = (s.hrs / s.bip).where(ok)
    meta += [(lab + ' BBE', 'int', 'sum'), (lab + '%' if lab != 'FB' else 'FB% (sc)', 'pct', 'wavg'), (lab + ' HR', 'int', 'sum'), (lab + ' HR%', 'pct', 'wavg')]
    for nm, col, fmt, agg in PER[2:]:
        sc[lab + ' ' + nm] = (s[col] / (100 if nm == 'Barrel%' else 1)).where(ok); meta.append((lab + ' ' + nm, fmt, agg))
g = pd.read_csv(fg, encoding='utf-8-sig', low_memory=False).drop_duplicates(['PlayerId', 'Season', 'Team']).set_index(['PlayerId', 'Season', 'Team'])
new = [('O-Swing%', 'pct', 'wavg'), ('Z-Swing%', 'pct', 'wavg')] + meta
for k, *_ in new:
    if k in n: sys.exit(k + ' already in the data')
cols = {k: [] for k, *_ in new}
for r in d['rows']:
    pid, s, t, m = int(r[n.index('PlayerId')]), int(r[n.index('Season')]), r[n.index('Team')], r[n.index('MLBAMID')]
    gk, sk = (pid, s, t), ((int(m), s) if m is not None and m == m else None)
    for k in ('O-Swing%', 'Z-Swing%'): cols[k].append(None if gk not in g.index or pd.isna(g.at[gk, k]) else round(float(g.at[gk, k]), 6))
    for k, *_ in meta: cols[k].append(None if sk is None or sk not in sc.index or pd.isna(sc.at[sk, k]) else round(float(sc.at[sk, k]), 6))
for k, fmt, agg in new:
    d['columns'].append({'name': k, 'kind': 'stat', 'type': 'num', 'fmt': fmt, 'agg': agg})
    for r, v in zip(d['rows'], cols[k]): r.append(v)
print(len(new), 'columns added;', sum(v is not None for v in cols['FB EV']), 'rows with FB EV')
json.dump(d, open('hitters-data.json', 'w'), separators=(',', ':'))
