import unittest, math
from engine import inputs, analyze, zero, pv, PRESETS
class TestEngine(unittest.TestCase):
    def setUp(self): self.c,self.b=inputs()
    def test_curve_interpolates(self): self.assertAlmostEqual(zero(self.c,4),(.0663+.0689)/2)
    def test_flat_is_zero(self):
        for b in self.b:self.assertEqual(analyze(b,self.c,*PRESETS['Flat'])['total'],0)
    def test_rates_up_reduces_pv(self):
        for b in self.b:self.assertLess(analyze(b,self.c,*PRESETS['Rate shock'])['total'],0)
    def test_credit_government_immunity(self):
        for b in self.b:
            if b['sector']=='Government':self.assertEqual(analyze(b,self.c,*PRESETS['Credit selloff'])['total'],0)
    def test_spread_widening_costs_corporates(self):
        for b in self.b:
            if b['sector']!='Government':self.assertLess(analyze(b,self.c,*PRESETS['Credit selloff'])['total'],0)
    def test_attribution_reconciles(self):
        for s in PRESETS.values():
            for b in self.b:
                x=analyze(b,self.c,*s);self.assertAlmostEqual(x['total'],x['rate']+x['credit']+x['residual'],12)
    def test_curve_buckets_approximate_parallel_dv01(self):
        for b in self.b:
            x=analyze(b,self.c,*PRESETS['Flat']);self.assertAlmostEqual(x['dv01'],sum(x['krd']),6)
    def test_analytic_zero_coupon(self):
        b=dict(face=100,coupon=0,sector='Government',spread=0,years=3)
        self.assertAlmostEqual(pv(b,self.c,[0]*8,0),100*math.exp(-.0663*3))
    def test_dataset(self):self.assertEqual(len({b['id'] for b in self.b}),12)
