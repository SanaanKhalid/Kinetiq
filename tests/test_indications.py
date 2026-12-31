import unittest
from scripts.extend_labels import contraindications
from scripts.build_indications import (
    find_scopes, RULES, appropriate_product, identity, labeled_products, TERMS
)


class Indications(unittest.TestCase):
    def test_shared_skin_labels_distinguish_strengths(self):
        def applies(code, key):
            return appropriate_product(code, next(i for i, rule in enumerate(RULES) if key in rule[0]))
        for code in ("2687712", "2725123"):
            self.assertTrue(applies(code, "atopic"))
            self.assertFalse(applies(code, "psoriasis"))
        self.assertFalse(applies("2608539", "atopic"))
        self.assertTrue(applies("2608539", "psoriasis"))
        for code in ("212437", "314268"):
            self.assertFalse(applies(code, "acne"))
            self.assertTrue(applies(code, "psoriasis"))
        self.assertTrue(applies("212438", "acne"))

    def conditions(self, text):
        return {key for i in find_scopes(text) for key in RULES[i][0]}

    def test_indications_do_not_override_negative_qualifiers(self):
        self.assertFalse(self.conditions("This product is not indicated for type 1 diabetes."))
        self.assertFalse(self.conditions("Use in asthma has not been studied."))
        self.assertFalse(self.conditions("Not for use in bipolar disorder."))
        self.assertNotIn("pressure", self.conditions("Treatment of pulmonary arterial hypertension."))
        self.assertEqual(self.conditions("For the treatment of Crohn's disease."), {"crohn", "colitis"})
        self.assertEqual(self.conditions("For use in type 2 diabetes. Not indicated for type 1 diabetes."),
                         {"diabetes", "type2"})
        self.assertEqual(self.conditions("Partial onset seizures with and without secondary generalization."),
                         {"seizures"})
        self.assertEqual(self.conditions("Hypothyroidism (1) Limitations of Use Not indicated for hyperthyroidism."),
                         {"thyroid", "hypothyroid"})

    def test_injection_kits_exclude_the_prep_pad(self):
        codes = labeled_products(("5ef1c7cf-466f-495e-8d13-82e2ddfa7a4f", "9"))
        self.assertEqual({identity(c) for c in codes}, {("Injectable", "adalimumab")})

    def test_prior_treatment_failure_is_not_a_negated_use(self):
        qualifier = " in adults who do not require frequent (e.g., weekly) opioid dosage escalation."
        self.assertIn("constipation", self.conditions("Treatment of opioid-induced constipation" + qualifier))
        self.assertNotIn("constipation", self.conditions("Not indicated for opioid-induced constipation" + qualifier))
        self.assertIn("atopic", self.conditions(
            "Treatment of atopic dermatitis when disease is not adequately controlled with topical therapies."))
        self.assertNotIn("atopic", self.conditions("Not indicated for atopic dermatitis."))
        self.assertNotIn("hiv", self.conditions("Prevention of HIV-1 infection."))

    def test_restrictions_need_both_an_ingredient_and_the_specific_qualifier(self):
        self.assertFalse(list(contraindications("asthma", {"oxycodone"})))
        self.assertFalse(list(contraindications("severe renal impairment", {"acetaminophen"})))
        self.assertFalse(list(contraindications("renal impairment", {"metformin"})))
        self.assertEqual(list(contraindications("severe renal impairment", {"metformin"})), ["kidney"])

    def test_weight_product_does_not_inherit_diabetes_use(self):
        codes = [k for k, item in TERMS.items() if item[0] == "SAXENDA (Injectable)"]
        self.assertTrue(codes)
        for code in codes:
            for i, (keys, _, _) in enumerate(RULES):
                if "type2" in keys:
                    self.assertFalse(appropriate_product(code, i))
