import unittest
from build_index import allocate,review,SECTORS,MIN_FRESH,CAP
class TestIndex(unittest.TestCase):
    def test_concentration_cap(self):
        book=[{'id':str(i),'issuer':str(i),'size':1000 if i==0 else 10} for i in range(20)]
        out=allocate(book);self.assertAlmostEqual(sum(out.values()),1);self.assertAlmostEqual(out['0'],CAP)
    def test_infeasible_cap_fails_not_publishes(self):
        with self.assertRaises(ValueError):allocate([dict(id='A',issuer='A',size=100)])
    def test_size_tie_and_disjoint_exclusions(self):
        book=[dict(id=f'{i}{j:02d}',sector=s,size=100,issuer=f'{i}{j:02d}') for i,s in enumerate(SECTORS) for j in range(12)]
        book.append(dict(id='G',sector='Government',size=500,issuer='G'))
        obs={b['id']:'FRESH' for b in book};cov={b['id']:20 for b in book}
        obs['000']='STALE';cov['001']=MIN_FRESH-1
        c,r,w,m,t=review(book,cov,obs,{})
        self.assertEqual((c['G'],c['000'],c['001'],r['002'],c['011']),(1,2,3,1,4))
        self.assertEqual(len(w),32);self.assertIsNone(t)
        c,r,z,m,t=review(book,cov,obs,w);self.assertEqual(t,0);self.assertEqual(z,w)
        obs['002']='MISSING'
        c,r,z,m,t=review(book,cov,obs,w)
        self.assertEqual((m['002'],m['010']),(2,1));self.assertGreater(t,0)
    def test_proportional_within_capped_group(self):
        b=[dict(id=str(i),issuer='capped' if i<2 else str(i),size=(300 if i==0 else 100) if i<2 else 10) for i in range(24)]
        w=allocate(b);self.assertAlmostEqual(w['0']+w['1'],CAP);self.assertAlmostEqual(w['0']/w['1'],3)
