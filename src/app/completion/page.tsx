import type { Metadata } from "next";
import { CompletionView } from "@/components/completion/CompletionView";

export const metadata: Metadata = { title: "Learning Completion Record", robots: { index: false, follow: true } };

export default function CompletionPage() {
  return <CompletionView />;
}
