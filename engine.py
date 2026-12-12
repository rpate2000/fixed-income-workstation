"""Fictional fixed-coupon bond book. Units: INR lakh, rates in bp where indicated."""
import csv,json,math,sqlite3
from pathlib import Path
ROOT=Path(__file__).parent
PRESETS={
    'Rate shock':([75]*8,0),
    'Bear steepener':([10,15,22,32,49,67,88,105],0),
    'Credit selloff':([0]*8,110),
    'Risk-off':([-50,-45,-40,-32,-23,-18,-13,-10],120),
    'Flat':([0]*8,0),
}
def inputs():
    with (ROOT/'curve.csv').open() as f:
        curve=[(float(r['years']),float(r['zero_pct'])/100) for r in csv.DictReader(f)]
    with (ROOT/'portfolio.csv').open() as f:
        book=[dict(id=r['id'],issuer=r['issuer'],sector=r['sector'],years=float(r['years']),
                   coupon=float(r['coupon_pct'])/100,spread=float(r['spread_bp']),face=float(r['face_lakh']))
              for r in csv.DictReader(f)]
    return curve,book
def zero(curve,t):
    if t<=curve[0][0]: return curve[0][1]
    for (a,x),(b,y) in zip(curve,curve[1:]):
        if t<=b: return x+(y-x)*(t-a)/(b-a)
    return curve[-1][1]
def pv(b,curve,rate_bp,spread_bp):
    c=[(t,r+v/10000) for (t,r),v in zip(curve,rate_bp)]
    cs=(b['spread']+(spread_bp if b['sector']!='Government' else 0))/10000
    n=int(b['years']*2)
    return sum((b['face']*b['coupon']/2+(b['face'] if k==n else 0))*math.exp(-(zero(c,k/2)+cs)*k/2) for k in range(1,n+1))
def analyze(b,curve,shock,credit):
    no=[0]*len(curve)
    basis=pv(b,curve,no,0)
    rate=pv(b,curve,shock,0)-basis
    spread=pv(b,curve,no,credit)-basis
    total=pv(b,curve,shock,credit)-basis
    def sens(direction,s=0):
        return (pv(b,curve,[-x for x in direction],-s)-pv(b,curve,direction,s))/2
    return dict(**b,base=basis,total=total,rate=rate,credit=spread,residual=total-rate-spread,
                dv01=sens([1]*len(curve)),cs01=sens(no,1),krd=[sens([int(j==i) for j in range(len(curve))]) for i in range(len(curve))])
def build():
    curve,book=inputs()
    market=dict(curve=curve,book=book,presets=PRESETS)
    (ROOT/'market.js').write_text('window.MARKET='+json.dumps(market,separators=(',',':'))+';\n')
    rows=[]
    for name,(sh,cs) in PRESETS.items():
        for b in book:
            x=analyze(b,curve,sh,cs)
            rows.append([name,b['id'],b['issuer'],b['sector'],*[x[k] for k in ('base','total','rate','credit','residual','dv01','cs01')]])
    fields='scenario id issuer sector pv_lakh pnl_lakh rates_lakh spread_lakh interaction_lakh dv01_lakh cs01_lakh'.split()
    with (ROOT/'scenario_fact.csv').open('w',newline='') as f:
        w=csv.writer(f,lineterminator='\n');w.writerow(fields);w.writerows(rows)
    con=sqlite3.connect(':memory:')
    con.execute('CREATE TABLE fact (scenario TEXT,id TEXT,issuer TEXT,sector TEXT,'+','.join(f+' REAL' for f in fields[4:])+')')
    con.executemany('INSERT INTO fact VALUES(?,?,?,?,?,?,?,?,?,?,?)',rows)
    for row in con.execute((ROOT/'risk_rollup.sql').read_text()): print(row)
if __name__=='__main__':build()
