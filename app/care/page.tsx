import type { Metadata } from "next";
import HomeGuide from "@/components/home-guide";

export const metadata: Metadata = { title: "nook. / Earlier Home Guide" };

export default function CarePage() {
  return <HomeGuide />;
}
