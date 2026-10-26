function Stat({ value, label, tag, tagTone }: { value: number; label: string; tag?: string; tagTone?: "good" | "bad" }) {
  return (
    <div className="relative">
      <div className="flex items-start gap-1.5">
        <span className="text-5xl sm:text-6xl font-semibold tabular-nums leading-none tracking-tight">{value}</span>
        {tag && (
          <span
            className={`mt-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${
              tagTone === "bad" ? "bg-danger" : "bg-brand !shadow-none"
            }`}
          >
            {tag}
          </span>
        )}
      </div>
      <p className="mt-1.5 text-sm text-fg/60">{label}</p>
    </div>
  );
}

export function StatTrio({
  total,
  taken,
  missed,
  rate,
  missedToday,
}: {
  total: number;
  taken: number;
  missed: number;
  rate: number;
  missedToday: number;
}) {
  return (
    <div className="flex flex-wrap items-start gap-x-8 gap-y-5 sm:gap-x-12" role="group" aria-label="Call totals">
      <Stat value={total} label="calls placed" />
      <Stat value={taken} label="doses confirmed" tag={total > 0 ? `${rate}%` : undefined} tagTone="good" />
      <Stat
        value={missed}
        label="need follow-up"
        tag={missedToday > 0 ? `${missedToday} today` : undefined}
        tagTone="bad"
      />
    </div>
  );
}
