"use client";

import { type JSX } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid, Search, User } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { Button } from "@/components/ui/Button";
import { trackCtaClicked, trackNavClicked } from "@/lib/analytics";

const navItems = [
  { label: "Dashboard", href: "/dashboard", Icon: LayoutGrid },
  { label: "Find Jobs", href: "/find-jobs", Icon: Search },
  { label: "Profile", href: "/profile", Icon: User },
];

export function Navbar(): JSX.Element {
  const pathname = usePathname();
  const { status } = useAuth();

  return (
    <header className="sticky top-0 z-50 h-16 w-full border-b border-border bg-surface">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-6 md:px-8">
        <Link href="/" className="flex items-center">
          <Image
            src="/logo.png"
            alt="JobPilot"
            width={118}
            height={40}
            className="h-8 w-auto"
            priority
          />
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => trackNavClicked(item.label, item.href)}
                className={`inline-flex items-center gap-2 text-sm font-medium transition-colors hover:text-accent ${
                  isActive ? "text-accent" : "text-text-dark"
                }`}
              >
                <item.Icon className="h-4 w-4" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {status === "loading" ? null : status === "authed" ? (
          <SignOutButton />
        ) : (
          <Button
            variant="dark"
            href="/login"
            onClick={() => trackCtaClicked("Start for free", "navbar")}
          >
            Start for free
          </Button>
        )}
      </div>
    </header>
  );
}
