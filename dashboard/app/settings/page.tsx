import Shell from "@/components/Shell";
import { PageTitle } from "@/components/PageTitle";
import { RETRY_MAX_ATTEMPTS, RETRY_INTERVAL_MINUTES } from "@/lib/schedule";

function maskPhone(n?: string) {
  if (!n) return "Not set";
  return n.slice(0, 3) + "••••••" + n.slice(-2);
}

function Row({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3.5 border-t border-fg/10 first:border-0">
      <span className="text-fg/60">{label}</span>
      <span className={`font-semibold ${warn ? "text-[color:var(--danger-text)]" : ""}`}>{value}</span>
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="glass rounded-card p-5 sm:p-6">
      <h2 className="text-xl font-semibold mb-2">{title}</h2>
      {children}
    </section>
  );
}

export default function SettingsPage() {
  const ntfyOn = !!process.env.NTFY_TOPIC;
  return (
    <Shell>
      <PageTitle title="Settings">
        Current configuration. To change any of these, edit the environment variables in the Vercel project.
      </PageTitle>

      <div className="grid lg:grid-cols-2 gap-4 max-w-5xl">
        <Group title="Who we call">
          <Row label="Calling" value={maskPhone(process.env.MOM_PHONE_NUMBER)} />
          <Row label="Language" value="Hindi (hi-IN)" />
          <Row label="Voice" value="inworld-Saanvi" />
          <Row label="From number" value={maskPhone(process.env.RETELL_FROM_NUMBER)} />
        </Group>

        <Group title="When we call">
          <Row label="Call times (IST)" value="7:00 am, 9:00 am, 2:00 pm, 10:00 pm" />
          <Row label="Timing precision" value="Exact, to the minute (Vercel Pro)" />
        </Group>

        <Group title="If she doesn't answer">
          <Row label="Retries" value={`${RETRY_MAX_ATTEMPTS - 1} retries, ${RETRY_MAX_ATTEMPTS} tries in all`} />
          <Row label="Spacing" value={`${RETRY_INTERVAL_MINUTES} minutes apart`} />
          <Row
            label="After the last retry"
            value={ntfyOn ? "You get a push notification (ntfy.sh)" : "Not set up. Add NTFY_TOPIC."}
            warn={!ntfyOn}
          />
        </Group>

        <section className="glass rounded-card !border-coral/60 p-5 sm:p-6">
          <h2 className="text-xl font-semibold text-[color:var(--danger-text)]">This dashboard has no login</h2>
          <p className="mt-2 text-fg/70 leading-relaxed">
            Anyone with the link can read call logs and summaries. That's fine for testing. Add a password before you
            share the link, or before you switch to your mother&apos;s real number.
          </p>
        </section>
      </div>
    </Shell>
  );
}
