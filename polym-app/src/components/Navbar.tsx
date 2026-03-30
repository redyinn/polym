"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Navbar() {
  const pathname = usePathname();

  const links = [
    { href: "/", label: "Dashboard", icon: "◈" },
    { href: "/markets", label: "Explorer", icon: "⊞" },
    { href: "/scanner", label: "Scanner", badge: "AI" },
    { href: "/leaderboard", label: "Leaderboard", icon: "⟐" },
  ];

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link href="/" className="navbar-brand">
          <div className="brand-icon">◆</div>
          <span>PolyM</span>
        </Link>

        <div className="navbar-links">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`nav-link ${pathname === link.href ? "active" : ""}`}
            >
              {link.icon && <span style={{ marginRight: 4 }}>{link.icon}</span>}
              {link.label}
              {link.badge && <span className="nav-badge">{link.badge}</span>}
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
}
