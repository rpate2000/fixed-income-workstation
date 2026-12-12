"""Build a 1.5M-row synthetic constant-tenor credit dataset; never reads live feeds."""
import csv,gzip,hashlib,io,json,math,random
from collections import Counter
from datetime import date,timedelta
from pathlib import Path
ROOT=Path(__file__).parent
SECTORS=('Government','Financials','Utilities','Industrials','Consumer')
TENORS=(1,3,5,7,10)
DAYS=1500
FIELD='session,instrument_id,quality,benchmark_bp,spread_bp,yield_bp,modeled_price'.split(',')
def sessions(n=DAYS):
    d=date(2019,1,2); got=[]
    while len(got)<n:
        if d.weekday()<5:got.append(d.isoformat())
        d+=timedelta(days=1)
    return got
def inventory():
    r=random.Random(5172); out=[]
    for i,sector in enumerate(SECTORS):
        for j,t in enumerate(TENORS):
            for k in range(40):
                out.append((f'MT{i}{j}{k:02d}',i,j,t, round(6.0+.17*j+.20*i+r.random()*1.2,3),
                            0 if i==0 else 40+26*i+8*j+r.randrange(0,71),k%10))
    return out
def quality(i,k):
    h=((i+41)*1000003+(k+17)*18563) ^ ((i+29)*(k+91)*99277)
    h=(h^(h>>16))*0x7feb352d;h=(h^(h>>15))*0x846ca68b; s=(h^(h>>16))%10000
    return 'MISSING' if s<53 else 'STALE' if s<147 else 'FRESH'
def pack(rows):
    fresh=sorted(s for q,s in rows if q=='FRESH'); n=len(fresh)
    return [n,sum(q=='STALE' for q,_ in rows),sum(q=='MISSING' for q,_ in rows),
            round(sum(fresh)/n,2) if n else None,
            (fresh[(n-1)//2]+fresh[n//2])/2 if n else None,
            fresh[math.ceil(.9*n)-1] if n else None]
def params(i):
    wave=math.sin(i/185); broad=44*wave+22*math.cos(i/37)+i*.035
    pulse=lambda c,w,a:a*math.exp(-((i-c)/w)**2)
    credit=pulse(320,37,175)+pulse(835,80,82)+pulse(1230,50,65)
    base=max(175,int(622+broad-pulse(320,80,74)+pulse(850,140,99)))
    return base,credit
def build():
    book=inventory(); dates=sessions(); facts=[]; counts=Counter(); files=[]
    with (ROOT/'dim_instrument.csv').open('w',newline='') as f:
        w=csv.writer(f,lineterminator='\n'); w.writerow(['instrument_id','sector','tenor_years','coupon_pct','issuer_group'])
        w.writerows([k,SECTORS[s],t,c,f'{SECTORS[s]} {i+1:02d}'] for k,s,_,t,c,_,i in book)
    for p in range(5):
        name=f'marks-{p+1:02d}.csv.gz'; rawpath=ROOT/name
        with rawpath.open('wb') as raw,gzip.GzipFile(filename='',mode='wb',fileobj=raw,mtime=0,compresslevel=5) as gz,io.TextIOWrapper(gz,encoding='utf-8',newline='') as fp:
            wr=csv.writer(fp,lineterminator='\n');wr.writerow(FIELD)
            for i,day in enumerate(dates[p*300:(p+1)*300],p*300):
                x,stress=params(i); groups=[[] for _ in range(25)]; live=[]
                for k,(ticker,s,j,t,c,spread,h) in enumerate(book):
                    q=quality(i,k)
                    used=i-1 if q=='STALE' and i>0 else i
                    base,shock=(x,stress) if used==i else params(used)
                    ref=base+11*j+int(16*math.sin(used/74+j*.38))
                    sp=0 if s==0 else max(1,int(spread+shock*[0,1.05,.68,1.15,.82][s]+16*math.sin(used/23+h*.4)+7*math.cos(used/8+s)))
                    y=ref+sp; r=y/20000
                    price=round((c/2)*(1-(1+r)**(-2*t))/r+100*(1+r)**(-2*t),3)
                    wr.writerow([day,ticker,q,*(('',)*4 if q=='MISSING' else (ref,sp,y,price))])
                    counts[q]+=1; groups[s*5+j].append((q,sp))
                    if s:live.append((q,sp))
                facts.append([pack(live),*[pack(g) for g in groups],*[pack(sum([groups[s*5+j] for j in range(5)],[])) for s in range(5)]])
        files.append(dict(name=name,start=dates[p*300],end=dates[(p+1)*300-1],rows=300*len(book),
                          sha256=hashlib.sha256(rawpath.read_bytes()).hexdigest()))
    with (ROOT/'daily_cohort.csv').open('w',newline='') as f:
        w=csv.writer(f,lineterminator='\n')
        w.writerow(['session','sector','tenor_years','fresh','stale','missing','avg_spread_bp','median_spread_bp','p90_spread_bp'])
        for day,fs in zip(dates,facts):
            for i,sector in enumerate(SECTORS):
                for j,t in enumerate(TENORS):
                    w.writerow([day,sector,t,*fs[1+i*5+j]])
    meta=dict(dates=dates,sectors=SECTORS,tenors=TENORS,series=len(book),rows=sum(counts.values()),quality=dict(counts),partitions=files)
    (ROOT/'atlas-manifest.json').write_text(json.dumps(meta|{'dates_count':len(dates)},indent=2)+'\n')
    (ROOT/'atlas-data.js').write_text('window.ATLAS='+json.dumps(meta|{'facts':facts},separators=(',',':'))+';\n')
    print('ROWS',sum(counts.values()),dict(counts),dates[0],dates[-1])
if __name__=='__main__':build()
