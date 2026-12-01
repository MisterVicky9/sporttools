"""Builds defense-data.json: one row per player, season, team and position, from tools/defense.csv. Def comes from hitters-data.json."""
import json, os
import pandas as pd
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.dirname(here)
d = pd.read_csv(os.path.join(here, 'defense.csv'), encoding='utf-8-sig')
d = d[d.Pos != 'P'].copy()
d['Inn'] = d.Inn.map(lambda x: int(x + 1e-9) + round((x - int(x + 1e-9)) * 10) / 3)    # .1 and .2 are thirds of an inning
d = d.rename(columns={'SB': 'SB Against', 'CS': 'CS Against', 'WP': 'WP (C)'})
h = json.load(open(os.path.join(root, 'hitters-data.json'))); hn = [c['name'] for c in h['columns']]
H = pd.DataFrame(h['rows'], columns=hn)
rpw = pd.read_csv(os.path.join(os.path.dirname(here), 'guts.csv'), encoding='utf-8-sig').set_index('Season')['R/W']
d = d.merge(H[['Season', 'PlayerId', 'Team', 'Def']].drop_duplicates(['Season', 'PlayerId', 'Team']), on=['Season', 'PlayerId', 'Team'], how='left')
d['dWAR'] = d.Def / d.Season.astype(int).map(rpw)
INFO = ['Season', 'Name', 'Team', 'Pos']
SUM = ['G', 'GS', 'Inn', 'PO', 'A', 'E', 'FE', 'TE', 'DP', 'DPS', 'DPT', 'DPF', 'Scp', 'SB Against', 'CS Against', 'PB', 'WP (C)',
       'Range', 'Arm', 'Throwing', 'Blocking', 'Framing', 'FRV', 'Inf DP', '1B Rec']
AVG = ['FP', 'Def', 'dWAR']; IDS = ['NameASCII', 'PlayerId', 'MLBAMID']
FMT = {'Inn': 'd1', 'FP': 'd3', 'Def': 'd1', 'dWAR': 'd1'}
cols = [{'name': c, 'kind': 'info', 'type': 'text' if c in ('Name', 'Team', 'Pos', 'NameASCII') else 'num', 'fmt': 'text' if c in ('Name', 'Team', 'Pos', 'NameASCII') else 'int', 'agg': 'first'} for c in INFO + IDS]
cols += [{'name': c, 'kind': 'stat', 'type': 'num', 'fmt': FMT.get(c, 'int'), 'agg': 'sum'} for c in SUM]
cols += [{'name': c, 'kind': 'stat', 'type': 'num', 'fmt': FMT[c], 'agg': 'wavg'} for c in AVG]
order = INFO + IDS + SUM + AVG
rows = [[None if pd.isna(v) else (round(float(v), 3) if not isinstance(v, str) else v) for v in r] for r in d[order].itertuples(index=False)]
for r in rows: r[0] = int(r[0])
json.dump({'columns': cols, 'rows': rows}, open(os.path.join(root, 'defense-data.json'), 'w'), separators=(',', ':'))
print(len(rows), 'rows')
