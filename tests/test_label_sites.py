import unittest

from scripts.label_sites import context, indication


class LabelSites(unittest.TestCase):
    def site(
        self, text, name="methotrexate", form="Injectable", codes=("100",), ids=("1",)
    ):
        row = {
            "openfda": {"rxcui": codes},
            "indications_and_usage": [text],
            "warnings": ["rheumatoid arthritis"],
            "adverse_reactions": ["rheumatoid arthritis"],
        }
        return context("100", ("", ids, form, []), {"1": name}, indication(row))

    def test_positive_context_requires_the_same_product_form_and_active(self):
        indication_text = "Treatment of rheumatoid arthritis."
        self.assertEqual(self.site(indication_text), "arthritis")
        self.assertIsNone(self.site(indication_text, codes=("101",)))
        self.assertIsNone(self.site(indication_text, ids=("1", "2")))
        self.assertIsNone(self.site(indication_text, name="methotrexate derivative"))
        self.assertIsNone(self.site(indication_text, form="Pack"))
        self.assertIsNone(self.site("Indicated for leukemia."))
        self.assertIsNone(self.site("Not approved for rheumatoid arthritis."))
        self.assertIsNone(self.site("Patients with a history of rheumatoid arthritis."))

    def test_distinct_uses_do_not_share_a_default(self):
        self.assertEqual(
            self.site("Treatment of erectile dysfunction.", "alprostadil"), "erectile"
        )
        self.assertIsNone(self.site("Maintain ductal patency.", "alprostadil"))
        self.assertEqual(
            self.site("Treatment of chronic hepatitis B.", "lamivudine", "Oral Pill"),
            "hepatitis",
        )
        self.assertEqual(
            self.site("Treatment of HIV-1 infection.", "lamivudine", "Oral Pill"), "hiv"
        )
        self.assertIsNone(
            self.site(
                "HIV-1 infection and chronic hepatitis B.", "lamivudine", "Oral Pill"
            )
        )
