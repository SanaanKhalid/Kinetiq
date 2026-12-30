import unittest

from scripts.build_conditions import half_lives, by_product


class HalfLifeReferences(unittest.TestCase):
    def setUp(self):
        self.code = next(k for k, v in by_product.items() if v == (["161"], "Oral Pill"))
        self.text = "The mean terminal half-life of acetaminophen is approximately 2 to 3 hours."

    def extract(self, text, route=("ORAL",), codes=None):
        row = {
            "openfda": {"route": route, "rxcui": codes if codes is not None else [self.code]},
            "pharmacokinetics": [text],
        }
        return list(half_lives(row, [self.code]))

    def test_complete_parent_statement(self):
        self.assertEqual(self.extract(self.text), [(self.code, "approximately 2 to 3 hours")])

    def test_rejects_other_routes_products_substances_and_qualified_values(self):
        self.assertFalse(self.extract(self.text, codes=[]))
        self.assertFalse(self.extract(self.text, route=["ORAL", "INTRAVENOUS"]))
        self.assertFalse(self.extract(self.text, route=["INTRAMUSCULAR"]))
        for text in [
            "The half-life of the active metabolite is 4 hours.",
            "The half-life of ibuprofen is 5 hours.",
            "In rats, the half-life of acetaminophen is 1 hour.",
            "The half-life of acetaminophen is 5 hours in severe liver disease.",
            "Plasma half-life is approximately 2 hours.",
        ]:
            self.assertFalse(self.extract(text), text)
