// Offline-first persistence.
//
//  • Always writes a local cache (works fully offline / in the desktop app).
//  • When signed in, reads from and syncs to the Sterling API so data follows
//    you across devices. Network writes are debounced; failures fall back to
//    the local cache silently so the app never blocks on connectivity.
//
// The App calls loadState() once on boot and saveState() whenever data changes
// — the same call sites as the original single-file app.

import { getToken, fetchRemoteData, pushRemoteData } from "./api";

const DOC_KEY = "sterling-finance-v1";

function readLocal(): any | null {
  try { const raw = localStorage.getItem(DOC_KEY); return raw ? JSON.parse(raw) : null; } catch { return null; }
}
function writeLocal(s: unknown) {
  try { localStorage.setItem(DOC_KEY, JSON.stringify(s)); } catch { /* quota / private mode */ }
}

export async function loadState(): Promise<any | null> {
  if (getToken()) {
    try {
      const remote = await fetchRemoteData();
      if (remote) { writeLocal(remote); return remote; }
      // Signed in but no server document yet: seed it from the local cache.
      const local = readLocal();
      if (local) { pushRemoteData(local).catch(() => {}); return local; }
    } catch {
      // Offline or server unreachable — use the cache.
    }
  }
  return readLocal();
}

let timer: ReturnType<typeof setTimeout> | undefined;
export async function saveState(s: unknown): Promise<void> {
  writeLocal(s); // instant, always
  if (getToken()) {
    clearTimeout(timer);
    timer = setTimeout(() => { pushRemoteData(s).catch(() => {}); }, 400);
  }
}
