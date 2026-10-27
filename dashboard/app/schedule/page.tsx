import Shell from "@/components/Shell";
import { PageTitle } from "@/components/PageTitle";
import { Orb } from "@/components/Orb";
import { MEDICINES } from "@/lib/schedule";
import { toClock } from "@/lib/slots";

function recurrenceLabel(r: (typeof MEDICINES)[number]["recurrence"]): string {
  switch (r.type) {
    case "daily":
      return "Every day";
    case "weekly":
      return r.days.join(", ");
    case "alternate":
      return `Every other day, from ${r.anchorDate}`;
    case "monthly":
      return `Monthly, on the ${r.dayOfMonth}th`;
  }
}

export default function SchedulePage() {
  const times = Array.from(new Set(MEDICINES.map((m) => m.time))).sort();

  return (
    <Shell>
      <PageTitle title="Medicine schedule">
        From Dr. Aastha Gupta&apos;s prescription of 14 Oct 2026. Calls go out at these exact IST times. If she
        doesn&apos;t answer, we retry twice more, 15 minutes apart, then send you a push notification.
      </PageTitle>

      <div className="space-y-4">
        {times.map((time) => (
          <section key={time} className="bg-white dark:bg-[#161D24] rounded-3xl p-5 sm:p-6 shadow-sm border border-black/5 dark:border-white/5 grid lg:grid-cols-[200px_minmax(0,1fr)] gap-5 items-center">
            <div className="flex lg:flex-col items-center lg:items-start gap-4">
              <Orb hhmm={time} size={80} className="h-16 w-16 lg:h-20 lg:w-20 drop-shadow-md shrink-0" />
              <h2 className="text-3xl font-extrabold tabular-nums tracking-tight text-fg">{toClock(time)}</h2>
            </div>
            <ul className="grid gap-3">
              {MEDICINES.filter((m) => m.time === time).map((m) => (
                <li key={m.name} className="p-4 rounded-2xl bg-black/[0.02] dark:bg-white/[0.03] border border-black/5 dark:border-white/5">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <p className="text-base font-bold text-fg">{m.name}</p>
                    <p className="rounded-full bg-[#C4F23C] text-black px-3 py-0.5 text-xs font-bold">{m.dosage}</p>
                  </div>
                  <p className="mt-1 text-xs text-fg/65 leading-relaxed">{m.notes}</p>
                  <p className="mt-2.5 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold bg-black/5 dark:bg-white/10 text-fg/75">
                    {recurrenceLabel(m.recurrence)}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Shell>
  );
}
