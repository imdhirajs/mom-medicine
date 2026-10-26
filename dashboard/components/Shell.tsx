"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarIcon, GearIcon, HomeIcon, PhoneIcon, PillIcon } from "@/components/icons";
import { ThemeToggle } from "@/components/ThemeToggle";

const NAV = [
  { label: "Dashboard", href: "/", icon: HomeIcon },
  { label: "Call history", href: "/history", icon: PhoneIcon },
  { label: "Schedule", href: "/schedule", icon: CalendarIcon },
  { label: "Settings", href: "/settings", icon: GearIcon },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export default function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen">
      {/* Desktop rail */}
      <aside className="hidden md:flex fixed inset-y-4 left-4 w-[72px] flex-col items-center gap-3 py-5 z-30 glass rounded-full">
        <Link
          href="/"
          aria-label="MedCall home"
          className="h-12 w-12 rounded-full bg-brand flex items-center justify-center mb-3"
        >
          <PillIcon size={22} />
        </Link>
        <nav aria-label="Main" className="flex flex-col items-center gap-2.5">
          {NAV.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                aria-label={item.label}
                aria-current={active ? "page" : undefined}
                aria-pressed={active}
                className={`btn-glass h-12 w-12 ${active ? "" : "text-fg/70 hover:text-fg"}`}
              >
                <item.icon />
              </Link>
            );
          })}
        </nav>
        <ThemeToggle className="mt-auto" />
      </aside>

      {/* Mobile bottom bar */}
      <nav
        aria-label="Main"
        className="md:hidden fixed bottom-3 left-1/2 -translate-x-1/2 z-40 glass-strong rounded-full flex items-center gap-1 p-1.5"
      >
        {NAV.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-label={item.label}
              aria-current={active ? "page" : undefined}
              aria-pressed={active}
              className={`btn-glass h-11 w-11 ${active ? "" : "!border-transparent !bg-transparent !shadow-none text-fg/65"}`}
            >
              <item.icon />
            </Link>
          );
        })}
        <ThemeToggle className="!h-11 !w-11 !border-transparent !bg-transparent !shadow-none text-fg/65" />
      </nav>

      <main className="md:pl-[104px]">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6 md:px-8 pt-5 md:pt-6 pb-28 md:pb-12">{children}</div>
      </main>
    </div>
  );
}
