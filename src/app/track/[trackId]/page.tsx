import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTrack, TRACKS } from "@/content/catalog";
import { routes } from "@/lib/routes";
import { canonical } from "@/lib/site";
import { TrackView } from "@/components/track/TrackView";

export function generateStaticParams() {
  return TRACKS.map((t) => ({ trackId: t.id }));
}

export async function generateMetadata({ params }: PageProps<"/track/[trackId]">): Promise<Metadata> {
  const track = getTrack((await params).trackId);
  return track ? { title: `${track.id} ${track.building} · ${track.name}`, description: track.objective, ...canonical(routes.track(track.id)) } : {};
}

async function TrackContent({ params }: { params: PageProps<"/track/[trackId]">["params"] }) {
  const track = getTrack((await params).trackId);
  if (!track) notFound();
  return <TrackView track={track} />;
}

export default function TrackPage({ params }: PageProps<"/track/[trackId]">) {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" />}>
      <TrackContent params={params} />
    </Suspense>
  );
}
