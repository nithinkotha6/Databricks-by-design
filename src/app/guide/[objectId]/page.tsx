import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FIELD_GUIDE, getObject } from "@/content/field-guide";
import { routes } from "@/lib/routes";
import { canonical } from "@/lib/site";
import { FieldGuideEntry } from "@/components/guide/FieldGuide";

export function generateStaticParams() {
  return FIELD_GUIDE.map((o) => ({ objectId: o.id }));
}

export async function generateMetadata({ params }: PageProps<"/guide/[objectId]">): Promise<Metadata> {
  const object = getObject((await params).objectId);
  return object ? { title: `${object.factoryName} · Field Guide`, description: object.looksLike.replace(/`/g, ""), ...canonical(routes.guide(object.id)) } : {};
}

async function Entry({ params }: { params: PageProps<"/guide/[objectId]">["params"] }) {
  const object = getObject((await params).objectId);
  if (!object) notFound();
  return <FieldGuideEntry object={object} />;
}

export default function GuideEntryPage({ params }: PageProps<"/guide/[objectId]">) {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" />}>
      <Entry params={params} />
    </Suspense>
  );
}
