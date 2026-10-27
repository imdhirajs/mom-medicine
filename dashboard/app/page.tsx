import Shell from "@/components/Shell";
import { MockupDashboard } from "@/components/MockupDashboard";
import { getAllCalls } from "@/lib/store";
import { getTodaySlots } from "@/lib/slots";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ call?: string }>;
}) {
  const { call: callParam } = await searchParams;
  const calls = await getAllCalls();
  const slots = getTodaySlots(calls);

  const total = calls.length;
  const taken = calls.filter((c) => c.confirmed === "yes").length;
  const missed = total - taken;
  const rate = total > 0 ? Math.round((taken / total) * 100) : 0;
  const missedToday = slots.filter((s) =>
    ["missed", "notified", "unclear"].includes(s.state),
  ).length;

  return (
    <Shell>
      <MockupDashboard
        slots={slots}
        calls={calls}
        stats={{ total, taken, missed, rate, missedToday }}
        initialCallId={callParam}
      />
    </Shell>
  );
}

