"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarIcon,
  GearIcon,
  HomeIcon,
  PhoneIcon,
  PillIcon,
  UserIcon,
  VideoIcon,
} from "@/components/icons";
import { ThemeToggle } from "@/components/ThemeToggle";

const NAV = [
  { label: "Dashboard", href: "/", icon: HomeIcon },
  { label: "Call History", href: "/history", icon: VideoIcon },
  { label: "Schedule", href: "/schedule", icon: CalendarIcon },
  { label: "Telephony", href: "/settings", icon: PhoneIcon },
  { label: "Profile", href: "/history", icon: UserIcon },
  { label: "Settings", href: "/settings", icon: GearIcon },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export default function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen py-4 sm:py-6 px-2 sm:px-4 md:px-8 flex items-center justify-center">
      {/* Master Tablet Console / Frame */}
      <div className="w-full max-w-[1440px] bg-[#F4F7F9] dark:bg-[#0B0F13] rounded-[32px] sm:rounded-[40px] shadow-2xl border border-black/10 dark:border-white/10 overflow-hidden flex flex-col md:flex-row min-h-[880px]">
        
        {/* Left Dark Navigation Rail (Exact mockup styling) */}
        <aside className="w-full md:w-[76px] bg-[#0E1317] dark:bg-[#080B0E] flex md:flex-col items-center justify-between p-4 md:py-6 md:px-3 shrink-0 border-b md:border-b-0 md:border-r border-white/5 z-20">
          
          {/* Top: Glowing Brand Logo */}
          <Link
            href="/"
            aria-label="Mom Medicine Home"
            className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#D9FA66] to-[#A3E635] flex items-center justify-center text-[#0E1317] shadow-[0_0_24px_rgba(196,242,60,0.45)] hover:scale-105 transition-transform"
          >
            <div className="relative flex items-center justify-center">
              <PillIcon size={22} className="stroke-[2.2]" />
            </div>
          </Link>

          {/* Middle: Navigation Icons */}
          <nav aria-label="Main" className="flex md:flex-col items-center gap-2 sm:gap-3 my-auto">
            {NAV.map((item, idx) => {
              const active = isActive(pathname, item.href) && idx === 0; // Highlight dashboard if on home
              return (
                <Link
                  key={item.label + idx}
                  href={item.href}
                  title={item.label}
                  aria-label={item.label}
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-all ${
                    active
                      ? "bg-[#C4F23C] text-[#0E1317] shadow-lg shadow-[#C4F23C]/25"
                      : "text-white/45 hover:text-white hover:bg-white/5"
                  }`}
                >
                  <item.icon size={20} />
                </Link>
              );
            })}
          </nav>

          {/* Bottom: Theme Toggle & Support */}
          <div className="flex md:flex-col items-center gap-2 pt-2">
            <ThemeToggle className="w-10 h-10 rounded-2xl bg-white/5 border border-white/10 text-white/70 hover:text-white hover:bg-white/10" />
          </div>
        </aside>

        {/* Content Area */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-7 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
