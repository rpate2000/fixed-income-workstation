"""Full scan of every raw partition; independently reconcile to dashboard facts."""
import csv,gzip,hashlib,json,math
from collections import Counter
from pathlib import Path
from statistics import median
from build_atlas import ROOT,FIELD
meta=json.loads((ROOT/'atlas-manifest.json').read_text())
d=json.loads((ROOT/'atlas-data.js').read_text().strip()[len('window.ATLAS='):-1])
with (ROOT/'dim_instrument.csv').open() as f:
    dim={r['instrument_id']:(meta['sectors'].index(r['sector']),meta['tenors'].index(int(r['tenor_years']))) for r in csv.DictReader(f)}
assert len(dim)==1000
counts=Counter(); index=0; seen=set()
def summarize(values,status):
    values.sort(); count=len(values)
    return [count,status['STALE'],status['MISSING'],round(sum(values)/count,2),median(values),values[math.ceil(.9*count)-1]]
for part in meta['partitions']:
    p=ROOT/part['name']
    assert hashlib.sha256(p.read_bytes()).hexdigest()==part['sha256']
    n=0
    with gzip.open(p,'rt',newline='') as f:
        rows=csv.reader(f);assert next(rows)==FIELD
        for expected in meta['dates'][index:index+300]:
            values=[[] for _ in range(31)];qc=[Counter() for _ in range(31)];seen.clear()
            for _ in range(1000):
                day,key,flag,base,spread,y,px=next(rows);n+=1
                assert day==expected and key not in seen and key in dim
                seen.add(key);counts[flag]+=1
                i,j=dim[key]; slots=[1+i*5+j,26+i]+([0] if i else [])
                if flag=='MISSING': assert not any((base,spread,y,px))
                else: assert int(base)+int(spread)==int(y) and float(px)>0
                for slot in slots:
                    qc[slot][flag]+=1
                    if flag=='FRESH': values[slot].append(int(spread))
            assert [summarize(v,c) for v,c in zip(values,qc)]==d['facts'][index]
            index+=1
        assert next(rows,None) is None
    assert n==part['rows']==300000
assert index==1500 and sum(counts.values())==1500000 and counts==meta['quality']
with (ROOT/'daily_cohort.csv').open() as f:
    rows=csv.reader(f);next(rows);assert sum(1 for _ in rows)==37500
print(f'Validated {sum(counts.values()):,} raw records, {index:,} days and {index*31:,} dashboard aggregates.')
