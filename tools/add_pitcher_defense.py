"""Adds IF Runs, OF Runs, Catch Runs, Def Runs, RA9, RA9def, vERA and vERA-, vWAR to vickyplus-data.json (run after add_pitcher_seasons.py).
Team infield (1B 2B 3B SS) and outfield (LF CF RF) FRV from defense-data.json are turned into runs per opportunity for that team and season:
infield FRV per ground ball allowed, outfield FRV per non-IFFB fly ball in play (HR removed). A pitcher's IF Runs = his ground balls x the team infield rate and OF Runs = his fly balls x the team outfield rate, so a pitcher with twice as many fly balls as ground balls gets twice the outfield weight.
Catch Runs = his pitches x the team's catcher FRV per pitch (framing and blocking act on every pitch). Def Runs = IF + OF + Catch.
RA9def = 9 x Def Runs / IP (runs per 9 the defense saved him); vERA = (RA9 + RA9def) / park factor, using the FanGraphs ERA- form, x + (x - x * PF) with PF the BASIC (runs) park factor from park-factors.csv divided by 100, at full strength; vERA- = 100 x vERA / league RA9.
vWAR is the FanGraphs pitcher WAR recipe (dynamic runs per win, replacement .03 for relievers to .12 for starters, reliever leverage from gmLI) with vERA in place of the park-adjusted FIP runs, computed per team stint. The baseline is the innings-weighted vERA of the stint's league that season, so a season's vWAR has the same league total as the FanGraphs WAR in the data (a small per-inning shift, about 0.01 WAR per 9, ties the two scales together). gmLI is blank before 2020 and counts as 1.
Usage: python tools/add_pitcher_defense.py [vickyplus-data.json] [defense-data.json]"""
import json, sys, os, pandas as pd, numpy as np
pp, dp = (sys.argv[1:3] + ['vickyplus-data.json', 'defense-data.json'][len(sys.argv[1:3]):])[:2] if len(sys.argv) > 2 else ('vickyplus-data.json', 'defense-data.json')
d = json.load(open(pp)); NEW = ['IF Runs', 'OF Runs', 'Catch Runs', 'Def Runs', 'RA9', 'RA9def', 'vERA', 'vERA-', 'vWAR', 'vFIP']
keepc = [c for c in d['columns'] if c['name'] not in NEW]; ki = [i for i, c in enumerate(d['columns']) if c['name'] not in NEW]
r = pd.DataFrame([[x[i] for i in ki] for x in d['rows']], columns=[c['name'] for c in keepc])
f = json.load(open(dp)); f = pd.DataFrame(f['rows'], columns=[c['name'] for c in f['columns']])
f['Season'] = f.Season.astype(int)
IF, OF = ['1B', '2B', '3B', 'SS'], ['LF', 'CF', 'RF']
dfr = f[f.Pos.isin(IF + OF + ['C'])].assign(g=lambda x: np.where(x.Pos.isin(IF), 'IF', np.where(x.Pos == 'C', 'C', 'OF'))).groupby(['Season', 'Team', 'g']).FRV.sum().unstack().fillna(0)
n = lambda c: r[c].fillna(0)
ev = n('Events'); r['gb'] = n('GB%') * ev; r['tbf'] = n('Pitches')
r['of'] = ((n('FB%') * (1 - n('IFFB%')) * ev) - n('HR')).clip(lower=0)
r['Season'] = r.Season.astype(int)
t = r.groupby(['Season', 'Team'])[['gb', 'of', 'tbf']].sum()
k = pd.MultiIndex.from_frame(r[['Season', 'Team']])
lgr = lambda c, b: dfr[c].groupby('Season').sum() / t[b].groupby('Season').sum()
def rate(c, b):
    # team FRV per opportunity minus the league rate, so each season's league average is zero
    x = dfr[c].reindex(k).to_numpy() / t[b].reindex(k).to_numpy() - lgr(c, b).reindex(r.Season).to_numpy()
    return pd.Series(x, index=r.index)
r['ifr'], r['ofr'], r['cr'] = r.gb * rate('IF', 'gb'), r.of * rate('OF', 'of'), r.tbf * rate('C', 'tbf')
r['dr'] = r.ifr + r.ofr + r.cr
tip = lambda ip: int(ip + 1e-9) + round((ip - int(ip + 1e-9)) * 10) / 3
ipt = r.IP.map(lambda x: tip(x) if pd.notna(x) else np.nan)
ok = r.dr.notna() & (ipt > 0)
ra9 = 9 * r.R / ipt
NICK = {'ARI': 'Diamondbacks', 'ATL': 'Braves', 'BAL': 'Orioles', 'BOS': 'Red Sox', 'CHC': 'Cubs', 'CHW': 'White Sox', 'CIN': 'Reds', 'CLE': 'Guardians', 'COL': 'Rockies', 'DET': 'Tigers', 'HOU': 'Astros', 'KCR': 'Royals', 'LAA': 'Angels', 'LAD': 'Dodgers', 'MIA': 'Marlins', 'MIL': 'Brewers', 'MIN': 'Twins', 'NYM': 'Mets', 'NYY': 'Yankees', 'OAK': 'Athletics', 'ATH': 'Athletics', 'PHI': 'Phillies', 'PIT': 'Pirates', 'SDP': 'Padres', 'SEA': 'Mariners', 'SFG': 'Giants', 'STL': 'Cardinals', 'TBR': 'Rays', 'TEX': 'Rangers', 'TOR': 'Blue Jays', 'WSN': 'Nationals'}
pf = pd.read_csv(os.path.join(os.path.dirname(os.path.abspath(pp)), 'park-factors.csv'), encoding='utf-8-sig').set_index(['Season', 'Team'])['Basic']
def park(x):
    for nm in (['Guardians', 'Indians'] if NICK.get(x.Team) == 'Guardians' else [NICK.get(x.Team)]):
        if (x.Season, nm) in pf.index: return pf[(x.Season, nm)] / 100
    return np.nan
fac = r.apply(park, axis=1)
lgra9 = (r.groupby('Season').R.sum() * 9 / ipt.groupby(r.Season).sum()).reindex(r.Season).to_numpy()
adj = (ra9 + 9 * r.dr / ipt) * (2 - fac)
AL = {'BAL', 'BOS', 'NYY', 'TBR', 'TOR', 'CHW', 'CLE', 'DET', 'KCR', 'MIN', 'HOU', 'LAA', 'OAK', 'ATH', 'SEA', 'TEX'}
w = ipt.where(adj.notna()); lgn = r.Team.isin(AL)
base = (adj * w).groupby([r.Season, lgn]).transform('sum') / w.groupby([r.Season, lgn]).transform('sum')
gm, gs = n('G'), n('GS'); sp = (gs / gm.replace(0, np.nan)).clip(upper=1).fillna(0)
ipg = ipt / gm.replace(0, np.nan)
drpw = (((18 - ipg) * base + ipg * adj) / 18 + 2) * 1.5
li = r.gmLI.fillna(1)
vwar = ((base - adj) / drpw + 0.03 * (1 - sp) + 0.12 * sp) * ipt / 9 * (1 + (1 - sp) * ((1 + li) / 2 - 1))
ok2 = vwar.notna()
off = ((r.fWAR.where(ok2).groupby(r.Season).sum() - vwar.groupby(r.Season).sum()) / (ipt / 9).where(ok2).groupby(r.Season).sum()).reindex(r.Season).to_numpy()
vwar = vwar + off * ipt / 9
lgera = (r.ER.groupby(r.Season).sum() * 9 / ipt.groupby(r.Season).sum()).reindex(r.Season).to_numpy()
vfip = r.FIP + lgra9 - lgera   # FIP with the constant set to league RA9 instead of league ERA
cols = {'IF Runs': (r.ifr, 'd1', 'sum'), 'OF Runs': (r.ofr, 'd1', 'sum'), 'Catch Runs': (r.cr, 'd1', 'sum'), 'Def Runs': (r.dr, 'd1', 'sum'), 'RA9': (ra9, 'd2', 'wavg'), 'RA9def': (9 * r.dr / ipt, 'd2', 'wavg'), 'vERA': (adj, 'd2', 'wavg'), 'vERA-': (100 * adj / lgra9, 'int', 'wavg'), 'vWAR': (vwar, 'd1', 'sum'), 'vFIP': (vfip, 'd2', 'wavg')}
for nm, (v, fmt, agg) in cols.items():
    v = v.where(ipt > 0)
    d['columns'].append({'name': nm, 'kind': 'stat', 'type': 'num', 'fmt': fmt, 'agg': agg})
    for row, x in zip(d['rows'], v): row.append(None if pd.isna(x) else round(float(x), 5))
json.dump(d, open(pp, 'w'), separators=(',', ':'))
print(ok.sum(), 'rows with a defense adjustment;', int(r.R.isna().sum()), 'rows without R')
