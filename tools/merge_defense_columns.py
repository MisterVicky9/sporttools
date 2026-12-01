"""Adds fielding columns from tools/defense.csv to hitters-data.json (one value per player, season and team)."""
import json, os
import pandas as pd
here = os.path.dirname(os.path.abspath(__file__)); path = os.path.join(os.path.dirname(here), 'hitters-data.json')
SUM = {'Inn': 'Inn', **{'Inn ' + p: 'Inn ' + p for p in ['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF']}, 'PO': 'PO', 'A': 'A', 'E': 'E', 'FE': 'FE', 'TE': 'TE', 'DP': 'DP', 'DPS': 'DPS', 'DPT': 'DPT', 'DPF': 'DPF', 'Scp': 'Scp',
       'SB': 'SB Against', 'CS': 'CS Against', 'PB': 'PB', 'WP': 'WP (C)', 'Range': 'Range', 'Arm': 'Arm', 'Throwing': 'Throwing',
       'Blocking': 'Blocking', 'Framing': 'Framing', 'FRV': 'FRV', 'Inf DP': 'Inf DP', '1B Rec': '1B Rec'}
FMT = {'Inn': 'd1', 'FP': 'd3', **{'Inn ' + p: 'd1' for p in ['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF']}}
d = pd.read_csv(os.path.join(here, 'defense.csv'), encoding='utf-8-sig')
d = d[d.Pos != 'P'].copy()
d['Inn'] = d.Inn.map(lambda x: int(x + 1e-9) + round((x - int(x + 1e-9)) * 10) / 3)    # .1 and .2 are thirds of an inning
g = d.groupby(['Season', 'PlayerId', 'Team'])[[k for k in SUM if not k.startswith('Inn ')]].sum(min_count=1)
INN = ['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF']
for p in INN: g['Inn ' + p] = d[d.Pos == p].groupby(['Season', 'PlayerId', 'Team']).Inn.sum()
g['FP'] = (g.PO + g.A) / (g.PO + g.A + g.E)
pos = d.sort_values('Inn').groupby(['Season', 'PlayerId', 'Team']).Pos.last()    # most innings = primary position
h = json.load(open(path)); names = [c['name'] for c in h['columns']]
for x in ('Pos', 'dWAR'):
    if x in names:
        i = names.index(x); h['columns'].pop(i); names.pop(i)
        for r in h['rows']: r.pop(i)
rpw = pd.read_csv(os.path.join(os.path.dirname(here), 'guts.csv'), encoding='utf-8-sig').set_index('Season')['R/W']
new = [c for c in list(SUM.values()) + ['FP'] if c not in names]
for c in [c for c in list(SUM.values()) + ['FP'] if c in names]:
    i = names.index(c); h['columns'].pop(i); names.pop(i)
    for r in h['rows']: r.pop(i)
src = {v: k for k, v in SUM.items()}; src['FP'] = 'FP'
iS, iP, iT = names.index('Season'), names.index('PlayerId'), names.index('Team')
for c in list(SUM.values()) + ['FP']:
    h['columns'].append({'name': c, 'kind': 'stat', 'type': 'num', 'fmt': FMT.get(c, 'int'), 'agg': 'wavg' if c == 'FP' else 'sum'})
h['columns'].append({'name': 'Pos', 'kind': 'info', 'type': 'text', 'fmt': 'text', 'agg': 'first'})
h['columns'].append({'name': 'dWAR', 'kind': 'stat', 'type': 'num', 'fmt': 'd1', 'agg': 'sum'})
iD = names.index('Def')
for r in h['rows']:
    k = (int(r[iS]), r[iP], r[iT]); row = g.loc[k] if k in g.index else None
    for c in list(SUM.values()) + ['FP']:
        v = None if row is None else row[src[c]]
        r.append(None if v is None or pd.isna(v) else round(float(v), 3))
    r.append(pos.get(k))
    r.append(None if r[iD] is None else round(r[iD] / rpw[int(r[iS])], 2))
json.dump(h, open(path, 'w'), separators=(',', ':'))
print(len(h['rows']), 'rows;', sum(r[-3] is not None for r in h['rows']), 'with fielding data')
