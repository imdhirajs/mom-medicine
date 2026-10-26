import Shell from "@/components/Shell";
import { DashboardSummary } from "@/components/DashboardSummary";
import { DashboardInteractiveView } from "@/components/DashboardInteractiveView";
import { getAllCalls, isSampleData } from "@/lib/store";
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
      {/* 1. Systematic Executive Overview */}
      <DashboardSummary
        slots={slots}
        sample={isSampleData()}
        stats={{ total, taken, missed, rate, missedToday }}
      />

      {/* 2 & 3. Interactive Tables (Today's Routine + Call Logs) connected to Audio Modal */}
      <DashboardInteractiveView
        slots={slots}
        calls={calls}
        initialCallId={callParam}
      />
    </Shell>
  );
}
