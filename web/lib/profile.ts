"use client";
// Account profile for the testnet preview. Stored in this browser only; nothing is sent to a server.
import { useSyncExternalStore } from "react";

export type Profile = {
  email: string;
  name: string;
  country: string;
  use: "personal" | "business";
  idType: string;
  createdAt: number;
  ref: string; // account reference shown on documents
};

const KEY = "airdeposits-profile-v1";
const subs = new Set<() => void>();
let cache: string | null | undefined;

const read = () => {
  if (typeof window === "undefined") return null;
  if (cache === undefined) {
    try { cache = localStorage.getItem(KEY); } catch { cache = null; }
  }
  return cache;
};

export function saveProfile(p: Profile) {
  cache = JSON.stringify(p);
  try { localStorage.setItem(KEY, cache); } catch {}
  subs.forEach((f) => f());
}
export function clearProfile() {
  cache = null;
  try { localStorage.removeItem(KEY); } catch {}
  subs.forEach((f) => f());
}

/** undefined while loading on the client, null when signed out */
export function useProfile(): Profile | null | undefined {
  const raw = useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => read() ?? "",
    () => "__ssr__",
  );
  if (raw === "__ssr__") return undefined;
  return raw ? (JSON.parse(raw) as Profile) : null;
}

export const newRef = () => "AD-" + Math.random().toString(36).slice(2, 6).toUpperCase() + "-" + Math.random().toString(36).slice(2, 6).toUpperCase();

export const COUNTRIES = ["India", "United Arab Emirates", "Singapore", "United Kingdom", "Nigeria", "Kenya", "Brazil", "Philippines", "Indonesia", "Other"];
