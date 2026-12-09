import { RequestsView } from "@/components/requests-view";

export default function RequestsPage() {
  return (
    <div className="mx-auto w-full max-w-2xl space-y-8 px-4 py-8 md:py-12">
      <div className="space-y-2">
        <p className="text-xs font-semibold tracking-wide text-accent-foreground uppercase">Need a device?</p>
        <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">Requests</h1>
        <p className="text-muted-foreground md:text-lg">
          Ask for a device you need, and we&apos;ll match you with someone giving one away.
        </p>
      </div>
      <RequestsView />
    </div>
  );
}