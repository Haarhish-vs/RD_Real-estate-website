"use client";

import Image from "next/image";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { useState } from "react";

const navigation = [
  { href: "#project", label: "The project" },
  { href: "#services", label: "Construction" },
  { href: "#design", label: "House design" },
  { href: "#contact", label: "Contact" },
];

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link className="brand-lockup" href="#home" aria-label="RD HOMES home">
          <span className="brand-image-frame">
            <Image
              src="/images/branding/rdhomelogo.jpg"
              alt="RD HOMES"
              width={128}
              height={86}
              priority
            />
          </span>
          <span className="brand-wordmark">RD HOMES</span>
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
            <a key={item.href} href={item.href} onClick={() => setMenuOpen(false)}>
              {item.label}
            </a>
          ))}
          <a className="navigation-cta" href="#contact" onClick={() => setMenuOpen(false)}>
            Begin a conversation
          </a>
        </nav>
      </div>
    </header>
  );
}
