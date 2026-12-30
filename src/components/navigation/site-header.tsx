"use client";

import Image from "next/image";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { preloadHouseExperienceEngine } from "@/components/3d/houses/house-experience-scene";

const navigation = [
  { href: "#explore", label: "Momitha Avenue" },
  { href: "#magilzh", label: "Magilzh Constructions" },
  { href: "/construction/experience", label: "3D House Experience" },
];

export function SiteHeader({
  brandName = "RD HOMES",
  logoUrl,
}: {
  brandName?: string;
  logoUrl?: string | null;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const warmConstructionExperience = () => {
    void preloadHouseExperienceEngine().catch(() => undefined);
  };

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link className="brand-lockup" href="#home" aria-label="RD HOMES home">
          <span className="brand-image-frame">
            {logoUrl ? (
              <img alt={brandName} height="86" src={logoUrl} width="128" />
            ) : (
              <Image
                src="/images/branding/rdhomelogo.jpg"
                alt={brandName}
                width={128}
                height={86}
              />
            )}
          </span>
          <span className="brand-wordmark">{brandName}</span>
        </Link>

        <button
          className="mobile-menu-toggle"
          type="button"
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>

        <nav
          id="primary-navigation"
          className={menuOpen ? "primary-navigation is-open" : "primary-navigation"}
          aria-label="Primary navigation"
        >
          {navigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onMouseEnter={item.href === "/construction/experience" ? warmConstructionExperience : undefined}
              onFocus={item.href === "/construction/experience" ? warmConstructionExperience : undefined}
              onTouchStart={item.href === "/construction/experience" ? warmConstructionExperience : undefined}
              onClick={() => setMenuOpen(false)}
            >
              {item.label}
            </Link>
          ))}
          <Link className="navigation-cta" href="#explore" onClick={() => setMenuOpen(false)}>
            Explore 25 plots
          </Link>
        </nav>
      </div>
    </header>
  );
}
