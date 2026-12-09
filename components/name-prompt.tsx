"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Logo } from "@/components/logo";
import { createUser } from "@/lib/current-user";

// "What should we call you?" Shown on the first visit, and when
// someone picks "New user…" in the Switch user menu (then it can be cancelled).
export function NamePrompt({ onClose }: { onClose?: () => void }) {
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await createUser(name.trim());
      onClose?.(); // close the prompt if it was opened from the menu
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setSaving(false);
    }
  }

  return (
    <div className="hero-glow flex flex-1 flex-col items-center justify-center gap-8 p-6">
      <Logo size="lg" />
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm space-y-5 rounded-3xl border bg-card/90 p-7 shadow-xl shadow-foreground/5 backdrop-blur"
      >
        <div className="space-y-1.5">
          <h1 className="text-xl font-semibold tracking-tight">What should we call you?</h1>
          <p className="text-sm text-muted-foreground">
            No sign-up needed. Your name is shown to the person you&apos;re
            matched with.
          </p>
        </div>
        <Input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
          maxLength={40}
          aria-label="Your name"
        />
        {error && <p className="text-sm text-destructive">{error}</p>}
        <div className="flex gap-2">
          <Button type="submit" size="lg" className="flex-1 rounded-full" disabled={saving || !name.trim()}>
            {saving ? "Saving…" : "Continue"}
          </Button>
          {onClose && (
            <Button type="button" size="lg" variant="outline" className="rounded-full" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}