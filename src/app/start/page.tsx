import type { Metadata } from "next";
import { canonical } from "@/lib/site";
import { StartView } from "@/components/start/StartView";

export const metadata: Metadata = {
  title: "Start here",
  description:
    "What Databricks by Design is, the Contoso story behind it, and where to begin, whether you are migrating to Databricks or starting fresh.",
  ...canonical("/start"),
};

export default function StartPage() {
  return <StartView />;
}
