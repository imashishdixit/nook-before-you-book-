import type { Metadata } from "next";

export const metadata: Metadata = { title: "Return / Research Studio" };

export default function ResearchLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
