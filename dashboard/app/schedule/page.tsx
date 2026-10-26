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
          <section key={time} className="glass rounded-card p-4 sm:p-6 grid lg:grid-cols-[220px_minmax(0,1fr)] gap-5">
            <div className="flex lg:flex-col items-center lg:items-start gap-4">
              <Orb hhmm={time} size={88} className="h-20 w-20 lg:h-24 lg:w-24 drop-shadow-xl shrink-0" />
              <h2 className="text-4xl font-semibold tabular-nums tracking-tight">{toClock(time)}</h2>
            </div>
            <ul className="grid gap-3">
              {MEDICINES.filter((m) => m.time === time).map((m) => (
                <li key={m.name} className="glass-strong rounded-3xl p-4 sm:p-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <p className="text-lg font-semibold">{m.name}</p>
                    <p className="rounded-full bg-brand !shadow-none px-3 py-1 text-sm font-semibold">{m.dosage}</p>
                  </div>
                  <p className="mt-1.5 text-sm text-fg/65 leading-relaxed">{m.notes}</p>
                  <p className="chip mt-3 inline-block rounded-full px-3 py-1 text-xs font-semibold text-fg/80">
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
