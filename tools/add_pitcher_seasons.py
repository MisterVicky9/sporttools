"""Rebuilds vickyplus-data.json from a FanGraphs pitching export (split by team) covering more seasons.
Existing rows keep gmLI, K%+, BB%+ and vFA (pi) (not in the export); rows only in the old file (position players on the mound) are kept.
New seasons get vFA (sc) in vFA (pi) and gmLI stays blank. K%+ and BB%+ for new rows are 100 * (rate / park factor) / league rate, with the park factor from park-factors.csv at half strength (a team plays half its games at home); seasons without park factors (2015) are league-adjusted only.
Usage: python tools/add_pitcher_seasons.py fangraphs_pitching.csv [vickyplus-data.json]"""
import json, sys, os, math, pandas as pd
p = sys.argv[2] if len(sys.argv) > 2 else 'vickyplus-data.json'
d = json.load(open(p)); cols = [c['name'] for c in d['columns']]
g = pd.read_csv(sys.argv[1], encoding='utf-8-sig', low_memory=False)
g = g.loc[:, ~g.columns.duplicated()].drop_duplicates(['Season', 'PlayerId', 'Team'])
key = lambda s, i, t: (int(s), int(float(i)), t)
old = {key(r[cols.index('Season')], r[cols.index('PlayerId')], r[cols.index('Team')]): r for r in d['rows']}
keep = {'vFA (pi)': 'vFA (sc)', 'gmLI': None, 'K%+': None, 'BB%+': None}
clean = lambda v: None if v is None or (isinstance(v, float) and math.isnan(v)) else (int(v) if hasattr(v, 'item') and float(v).is_integer() and not isinstance(v, float) else (v.item() if hasattr(v, 'item') else v))
NICK = {'ARI': 'Diamondbacks', 'ATL': 'Braves', 'BAL': 'Orioles', 'BOS': 'Red Sox', 'CHC': 'Cubs', 'CHW': 'White Sox', 'CIN': 'Reds', 'CLE': 'Guardians', 'COL': 'Rockies', 'DET': 'Tigers', 'HOU': 'Astros', 'KCR': 'Royals', 'LAA': 'Angels', 'LAD': 'Dodgers', 'MIA': 'Marlins', 'MIL': 'Brewers', 'MIN': 'Twins', 'NYM': 'Mets', 'NYY': 'Yankees', 'OAK': 'Athletics', 'ATH': 'Athletics', 'PHI': 'Phillies', 'PIT': 'Pirates', 'SDP': 'Padres', 'SEA': 'Mariners', 'SFG': 'Giants', 'STL': 'Cardinals', 'TBR': 'Rays', 'TEX': 'Rangers', 'TOR': 'Blue Jays', 'WSN': 'Nationals'}
pf = pd.read_csv(os.path.join(os.path.dirname(os.path.abspath(p)), 'park-factors.csv'), encoding='utf-8-sig').set_index(['Season', 'Team'])
lg = g.groupby('Season')[['SO', 'BB', 'TBF']].sum()
def plus(rec, rate, col):
    t = NICK.get(rec['Team']); s = int(rec['Season'])
    for n in ([t, 'Indians'] if t == 'Guardians' else [t]):
        if (s, n) in pf.index: f = 1 + (pf.at[(s, n), col] / 100 - 1) / 2; break
    else: f = 1
    return 100 * (rec[rate] / f) / (lg.at[s, col] / lg.at[s, 'TBF'])
rows, seen = [], set()
for rec in g.to_dict('records'):
    k = key(rec['Season'], rec['PlayerId'], rec['Team']); seen.add(k); o = old.get(k)
    out = []
    for c in cols:
        if c in keep:
            v = o[cols.index(c)] if o else (rec.get(keep[c]) if keep[c] else (plus(rec, c[:-1], 'SO' if c[0] == 'K' else 'BB') if c != 'gmLI' and pd.notna(rec.get(c[:-1])) else None))
        else:
            v = rec.get(c)
        out.append(clean(v))
    rows.append(out)
rows += [r for k, r in old.items() if k not in seen]
d['rows'] = rows
json.dump(d, open(p, 'w'), separators=(',', ':'))
print(len(rows), 'rows;', sum(k not in seen for k in old), 'old-only rows kept')
