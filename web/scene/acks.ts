/*
 * Acknowledged alerts: a worker whose "!" the human clicked away. Kept in
 * localStorage so a page reload (which replays the snapshot) doesn't raise the
 * hand again. Keyed by worker id plus the timestamp of the waiting state, so a
 * new turn ending for the same worker raises it again.
 */

const KEY = "agentoffice:acks";
/** Entries older than this are dropped. */
const TTL_MS = 3 * 24 * 60 * 60 * 1000;
/** At most this many entries are kept (the newest). */
const MAX = 100;

type Acks = Record<string, { ts: string; at: number }>;

function read(): Acks {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "{}") as unknown;
    return raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Acks) : {};
  } catch {
    return {};
  }
}

function write(a: Acks): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(a));
  } catch {
    /* private mode or full storage: acknowledgements are a convenience */
  }
}

function prune(a: Acks, now: number): Acks {
  const live = Object.entries(a).filter(([, v]) => v && typeof v.ts === "string" && typeof v.at === "number" && now - v.at < TTL_MS);
  live.sort((x, y) => y[1].at - x[1].at);
  return Object.fromEntries(live.slice(0, MAX));
}

/** Was this worker's waiting state (identified by its timestamp) acknowledged? */
export function isAcked(id: string, ts: string | undefined): boolean {
  if (!ts) return false;
  return read()[id]?.ts === ts;
}

/** Remember that the human acknowledged this worker's waiting state. */
export function rememberAck(id: string, ts: string | undefined): void {
  if (!ts) return;
  const now = Date.now();
  const a = read();
  a[id] = { ts, at: now };
  write(prune(a, now));
}
