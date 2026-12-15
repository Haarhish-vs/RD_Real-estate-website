import type { Metadata } from "next";

import { HomePage as HomeLandingPage } from "@/features/home/home-page";
import { getPublicPageMetadata } from "@/lib/site/metadata";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return getPublicPageMetadata("home", {
    title: "RD HOMES | Real Estate, Construction & Developers",
    description:
      "Explore the Momitha Avenue masterplan and discover RD HOMES real estate, construction and house design.",
  });
}

export default function HomePage() {
  return <HomeLandingPage />;
}
