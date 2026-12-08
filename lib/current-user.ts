"use client";

import { useMemo, useSyncExternalStore } from "react";

// "No sign-in" identity (SPEC §8): the current user is { id, name } saved in
// localStorage. Each browser window keeps its user until it reloads, so you can
// demo Ben and Aisha side by side (use an incognito window for the second one).

export interface CurrentUser {
  id: string;
  name: string;
}

const STORAGE_KEY = "repair.user";
const listeners = new Set<() => void>();

// undefined = not read from localStorage yet; null = no user saved.
let raw: string | null | undefined;

function readRaw(): string | null {
  if (raw === undefined) {
    try {
      raw = window.localStorage.getItem(STORAGE_KEY);
    } catch {
      raw = null; // storage blocked (e.g. some private modes)
    }
  }
  return raw;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function parse(value: string | null): CurrentUser | null {
  if (!value) return null;
  try {
    const data: unknown = JSON.parse(value);
    if (
      data &&
      typeof data === "object" &&
      typeof (data as CurrentUser).id === "string" &&
      typeof (data as CurrentUser).name === "string"
    ) {
      return { id: (data as CurrentUser).id, name: (data as CurrentUser).name };
    }
  } catch {
    // fall through
  }
  return null;
}

/** Make this person the current user in this browser window. */
export function setCurrentUser(user: CurrentUser): void {
  raw = JSON.stringify({ id: user.id, name: user.name });
  try {
    window.localStorage.setItem(STORAGE_KEY, raw);
  } catch {
    // still works for this window, just not remembered after a reload
  }
  listeners.forEach((listener) => listener());
}

/** The current user outside React components (e.g. in fetch helpers). */
export function getCurrentUser(): CurrentUser | null {
  return parse(readRaw());
}

/**
 * React hook. `ready` is false during the first server render, before the
 * browser has read localStorage. Then `user` is the current user, or null if
 * this is a first visit.
 */
export function useCurrentUser(): { ready: boolean; user: CurrentUser | null } {
  const value = useSyncExternalStore(subscribe, readRaw, () => undefined);
  return useMemo(
    () => ({ ready: value !== undefined, user: parse(value ?? null) }),
    [value],
  );
}

/** Create a new user in the database (POST /api/users) and switch to them. */
export async function createUser(name: string): Promise<CurrentUser> {
  const res = await fetch("/api/users", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });
  const data = (await res.json().catch(() => null)) as
    | { user?: CurrentUser; error?: string }
    | null;
  if (!res.ok || !data?.user) {
    throw new Error(data?.error ?? "Couldn't save your name. Please try again.");
  }
  setCurrentUser(data.user);
  return data.user;
}