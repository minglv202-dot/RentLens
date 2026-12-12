import unittest
from check_rentals import apply, extract, discover, university, TODAY

class Pipeline(unittest.TestCase):
    def test_limit(self):
        row={'rent':1000,'checked':'2026-10-01'}
        self.assertTrue(apply(row,{'rent':3000},TODAY))
        self.assertEqual(row['rent'],1000)
        self.assertIsNone(apply(row,{'rent':1050},TODAY))
        self.assertEqual(row['checked'],'2026-10-01')
        self.assertEqual(row['rent'],1050)
    def test_linked(self):
        row={'rent':750,'listed':870}
        self.assertTrue(apply(row,{'rent':760},TODAY))
        self.assertEqual(row['rent'],750)
    def test_ku(self):
        s='Parijsstraat 72A Rent: €1,340 per month Deposit: one month advance payment of €155 Ladeuzeplein 30'
        self.assertEqual(university(s)['parijs'],dict(rent=1340,deposit=1340,includedAdvance=155))
        self.assertFalse(university(''))
    def test_source(self):
        row={'id':'imm-22053680','url':'test'}
        self.assertFalse(extract(row,'Apartment for rent €1,195/month'))
        self.assertEqual(extract(row,'Apartment for rent €1,195/month 22053680'),{'rent':1195})
    def test_duplicates(self):
        link='/en/classified/apartment/for-rent/leuven/3000/22053680'
        self.assertEqual(len(list(discover([link,link+'?src=abc'],set()))),1)
