import { Button } from "@/components/ui/button";

// Placeholder home page for task 0.1 (project setup).
// The real Chat screen (SPEC §4.1) replaces this in task A1.
export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-8 text-center">
      <h1 className="text-4xl font-bold tracking-tight">RePair</h1>
      <p className="max-w-md text-muted-foreground">
        Got an old device? Snap a photo and we&apos;ll find it a new home.
      </p>
      <Button size="lg" disabled>
        Upload photo (coming soon)
      </Button>
      <p className="text-xs text-muted-foreground">
        Setup check: Next.js, Tailwind and shadcn/ui are working.
      </p>
    </main>
  );
}