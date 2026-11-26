import type { Metadata, Viewport } from "next";
import { Inter, Outfit } from "next/font/google";
import Layout from "@/components/Layout";
import "./globals.css";
import { Suspense } from "react";
import Loading from "@/components/Loading";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#08091a",
};

export const metadata: Metadata = {
  title: "HotPopTime — Discover Movies, TV Shows & Cast",
  description:
    "Explore trending movies, TV shows, cast filmographies, streaming availability, trailers, and curated collections on HotPopTime.",
  keywords: "movies, tv shows, actors, cast, streaming, trailers, cinema, hotpoptime",
  openGraph: {
    title: "HotPopTime — Discover Movies, TV Shows & Cast",
    description:
      "Explore trending movies, TV shows, cast filmographies, streaming availability, trailers, and curated collections.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${outfit.variable} dark`}>
      <head>
        <link rel="icon" href="/favicon.jpg" sizes="any" />
        <meta
          name="google-site-verification"
          content="7sZpLysoKU82i6xDWbR8mSoqwViic_1K42lA8Tt9fto"
        />
      </head>
      <body>
        <Suspense fallback={<Loading />}>
          <Layout>{children}</Layout>
        </Suspense>
      </body>
    </html>
  );
}
