"""Fictional index reconstitution from point-in-time market-mark history."""
from collections import defaultdict,deque,Counter
from pathlib import Path
from itertools import groupby
import csv,gzip,hashlib,io,json
ROOT=Path(__file__).parent
WINDOW=20;MIN_FRESH=19;SLOTS=8;CAP=.09
# Codes: selected, government excluded, last mark unusable, low coverage, quota cutoff.
SECTORS=('Financials','Utilities','Industrials','Consumer')
def universe():
    with (ROOT/'dim_instrument.csv').open() as f:
        return [dict(id=r['instrument_id'],sector=r['sector'],tenor=int(r['tenor_years']),
                     issuer=r['issuer_group'],size=250+int(hashlib.sha256(r['instrument_id'].encode()).hexdigest()[:8],16)%1751)
                for r in csv.DictReader(f)]
def allocate(chosen,cap=CAP):
    groups=defaultdict(int)
    for b in chosen:groups[b['issuer']]+=b['size']
    if not chosen:return {}
    if len(groups)*cap<1-1e-12:raise ValueError('Issuer cap infeasible. Do not publish.')
    active=dict(groups);remain=1.;group_weights={}
    while active:
        denom=sum(active.values())
        hitters=[i for i,v in active.items() if v*remain/denom>cap+1e-12]
        if not hitters:
            group_weights.update({i:v*remain/denom for i,v in active.items()});break
        for i in hitters:group_weights[i]=cap;remain-=cap;del active[i]
    return {b['id']:group_weights[b['issuer']]*b['size']/groups[b['issuer']] for b in chosen}
def review(book,coverage,last,prior):
    codes={}; ranks={}; sel=[]; elig=defaultdict(list)
    for b in book:
        k=b['id']
        if b['sector']=='Government': codes[k]=1
        elif last[k]!='FRESH':codes[k]=2
        elif coverage[k]<MIN_FRESH:codes[k]=3
        else:elig[b['sector']].append(b)
    for s in SECTORS:
        ordered=sorted(elig[s],key=lambda b:(-b['size'],b['id']))
        # If fewer than eight qualify, do not fill with failed candidates.
        for j,b in enumerate(ordered,1):
            k=b['id'];ranks[k]=j
            if j<=SLOTS:sel.append(b);codes[k]=0
            else:codes[k]=4
    weights=allocate(sel)
    moves={k:(1 if k in weights and k not in prior else 2 if k in prior and k not in weights else 0)
           for k in (set(prior)|set(weights))}
    change=None if not prior else .5*sum(abs(weights.get(k,0)-prior.get(k,0)) for k in moves)
    return codes,ranks,weights,moves,change
def marks():
    for p in sorted(ROOT.glob('marks-*.csv.gz')):
        with gzip.open(p,'rt',newline='') as f:
            yield from csv.DictReader(f)
def dated_reviews():
    book=universe();ids={b['id'] for b in book};m=deque();cov=Counter();prior={};out=[];count=0;last=None;last_day=None
    for day,g in groupby(marks(),key=lambda r:r['session']):
        today={}
        for r in g:
            assert r['instrument_id'] not in today
            today[r['instrument_id']]=r['quality'];count+=1
        assert today.keys()==ids
        # The effective day's marks are excluded from the review input.
        if last_day and day[:7]!=last_day[:7] and len(m)==WINDOW:
            assert last_day<day and m[-1][0]==last_day
            codes,ranks,w,moves,t=review(book,cov,last,prior)
            groups=defaultdict(float)
            for b in book:groups[b['issuer']]+=w.get(b['id'],0)
            assert abs(sum(w.values())-1)<1e-10 and max(groups.values())<=CAP+1e-10
            assert all(cov[k]>=MIN_FRESH and last[k]=='FRESH' for k in w)
            assert len(w)==SLOTS*len(SECTORS)
            rows=[[codes[b['id']],cov[b['id']],ranks.get(b['id'],0),round(w.get(b['id'],0),10),moves.get(b['id'],0),last[b['id']]]
                  for b in book]
            out.append(dict(effective=day,cutoff=last_day,window=m[0][0],turnover=t,adds=sum(x==1 for x in moves.values()),
                            removed=sum(x==2 for x in moves.values()),retained=sum(x==0 for x in moves.values()),rows=rows))
            prior=w
        fresh={k for k,v in today.items() if v=='FRESH'}
        m.append((day,fresh));cov.update(fresh)
        if len(m)>WINDOW:cov.subtract(m.popleft()[1])
        last=today;last_day=day
    assert count==1500000
    return book,out,count
def build():
    book,reviews,count=dated_reviews();d=dict(universe=book,reviews=reviews,source=count,cap=CAP,slots=SLOTS,minimum=MIN_FRESH,window=WINDOW)
    (ROOT/'index-data.js').write_text('window.BENCHMARK='+json.dumps(d,separators=(',',':'))+';\n')
    with (ROOT/'index-decisions.csv.gz').open('wb') as file,gzip.GzipFile(filename='',mode='wb',fileobj=file,mtime=0,compresslevel=5) as gz,io.TextIOWrapper(gz,encoding='utf8',newline='') as fp:
        w=csv.writer(fp,lineterminator='\n');w.writerow(['effective','cutoff','window_start','instrument_id','sector','issuer_group','notional_crore','decision_code','fresh_sessions','sector_rank','target_weight','membership_change','cutoff_quality'])
        for q in reviews:
            w.writerows([q['effective'],q['cutoff'],q['window'],b['id'],b['sector'],b['issuer'],b['size'],*row] for b,row in zip(book,q['rows']))
    print('MARKS',count,'REVIEWS',len(reviews),'DECISIONS',len(book)*len(reviews))
    print('LATEST',{k:v for k,v in reviews[-1].items() if k!='rows'})
    m=max(reviews[1:],key=lambda q:q['turnover']);print('MAX TURNOVER',{k:v for k,v in m.items() if k!='rows'})
if __name__=='__main__':build()
