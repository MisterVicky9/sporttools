"""Adds xRC+ to hitters-data.json: wRC+ with xwOBA in place of wOBA.
wRC+ is linear in wOBA (wRAA/PA = (wOBA - lgwOBA)/scale), so xRC+ = wRC+ + 100*(xwOBA - wOBA)/(scale*lgR/PA), which keeps the park factor.
Usage: python tools/add_xrc.py [hitters-data.json] [guts.csv]"""
import csv, json, sys
p = sys.argv[1] if len(sys.argv) > 1 else 'hitters-data.json'
g = {int(r['Season']): float(r['wOBAScale']) * float(r['R/PA']) for r in csv.DictReader(open(sys.argv[2] if len(sys.argv) > 2 else 'guts.csv', encoding='utf-8-sig'))}
d = json.load(open(p)); n = [c['name'] for c in d['columns']]
if 'xRC+' in n:
    k = n.index('xRC+'); d['columns'].pop(k)
    for r in d['rows']: r.pop(k)
d['columns'].append({'name': 'xRC+', 'kind': 'stat', 'type': 'num', 'fmt': 'd1', 'agg': 'wavg'})
i = {c: n.index(c) for c in ('Season', 'wOBA', 'xwOBA', 'wRC+')}; ok = 0
for r in d['rows']:
    v = [r[i[c]] for c in ('wOBA', 'xwOBA', 'wRC+')]
    if None in v or int(r[i['Season']]) not in g: r.append(None); continue
    r.append(round(v[2] + 100 * (v[1] - v[0]) / g[int(r[i['Season']])], 3)); ok += 1
print('xRC+ added for', ok, 'of', len(d['rows']), 'rows')
json.dump(d, open(p, 'w'), separators=(',', ':'))
