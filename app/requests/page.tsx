import { RequestsView } from "@/components/requests-view";

export default function RequestsPage() {
  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 p-4 md:p-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold">Requests</h1>
        <p className="text-muted-foreground">
          Ask for a device you need, and we&apos;ll match you with someone giving one away.
        </p>
      </div>
      <RequestsView />
    </div>
  );
}