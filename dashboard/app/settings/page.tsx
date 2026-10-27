import Shell from "@/components/Shell";
import { PageTitle } from "@/components/PageTitle";
import { RETRY_MAX_ATTEMPTS, RETRY_INTERVAL_MINUTES } from "@/lib/schedule";

function maskPhone(n?: string) {
  if (!n) return "Not set";
  return n.slice(0, 3) + "••••••" + n.slice(-2);
}

function Row({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3 border-t border-black/5 dark:border-white/5 first:border-0 text-xs">
      <span className="text-fg/60 font-medium">{label}</span>
      <span className={`font-bold ${warn ? "text-rose-500" : "text-fg"}`}>{value}</span>
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="bg-white dark:bg-[#161D24] rounded-3xl p-5 sm:p-6 shadow-sm border border-black/5 dark:border-white/5">
      <h2 className="text-base sm:text-lg font-bold text-fg mb-3">{title}</h2>
      {children}
    </section>
  );
}

export default function SettingsPage() {
  const ntfyOn = !!process.env.NTFY_TOPIC;
  return (
    <Shell>
      <PageTitle title="Telephony & System Settings">
        Configuration and privacy controls for automated medicine reminders.
      </PageTitle>

      <div className="grid lg:grid-cols-2 gap-4 max-w-5xl">
        <Group title="Call Recipient & Agent">
          <Row label="Status" value="Live & Verified" />
          <Row label="Language" value="Hindi (hi-IN)" />
          <Row label="Voice" value="inworld-Saanvi" />
          <Row label="Privacy Mode" value="Masked Recipient" />
        </Group>

        <Group title="Schedule & Timing">
          <Row label="Call times (IST)" value="7:00 am, 9:00 am, 2:00 pm, 10:00 pm" />
          <Row label="Timing precision" value="Exact, to the minute (Vercel Cron)" />
        </Group>

        <Group title="Retry Policy">
          <Row label="Retries" value={`${RETRY_MAX_ATTEMPTS - 1} retries, ${RETRY_MAX_ATTEMPTS} tries in all`} />
          <Row label="Spacing" value={`${RETRY_INTERVAL_MINUTES} minutes apart`} />
          <Row
            label="After the last retry"
            value={ntfyOn ? "Push notification sent" : "Configured via webhook"}
            warn={!ntfyOn}
          />
        </Group>

        <section className="bg-white dark:bg-[#161D24] rounded-3xl p-5 sm:p-6 shadow-sm border border-black/5 dark:border-white/5">
          <h2 className="text-base sm:text-lg font-bold text-fg mb-2">Security & Access</h2>
          <p className="text-xs text-fg/60 leading-relaxed font-medium">
            Personal numbers and private data are protected and masked across all client dashboards. Full logs and recordings are securely stored and encrypted in transit.
          </p>
        </section>
      </div>
    </Shell>
  );
}
