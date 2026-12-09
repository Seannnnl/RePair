"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  CATEGORIES,
  CATEGORY_LABELS,
  NEED_TYPES,
  NEED_TYPE_LABELS,
  conversationUrl,
  isBulky,
  type Category,
  type MinCondition,
  type NeedType,
} from "@/lib/contracts";
import { useCurrentUser } from "@/lib/current-user";
import { TOWNS } from "@/lib/towns";
import { cn } from "@/lib/utils";

const CONDITION_OPTIONS: { value: MinCondition; label: string }[] = [
  { value: "any", label: "Any" },
  { value: "good", label: "Good" },
  { value: "like_new", label: "Like new" },
];

// Same look as the Input component, for native selects and textareas.
const fieldClass =
  "w-full rounded-xl border border-input bg-background px-3 py-2 text-base shadow-xs outline-none transition-colors focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/15 md:text-sm";

const pillClass = (selected: boolean) =>
  cn(
    "cursor-pointer rounded-full border px-4 py-2 text-sm font-medium transition-all has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-ring/20",
    selected
      ? "border-primary bg-primary text-primary-foreground shadow-sm shadow-primary/25"
      : "border-input bg-background text-muted-foreground hover:border-accent-foreground/25 hover:bg-accent hover:text-accent-foreground",
  );

type Result = { matchId: string | null; category: Category };

/** New request form. Resets when you switch user. */
export function RequestForm({ onCreated }: { onCreated?: () => void }) {
  const { user } = useCurrentUser();
  if (!user) return null;
  return <RequestFormFields key={user.id} userId={user.id} onCreated={onCreated} />;
}

function RequestFormFields({ userId, onCreated }: { userId: string; onCreated?: () => void }) {
  const [category, setCategory] = useState<Category | "">("");
  const [needType, setNeedType] = useState<NeedType | "">("");
  const [purpose, setPurpose] = useState("");
  const [referredBy, setReferredBy] = useState("");
  const [area, setArea] = useState("");
  const [minCondition, setMinCondition] = useState<MinCondition>("any");
  const [canTransport, setCanTransport] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  const bulky = category !== "" && isBulky(category);
  const ready = category !== "" && needType !== "" && purpose.trim().length >= 3 && area !== "";

  function reset() {
    setCategory("");
    setNeedType("");
    setPurpose("");
    setReferredBy("");
    setArea("");
    setMinCondition("any");
    setCanTransport(false);
    setError(null);
    setResult(null);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (category === "" || !ready) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          category,
          needType,
          purpose,
          referredBy,
          area,
          minCondition,
          canTransport: bulky && canTransport,
        }),
      });
      const data = (await res.json().catch(() => null)) as
        | { matchId?: string | null; error?: string }
        | null;
      if (!res.ok) throw new Error(data?.error ?? "Couldn't post your request. Please try again.");
      setResult({ matchId: data?.matchId ?? null, category });
      onCreated?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  if (result) {
    const item = CATEGORY_LABELS[result.category].toLowerCase();
    return (
      <div className="space-y-3 rounded-3xl border bg-card p-6 shadow-sm">
        {result.matchId ? (
          <>
            <h2 className="text-lg font-semibold">You&apos;re matched! 🎉</h2>
            <p className="text-sm text-muted-foreground">
              Someone is already giving away a {item} that fits your request. Say hi and
              arrange the handover.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button asChild>
                <Link href={conversationUrl(result.matchId)}>Open chat</Link>
              </Button>
              <Button variant="outline" onClick={reset}>
                Post another request
              </Button>
            </div>
          </>
        ) : (
          <>
            <h2 className="text-lg font-semibold">Request posted</h2>
            <p className="text-sm text-muted-foreground">
              We&apos;ll match you as soon as someone gives away a {item} that fits.
            </p>
            <Button variant="outline" onClick={reset}>
              Post another request
            </Button>
          </>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 rounded-3xl border bg-card p-6 shadow-sm md:p-8">
      <h2 className="text-lg font-semibold">New request</h2>

      <div className="space-y-1.5">
        <label htmlFor="category" className="text-sm font-medium">
          What do you need?
        </label>
        <select
          id="category"
          value={category}
          onChange={(e) => setCategory(e.target.value as Category | "")}
          className={cn(fieldClass, "h-10")}
          required
        >
          <option value="" disabled>
            Choose a category
          </option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABELS[c]}
            </option>
          ))}
        </select>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">What it&apos;s for</legend>
        <div className="flex flex-wrap gap-2">
          {NEED_TYPES.map((n) => (
            <label key={n} className={pillClass(needType === n)}>
              <input
                type="radio"
                name="needType"
                value={n}
                checked={needType === n}
                onChange={() => setNeedType(n)}
                className="sr-only"
              />
              {NEED_TYPE_LABELS[n]}
            </label>
          ))}
        </div>
        <textarea
          id="purpose"
          value={purpose}
          onChange={(e) => setPurpose(e.target.value)}
          placeholder="e.g. For my kid's home-based learning"
          maxLength={200}
          rows={2}
          aria-label="Describe what it's for"
          className={fieldClass}
          required
        />
      </fieldset>

      <div className="space-y-1.5">
        <label htmlFor="referredBy" className="text-sm font-medium">
          Referred by <span className="font-normal text-muted-foreground">(optional)</span>
        </label>
        <Input
          id="referredBy"
          value={referredBy}
          onChange={(e) => setReferredBy(e.target.value)}
          placeholder="e.g. a school, family service centre or charity"
          maxLength={100}
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="area" className="text-sm font-medium">
          Your area
        </label>
        <select
          id="area"
          value={area}
          onChange={(e) => setArea(e.target.value)}
          className={cn(fieldClass, "h-10")}
          required
        >
          <option value="" disabled>
            Choose your town
          </option>
          {TOWNS.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">
          Minimum condition <span className="font-normal text-muted-foreground">(optional)</span>
        </legend>
        <div className="flex flex-wrap gap-2">
          {CONDITION_OPTIONS.map((o) => (
            <label key={o.value} className={pillClass(minCondition === o.value)}>
              <input
                type="radio"
                name="minCondition"
                value={o.value}
                checked={minCondition === o.value}
                onChange={() => setMinCondition(o.value)}
                className="sr-only"
              />
              {o.label}
            </label>
          ))}
        </div>
      </fieldset>

      {bulky && (
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={canTransport}
            onChange={(e) => setCanTransport(e.target.checked)}
            className="size-4 accent-primary"
          />
          I can arrange transport
        </label>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Button type="submit" size="lg" className="w-full rounded-full" disabled={!ready || saving}>
        {saving ? "Posting…" : "Post request"}
      </Button>
    </form>
  );
}