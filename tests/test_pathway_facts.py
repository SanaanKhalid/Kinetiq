import unittest

from scripts.pathway_facts import evidence, pathway


class LabelPaths(unittest.TestCase):
    def tags(
        self, text, codes=("1",), routes=("ORAL",), form="Oral Pill", ingredients=("1",)
    ):
        row = {"openfda": {"route": routes, "rxcui": codes}, "pharmacokinetics": [text]}
        return pathway("1", ("", ingredients, form, []), evidence(row))

    def test_only_positive_pharmacology_matches(self):
        self.assertEqual(
            self.tags(
                "The drug is metabolized in the liver. Metabolites are excreted in the urine."
            ),
            ["liver", "urine"],
        )
        for text in [
            "The drug is not metabolized in the liver.",
            "In rats the drug is excreted in urine.",
            "It bypasses hepatic metabolism.",
            "It is poorly absorbed from the gut.",
            "No protein is bound to albumin.",
        ]:
            self.assertEqual(self.tags(text), [])

    def test_require_one_matching_route_and_identity(self):
        text = "The drug is bound to albumin."
        self.assertEqual(self.tags(text), ["binding"])
        self.assertEqual(self.tags(text, codes=("2",)), [])
        self.assertEqual(self.tags(text, ingredients=("1", "2")), [])
        self.assertEqual(
            self.tags(text, routes=("INTRAVENOUS", "SUBCUTANEOUS"), form="Injectable"),
            [],
        )
        self.assertEqual(
            self.tags(text, routes=("INTRAVENOUS",), form="Injectable"),
            ["iv", "binding"],
        )
        self.assertEqual(
            self.tags(text, routes=("INTRAVITREAL",), form="Injectable"), ["vitreous"]
        )
