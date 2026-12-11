import json
def top(f,keys,sort,n=10):
    d=json.load(open(f));c=[x['name'] for x in d['columns']];ix={k:c.index(k) for k in keys}
    s=max(r[ix['Season']] for r in d['rows']);rs=[r for r in d['rows'] if r[ix['Season']]==s and r[ix[sort]] is not None]
    rs.sort(key=lambda r:-r[ix[sort]])
    return int(s),[[r[ix[k]] if k in('Name','Team') else round(r[ix[k]],2 if k=='vERA' else 1) for k in keys[1:]] for r in rs[:n]]
hs,h=top('hitters-data.json',['Season','Name','Team','WAR','wRC+'],'WAR')
ps,p=top('vickyplus-data.json',['Season','Name','Team','vWAR','vERA'],'vWAR')
json.dump({'hitters':{'season':hs,'cols':['Name','Team','WAR','wRC+'],'rows':h},'pitchers':{'season':ps,'cols':['Name','Team','vWAR','vERA'],'rows':p}},open('leaders.json','w'),separators=(',',':'))
