import Shell from "@/components/Shell";
import { CallsTable } from "@/components/CallsTable";
import { PageTitle } from "@/components/PageTitle";
import { getAllCalls, isSampleData } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ call?: string }>;
}) {
  const { call: callParam } = await searchParams;
  const calls = await getAllCalls();

  return (
    <Shell>
      <PageTitle title="Complete Call History" sample={isSampleData()}>
        Every reminder call placed to your mother, arranged chronologically. Click any call to inspect what she answered, listen to the recording, and view the discussion transcript.
      </PageTitle>

      <div className="mt-6">
        <CallsTable
          calls={calls}
          initialCount={20}
          initialCallId={callParam}
          title="All Calls"
        />
      </div>
    </Shell>
  );
}
