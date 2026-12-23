/** Field Guide accessors — Visual Bible section 15 rendered in the product (11.5). */
import { FIELD_GUIDE, FIELD_GUIDE_CATEGORIES } from "./generated/dictionary";
import { GLOSSARY } from "./generated/glossary";
import type { FieldGuideCategory, FieldGuideObject } from "@/types/dictionary";

export { FIELD_GUIDE, FIELD_GUIDE_CATEGORIES, GLOSSARY };

const objectById = new Map(FIELD_GUIDE.map((o) => [o.id, o]));

export const getObject = (id: string): FieldGuideObject | undefined => objectById.get(id);

export const objectsInCategory = (category: FieldGuideCategory): FieldGuideObject[] =>
  FIELD_GUIDE.filter((o) => o.category === category.slug);

export const getCategory = (slug: string): FieldGuideCategory | undefined =>
  FIELD_GUIDE_CATEGORIES.find((c) => c.slug === slug);
