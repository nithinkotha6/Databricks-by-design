import type { Metadata } from "next";
import { canonical } from "@/lib/site";
import { FieldGuideIndex } from "@/components/guide/FieldGuide";

export const metadata: Metadata = {
  title: "Field Guide",
  description: "The visual dictionary: every object on the Lakehouse Factory campus and its Azure Databricks name.",
  ...canonical("/guide"),
};

export default function GuidePage() {
  return <FieldGuideIndex />;
}
