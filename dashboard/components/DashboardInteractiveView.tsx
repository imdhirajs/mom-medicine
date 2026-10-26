"use client";

import { useState } from "react";
import type { Slot } from "@/lib/slots";
import type { CallRecord } from "@/lib/store";
import { TodayScheduleTable } from "@/components/TodayScheduleTable";
import { CallsTable } from "@/components/CallsTable";
import { CallDetailModal } from "@/components/CallDetailModal";

interface DashboardInteractiveViewProps {
  slots: Slot[];
  calls: CallRecord[];
  initialCallId?: string;
}

export function DashboardInteractiveView({
  slots,
  calls,
  initialCallId,
}: DashboardInteractiveViewProps) {
  const [selectedCall, setSelectedCall] = useState<CallRecord | null>(() => {
    if (initialCallId) {
      return calls.find((c) => c.call_id === initialCallId) || null;
    }
    return null;
  });

  const handleSelectCallById = (callId: string) => {
    const found = calls.find((c) => c.call_id === callId);
    if (found) {
      setSelectedCall(found);
    }
  };

  return (
    <>
      {/* Interactive Modal accessible by clicking "View Call" in today's table OR clicking any row in the call history table */}
      <CallDetailModal
        call={selectedCall}
        onClose={() => setSelectedCall(null)}
      />

      {/* 2. Today's Medicine Routine & Real-time Status Table */}
      <div className="mb-10">
        <TodayScheduleTable
          slots={slots}
          onSelectCall={handleSelectCallById}
        />
      </div>

      {/* 3. Call Activity Table with Audio Player & Discussion Transcript */}
      <div className="mb-10">
        <CallsTable
          calls={calls}
          initialCount={10}
          onSelectCall={setSelectedCall}
          title="Recent Call Logs & Recordings"
        />
      </div>
    </>
  );
}
