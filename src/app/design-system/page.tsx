import type { Metadata } from "next";
import { DesignSystemGallery } from "@/components/guide/DesignSystemGallery";

export const metadata: Metadata = {
  title: "Platform components",
  robots: { index: false },
};

/** Internal gallery of every reusable platform component (not linked from the course). */
export default function DesignSystemPage() {
  return <DesignSystemGallery />;
}
