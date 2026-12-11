import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "nook. / Before You Book",
  description:
    "Check the scope, materials and commitment in a home-service offer. Independent prototype; no bookings, scraping or price promises.",
  robots: { index: false, follow: false },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
