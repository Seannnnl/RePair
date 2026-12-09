"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertTriangle,
  Check,
  ExternalLink,
  MapPin,
  MessageCircle,
  Recycle,
  ShieldCheck,
  Truck,
  Wrench,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { conversationUrl } from "@/lib/contracts";
import type { Card } from "@/lib/chat/types";
import { REPAIR_KOPITIAM_URL } from "@/lib/chat/repair-prices";
import { cn } from "@/lib/utils";

// The cards the chat shows under an AI message (SPEC §4.1).
// The answer buttons (QuickReplies) are rendered by the chat itself.

export function ChatCard({ card }: { card: Card }) {
  switch (card.type) {
    case "identify":
      return <IdentifyCard card={card} />;
    case "safety":
      return <SafetyCard card={card} />;
    case "verdict":
      return <VerdictCard card={card} />;
    case "wipe_checklist":
      return <WipeChecklistCard card={card} />;
    case "match":
      return <MatchCard card={card} />;
    case "repair":
      return <RepairCard card={card} />;
    case "recycle":
      return <RecycleCard card={card} />;
  }
}

function Shell({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("w-full space-y-3 rounded-xl border bg-card p-4 text-sm", className)}>{children}</div>;
}

function Steps({ steps }: { steps: string[] }) {
  return (
    <ol className="list-decimal space-y-1 pl-5 text-muted-foreground">
      {steps.map((s) => (
        <li key={s}>{s}</li>
      ))}
    </ol>
  );
}

type Of<T extends Card["type"]> = Extract<Card, { type: T }>;

function IdentifyCard({ card }: { card: Of<"identify"> }) {
  return (
    <Shell className="flex items-center gap-3 space-y-0">
      {card.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={card.imageUrl} alt="" className="size-16 shrink-0 rounded-lg object-cover" />
      ) : (
        <div className="flex size-16 shrink-0 items-center justify-center rounded-lg bg-muted text-2xl">📷</div>
      )}
      <div>
        <p className="text-xs text-muted-foreground">Looks like</p>
        <p className="font-semibold">{card.title}</p>
      </div>
    </Shell>
  );
}

function SafetyCard({ card }: { card: Of<"safety"> }) {
  return (
    <Shell className="border-destructive/40 bg-destructive/5">
      <p className="flex items-center gap-2 font-semibold text-destructive">
        <AlertTriangle className="size-4" /> {card.title}
      </p>
      <ul className="list-disc space-y-1 pl-5">
        {card.steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
    </Shell>
  );
}

const VERDICT_STYLE = {
  usable: { label: "Usable", className: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" },
  fixable: { label: "Fixable", className: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300" },
  not_usable: { label: "Not usable", className: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300" },
} as const;

function VerdictCard({ card }: { card: Of<"verdict"> }) {
  const style = VERDICT_STYLE[card.verdict];
  return (
    <Shell>
      <div className="flex items-center justify-between gap-2">
        <p className="font-semibold">{card.title}</p>
        <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", style.className)}>
          {style.label}
          {card.verdict === "usable" && ` · Grade ${card.grade}`}
        </span>
      </div>
      <p className="text-muted-foreground">{card.reason}</p>
    </Shell>
  );
}

function WipeChecklistCard({ card }: { card: Of<"wipe_checklist"> }) {
  const [done, setDone] = useState<boolean[]>(() => card.steps.map(() => false));
  return (
    <Shell>
      <p className="flex items-center gap-2 font-semibold">
        <ShieldCheck className="size-4" /> {card.title}
      </p>
      <ul className="space-y-2">
        {card.steps.map((step, i) => (
          <li key={step}>
            <label className="flex cursor-pointer items-start gap-2">
              <input
                type="checkbox"
                checked={done[i]}
                onChange={() => setDone((d) => d.map((v, j) => (j === i ? !v : v)))}
                className="mt-0.5 size-4 shrink-0 accent-primary"
              />
              <span className={cn(done[i] && "text-muted-foreground line-through")}>{step}</span>
            </label>
          </li>
        ))}
      </ul>
    </Shell>
  );
}

function MatchCard({ card }: { card: Of<"match"> }) {
  const r = card.result;
  return (
    <Shell className="border-emerald-300 dark:border-emerald-800">
      <p className="font-semibold">{card.title}</p>
      {r.status === "matched" ? (
        <>
          <p>
            Matched with <strong>{r.requester.name}</strong> · {r.requester.areaName}
          </p>
          <p className="text-muted-foreground italic">
            {r.requester.purpose.charAt(0).toLowerCase() + r.requester.purpose.slice(1)}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {r.requester.referredBy && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                <Check className="size-3" /> Referred by {r.requester.referredBy}
              </span>
            )}
            {r.needsTransport && <TransportTag />}
          </div>
          <Button asChild className="w-full">
            <Link href={conversationUrl(r.matchId)}>
              <MessageCircle /> Open chat
            </Link>
          </Button>
        </>
      ) : (
        <>
          <p className="text-muted-foreground">
            No match yet. We&apos;ll match it as soon as someone asks for one.
          </p>
          {r.needsTransport && <TransportTag />}
        </>
      )}
    </Shell>
  );
}

function TransportTag() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-medium">
      <Truck className="size-3" /> Needs transport
    </span>
  );
}

function RepairCard({ card }: { card: Of<"repair"> }) {
  return (
    <Shell>
      <p className="flex items-center gap-2 font-semibold">
        <Wrench className="size-4" /> {card.fault}
      </p>
      <p>
        Typically <strong>S${card.minSgd}–{card.maxSgd}</strong>{" "}
        <span className="text-xs text-muted-foreground">(estimate; confirm with the shop)</span>
      </p>
      <p className="text-muted-foreground">{card.worthIt}</p>
      {card.shops && card.shops.length > 0 && (
        <div>
          <p className="mb-1.5 font-medium">Nearest{card.areaName ? ` to ${card.areaName}` : ""}</p>
          <ul className="divide-y rounded-lg border">
            {card.shops.map((shop) => (
              <li key={shop.name + shop.address} className="flex items-start justify-between gap-3 p-2.5">
                <div className="min-w-0">
                  <p className="font-medium">
                    {shop.name}
                    {shop.distanceKm != null && (
                      <span className="font-normal text-muted-foreground"> · {formatKm(shop.distanceKm)}</span>
                    )}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">{shop.address}</p>
                  {shop.kind === "repair_kopitiam" && (
                    <p className="text-xs text-muted-foreground">Free volunteer repairs, last Sunday of the month</p>
                  )}
                </div>
                <a
                  href={shop.directionsHref}
                  target="_blank"
                  rel="noreferrer"
                  className="shrink-0 text-xs font-medium text-primary underline-offset-2 hover:underline"
                >
                  Directions
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Button asChild>
          <Link href={card.mapHref}>
            <MapPin /> {card.shops?.length ? "Show on map" : `Repair shops${card.areaName ? ` near ${card.areaName}` : ""}`}
          </Link>
        </Button>
        <Button asChild variant="outline">
          <a href={REPAIR_KOPITIAM_URL} target="_blank" rel="noreferrer">
            Repair Kopitiam <ExternalLink />
          </a>
        </Button>
      </div>
    </Shell>
  );
}

function formatKm(km: number): string {
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
}

function RecycleCard({ card }: { card: Of<"recycle"> }) {
  return (
    <Shell>
      <p className="flex items-start gap-2 font-semibold">
        <Recycle className="mt-0.5 size-4 shrink-0" /> {card.channel}
      </p>
      {card.note && <p className="text-muted-foreground">{card.note}</p>}
      <div>
        <p className="mb-1 font-medium">Before you drop it off</p>
        <Steps steps={card.steps} />
      </div>
      <div className="flex flex-wrap gap-2">
        {card.mapHref && (
          <Button asChild>
            <Link href={card.mapHref}>
              <MapPin /> Show on map{card.areaName ? ` (near ${card.areaName})` : ""}
            </Link>
          </Button>
        )}
        {card.link && (
          <Button asChild variant="outline">
            <a href={card.link.href} target="_blank" rel="noreferrer">
              {card.link.label} <ExternalLink />
            </a>
          </Button>
        )}
      </div>
    </Shell>
  );
}
