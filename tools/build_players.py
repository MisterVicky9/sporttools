import json
def load(f,idc):
    d=json.load(open(f)); n=[c['name'] for c in d['columns']]; i={k:n.index(k) for k in ('Season','Name','Team',idc)}
    out={}
    for r in d['rows']:
        k=int(r[i[idc]]); s=r[i['Season']]; e=out.setdefault(k,{'n':r[i['Name']],'id':k,'y':[int(s),int(s)],'t':r[i['Team']]})
        if int(s)>=e['y'][1]: e['y'][1]=int(s); e['t']=r[i['Team']]; e['n']=r[i['Name']]
        e['y'][0]=min(e['y'][0],int(s))
    return list(out.values())
P=[dict(x,k='h') for x in load('hitters-data.json','PlayerId')]+[dict(x,k='p') for x in load('vickyplus-data.json','MLBAMID')]
json.dump(P,open('players.json','w'),separators=(',',':'),ensure_ascii=False); print(len(P))
