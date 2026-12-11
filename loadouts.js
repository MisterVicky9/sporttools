/* Column loadouts. Edit the lists to change what each button shows. Names missing from the data are skipped. */
var DEF_COLS=['Team','Pos','G','PA','Inn','Inn C','Inn 1B','Inn 2B','Inn 3B','Inn SS','Inn LF','Inn CF','Inn RF','Def','dWAR','FRV','Range','Arm','Inf DP','1B Rec','Throwing','Blocking','Framing','Scp','PO','A','E','FE','TE','FP','DP','DPS','DPT','DPF','SB Against','CS Against','PB','WP (C)'];
var LOADOUTS={
  pitchers:{
    'Default':['Team','IP','ERA','xERA','FIP','xFIP','K%','BB%','K-BB%','Barrel%','HardHit%','Stuff+','Pitching+','vERA','fWAR','vWAR'],
    'Vicky P+':['Team','IP','ERA','xERA','FIP','xFIP','K-BB%','vERA','fWAR','vWAR'],
    'Vicky P+ Inputs':['Team','IP','K-BB%','Stuff+','Pitching+','Z-Contact%','SwStr%','GB%'],
    'Breakout/Regression':['Team','IP','ERA','xERA','FIP','xFIP','Stuff+','Pitching+'],
    'Results':['Team','G','GS','IP','W','L','SV','ERA','FIP','xFIP','SIERA','ERA-','FIP-','fWAR'],
    'Statcast':['Team','IP','xERA','EV','EV90','maxEV','Barrel%','HardHit%','vFA (pi)','Stuff+','Location+','Pitching+'],
    'Defense Adj':['Team','IP','GB%','FB%','IFFB%','IF Runs','OF Runs','Catch Runs','RA9','RA9def','vFIP','vERA','vERA-','fWAR','vWAR'],
    'Park/Era Adj':['Team','IP','ERA-','FIP-','xFIP-','K%+','BB%+','Stuff+','Location+','Pitching+','Vicky P+'],
    'Advanced':['Team','IP','K-BB%','CSW%','SwStr%','Z-Contact%','O-Swing%','GB%','Stuff+','Location+','Pitching+','xERA','SIERA','FIP-']
  },
  hitters:{
    'Default':['Team','Pos','PA','wOBA','xwOBA','wRC+','xRC+','BB%','K%','EV90','Barrel%','HardHit%','Vicky H+','V wOBA','WAR'],
    'Vicky H+':['Team','Pos','PA','Vicky H+','V wOBA','V wOBA Gap','wOBA','xwOBA','wRC+','WAR'],
    'Vicky H+ Inputs':['Team','Pos','PA','Vicky H+','EV90','O-Swing%','HH FB%','BatSpd','Z-Swing%','FB EV','IdealAtkAng%'],
    'Flyballs':['Team','Pos','PA','FB BBE','FB% (sc)','FB EV','FB LA','FB Dist','FB HR','FB HR%','FB wOBA','HH FB%','HH FB EV','HH FB HR%','Pull FB%','Pull FB HR%','HH Pull FB%','HH Pull FB HR'],
    'Breakout/Regression':['Team','Pos','PA','wOBA','V wOBA','V wOBA Gap','Vicky H+','xwOBA','wRC+','xRC+','EV90'],
    'Results':['Team','Pos','G','PA','HR','R','RBI','SB','AVG','OBP','SLG','wOBA','wRC+','Off','BsR','Def','WAR'],
    'Statcast':['Team','Pos','PA','xwOBA','xRC+','xBA','xSLG','EV','EV90','EV90+','maxEV','LA','Barrel%','HardHit%','BatSpd','BlastCon%','SqUpCon%','AtkAng','H-Swing%','S-Swing%','C-Swing%'],
    'Defense':['Team','Pos','G','PA','Inn','Def','dWAR','FRV','Range','Arm','Throwing','Blocking','Framing','E','FP'],
    'Park/Era Adj':['Team','Pos','PA','wRC+','Vicky H+','EV90+','K%+','BB%+','HR+','xwOBA+'],
    'Advanced':['Team','Pos','PA','Vicky H+','V wOBA','xwOBA','BB%','K%','Z-Contact% (mlb)','O-Swing% (mlb)','EV90','maxEV','Barrel%','HardHit%','GB%']
  }
};
var DEF_VIEW=function(pos, view){
  var base=['Team','Pos','G','PA','Inn'], inf=['2B','SS','3B'].indexOf(pos)>=0, of=['LF','CF','RF'].indexOf(pos)>=0;
  if(view==='Breakdown') return base.concat(['Inn C','Inn 1B','Inn 2B','Inn 3B','Inn SS','Inn LF','Inn CF','Inn RF','Range','Arm','Inf DP','1B Rec','Framing','Blocking','Throwing','FRV','Def','dWAR',
    'PO','A','E','FP','DP','DPS','DPT','DPF','Scp','SB Against','CS Against','PB','WP (C)']);
  if(pos==='C') return base.concat(['Def','dWAR','FRV','Framing','Blocking','Throwing','CS Against','PB']);
  if(pos==='1B') return base.concat(['Def','dWAR','FRV','1B Rec','Scp','E','FP']);
  return base.concat(['Def','dWAR','FRV','Range'], inf ? ['Inf DP','A','E','FP'] : of ? ['Arm','A','E','FP'] : ['E','FP']);
};
var DEF_OPT=['Inn C','Inn 1B','Inn 2B','Inn 3B','Inn SS','Inn LF','Inn CF','Inn RF','Range','Arm','Inf DP','1B Rec','Framing','Blocking','Throwing','Scp','SB Against','CS Against','PB','WP (C)','DPS','DPT','DPF'];
