import Image from "next/image";
import { StatTrio } from "@/components/StatTrio";
import type { Slot, SlotState } from "@/lib/slots";

const UPCOMING: SlotState[] = ["upcoming", "live", "retrying", "late"];

function todayLine(slots: Slot[]) {
  if (slots.length === 0) return "No calls are scheduled today.";
  const done = slots.filter((s) => s.state === "taken").length;
  const next = slots.find((s) => UPCOMING.includes(s.state));
  const progress = `${done} of ${slots.length} calls confirmed so far today.`;
  if (!next) return progress;
  const meds = next.medicines.slice(0, 2).join(", ");
  return `${progress} Next call: ${next.label} for ${meds}${next.medicines.length > 2 ? " and more" : ""}.`;
}

export function HeroPanel({
  slots,
  dateLong,
  sample,
  stats,
}: {
  slots: Slot[];
  dateLong: string;
  sample: boolean;
  stats: { total: number; taken: number; missed: number; rate: number; missedToday: number };
}) {
  return (
    <section className="glass-strong relative rounded-[40px] mt-8 sm:mt-10 mb-10 p-6 sm:p-8 md:pr-[300px] lg:pr-[360px]">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-title text-5xl sm:text-6xl md:text-5xl lg:text-7xl font-semibold tracking-tight leading-[1.02] pb-1">
          Subha&apos;s day
        </h1>
        {sample && <span className="bg-warn rounded-full px-3 py-1 text-xs font-semibold">Sample data</span>}
      </div>
      <p className="mt-1 text-fg/60">{dateLong}</p>
      <p className="mt-4 max-w-xl text-lg leading-snug">{todayLine(slots)}</p>

      <div className="mt-8">
        <StatTrio {...stats} />
      </div>

      <Image
        src="/img/hero-pills.png"
        alt=""
        width={440}
        height={440}
        priority
        sizes="(min-width: 1024px) 360px, 280px"
        className="float pointer-events-none absolute hidden md:block right-4 lg:right-8 top-1/2 -translate-y-1/2 w-[230px] lg:w-[290px] h-auto drop-shadow-[0_30px_40px_rgba(45,212,191,0.35)]"
      />
    </section>
  );
}
