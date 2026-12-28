import { Pill, Syringe } from "lucide-react";
import { oralForm } from "./journey";
import { inject, type Drug } from "./science";

function shapeFor(drug: Drug, dose?: number) {
  if (inject(drug)) return "Injection";
  const form = oralForm(drug);
  if (form === "particles") return "Particles";
  if (form === "capsule") return "Capsule";
  // The caplet portrait carries a 500 imprint.
  return drug.name === "Acetaminophen" &&
    (dose === 500 || (dose == null && !drug.selection))
    ? "Caplet"
    : "Tablet";
}

// Reuse the scene's portraits without allocating a renderer per medication.
export function Specimen({
  drug,
  images,
  dose,
  className,
}: {
  drug: Drug;
  images: Record<string, string>;
  dose?: number;
  className?: string;
}) {
  const shape = shapeFor(drug, dose);
  const Icon = shape === "Injection" ? Syringe : Pill;
  return images[shape] ? (
    <img className={className} src={images[shape]} alt="" />
  ) : (
    <Icon size={22} aria-hidden="true" />
  );
}
