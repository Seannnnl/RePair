"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  CATEGORY_LABELS,
  NEED_TYPE_LABELS,
  conversationUrl,
  type RequestStatus,
} from "@/lib/contracts";
import type { MyRequest } from "@/lib/requests";
import { cn } from "@/lib/utils";

const STATUS_CHIP: Record<RequestStatus, { label: string; className: string }> = {
  open: { label: "Waiting", className: "bg-muted text-muted-foreground" },
  matched: { label: "Matched", className: "bg-accent text-accent-foreground ring-1 ring-accent-foreground/15" },
  received: { label: "Received", className: "bg-secondary text-secondary-foreground ring-1 ring-primary/20" },
};

function daysAgo(iso: string): string {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  return `${days} days ago`;
}

/** "My requests" for one user. Change `refreshKey` to reload the list. */
export function MyRequests({ userId, refreshKey }: { userId: string; refreshKey: number }) {
  const key = `${userId}:${refreshKey}`;
  const [state, setState] = useState<{
    key: string;
    items: MyRequest[];
    error: string | null;
  }>({ key: "", items: [], error: null });

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/requests?userId=${encodeURIComponent(userId)}`)
      .then(async (res) => {
        const data = (await res.json().catch(() => null)) as
          | { requests?: MyRequest[]; error?: string }
          | null;
        if (!res.ok || !data?.requests) {
          throw new Error(data?.error ?? "Couldn't load your requests.");
        }
        return data.requests;
      })
      .then((items) => {
        if (!cancelled) setState({ key, items, error: null });
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : "Couldn't load your requests.";
          setState({ key, items: [], error: message });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [key, userId]);

  const loading = state.key !== key;

  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">My requests</h2>

      {loading && <p className="text-sm text-muted-foreground">Loading…</p>}
      {!loading && state.error && <p className="text-sm text-destructive">{state.error}</p>}
      {!loading && !state.error && state.items.length === 0 && (
        <p className="text-sm text-muted-foreground">
          You haven&apos;t asked for anything yet.
        </p>
      )}

      {!loading &&
        state.items.map((r) => {
          const chip = STATUS_CHIP[r.status];
          return (
            <article key={r.id} className="space-y-3 rounded-2xl border bg-card p-5 shadow-xs transition-shadow hover:shadow-md">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-medium">{CATEGORY_LABELS[r.category]}</h3>
                  <p className="text-sm text-muted-foreground">{r.purpose}</p>
                </div>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-3 py-1 text-xs font-semibold",
                    chip.className,
                  )}
                >
                  {chip.label}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                <span>{NEED_TYPE_LABELS[r.needType]}</span>
                <span>·</span>
                <span>{r.areaName}</span>
                <span>·</span>
                <span>Posted {daysAgo(r.createdAt)}</span>
                {r.referredBy && (
                  <span className="rounded-full bg-accent px-2 py-0.5 font-medium text-accent-foreground" title={r.referredBy}>
                    Referred
                  </span>
                )}
              </div>

              {r.match && r.status !== "open" && (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2">
                  <p className="text-sm">
                    {r.status === "received" ? "Received " : "Matched with "}
                    {r.match.giverName}&apos;s {r.match.listingTitle}
                    {r.status === "received" && " 🎉"}
                  </p>
                  <Button asChild size="sm" className="rounded-full px-3.5">
                    <Link href={conversationUrl(r.match.id)}>Open chat</Link>
                  </Button>
                </div>
              )}
            </article>
          );
        })}
    </section>
  );
}
