import type { Metadata } from "next";
import { COURSE } from "@/content/catalog";
import { PRODUCT_NAME } from "@/lib/brand";
import { canonical } from "@/lib/site";
import { HomeView } from "@/components/home/HomeView";

export const metadata: Metadata = {
  title: { absolute: `${PRODUCT_NAME} · ${COURSE.subtitle}` },
  ...canonical("/"),
};

export default function HomePage() {
  return <HomeView />;
}
