"use client";

import {
  mergeWatchlistRecords,
  WatchlistRecord,
  WatchlistRecordSchema,
  WatchlistResponseSchema,
} from "./schema";

const DATABASE_NAME = "cineverse-watchlist";
const DATABASE_VERSION = 1;
const RECORD_STORE = "records";
const OUTBOX_STORE = "outbox";
const LOCAL_STORAGE_KEY = "cineverse.watchlist.v1";
const CLIENT_ID_KEY = "cineverse.watchlist.client-id";

interface PendingChange {
  actorId: string;
  record: WatchlistRecord;
  before: WatchlistRecord | null;
}

class WatchlistSyncRejectedError extends Error {}
class WatchlistOfflineError extends Error {}

type WatchlistListener = (records: WatchlistRecord[]) => void;

const records = new Map<string, WatchlistRecord>();
const listeners = new Set<WatchlistListener>();
let databasePromise: Promise<IDBDatabase> | undefined;
let initialized: Promise<void> | undefined;
let broadcast: BroadcastChannel | undefined;
let onlineListenerRegistered = false;

function publish() {
  const snapshot = Array.from(records.values());
  listeners.forEach((listener) => listener(snapshot));
}

function reportSyncFailure(error: unknown) {
  if (error instanceof WatchlistOfflineError) return;
  const message =
    error instanceof Error ? error.message : "The watchlist could not be synchronized.";
  console.error("Watchlist synchronization failed.", error);
  window.dispatchEvent(
    new CustomEvent("watchlist-sync-error", { detail: { message } })
  );
}

function getDatabase(): Promise<IDBDatabase> {
  if (!("indexedDB" in window)) {
    return Promise.reject(new Error("IndexedDB is unavailable in this browser."));
  }
  if (!databasePromise) {
    databasePromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(RECORD_STORE)) {
          database.createObjectStore(RECORD_STORE, { keyPath: "actorId" });
        }
        if (!database.objectStoreNames.contains(OUTBOX_STORE)) {
          database.createObjectStore(OUTBOX_STORE, { keyPath: "actorId" });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () =>
        reject(request.error ?? new Error("Could not open the watchlist cache."));
    });
  }
  return databasePromise;
}

function transact<T>(
  storeNames: string[],
  mode: IDBTransactionMode,
  operation: (transaction: IDBTransaction) => IDBRequest<T>
): Promise<T> {
  return getDatabase().then(
    (database) =>
      new Promise<T>((resolve, reject) => {
        const transaction = database.transaction(storeNames, mode);
        const request = operation(transaction);
        transaction.oncomplete = () => resolve(request.result);
        request.onerror = () =>
          reject(request.error ?? new Error("Watchlist cache operation failed."));
        transaction.onerror = () =>
          reject(transaction.error ?? new Error("Watchlist cache transaction failed."));
        transaction.onabort = () =>
          reject(transaction.error ?? new Error("Watchlist cache transaction failed."));
      })
  );
}

function readLocalStorage(): WatchlistRecord[] {
  const serialized = localStorage.getItem(LOCAL_STORAGE_KEY);
  if (!serialized) return [];
  const parsed: unknown = JSON.parse(serialized);
  if (!Array.isArray(parsed)) {
    throw new Error("The LocalStorage watchlist cache has an invalid shape.");
  }
  return parsed.map((record) => WatchlistRecordSchema.parse(record));
}

function writeLocalStorage() {
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(Array.from(records.values())));
}

async function getCachedRecords(): Promise<WatchlistRecord[]> {
  const cached = new Map<string, WatchlistRecord>();
  readLocalStorage().forEach((record) => cached.set(record.actorId, record));
  const persisted = await transact<WatchlistRecord[]>(
    [RECORD_STORE],
    "readonly",
    (transaction) => transaction.objectStore(RECORD_STORE).getAll()
  );
  persisted.forEach((record) => {
    const parsed = WatchlistRecordSchema.parse(record);
    const current = cached.get(parsed.actorId);
    cached.set(
      parsed.actorId,
      current ? mergeWatchlistRecords(current, parsed) : parsed
    );
  });
  return Array.from(cached.values());
}

async function persistRecords(items: WatchlistRecord[]) {
  await transact([RECORD_STORE], "readwrite", (transaction) => {
    const store = transaction.objectStore(RECORD_STORE);
    items.forEach((record) => store.put(record));
    return store.getAll();
  });
  items.forEach((record) => records.set(record.actorId, record));
  writeLocalStorage();
  publish();
}

function getClientId(): string {
  let id = sessionStorage.getItem(CLIENT_ID_KEY);
  if (!id) {
    id = crypto.randomUUID();
    sessionStorage.setItem(CLIENT_ID_KEY, id);
  }
  return id;
}

async function queueChange(change: PendingChange) {
  const database = await getDatabase();
  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction([OUTBOX_STORE], "readwrite");
    const store = transaction.objectStore(OUTBOX_STORE);
    const request = store.get(change.actorId);
    request.onsuccess = () => {
      const existing = request.result as PendingChange | undefined;
      store.put({
        ...change,
        record: existing
          ? mergeWatchlistRecords(existing.record, change.record)
          : change.record,
        before: existing ? existing.before : change.before,
      });
    };
    transaction.oncomplete = () => resolve();
    transaction.onerror = () =>
      reject(transaction.error ?? new Error("Could not queue the watchlist update."));
    transaction.onabort = () =>
      reject(transaction.error ?? new Error("Could not queue the watchlist update."));
  });
}

async function getOutbox(): Promise<PendingChange[]> {
  return transact<PendingChange[]>(
    [OUTBOX_STORE],
    "readonly",
    (transaction) => transaction.objectStore(OUTBOX_STORE).getAll()
  );
}

async function clearSentChanges(changes: PendingChange[]) {
  await getDatabase().then(
    (database) =>
      new Promise<void>((resolve, reject) => {
        const transaction = database.transaction([OUTBOX_STORE], "readwrite");
        const store = transaction.objectStore(OUTBOX_STORE);
        changes.forEach((sent) => {
          const request = store.get(sent.actorId);
          request.onsuccess = () => {
            const current = request.result as PendingChange | undefined;
            if (
              current &&
              current.record.clientId === sent.record.clientId &&
              current.record.updatedAt === sent.record.updatedAt
            ) {
              store.delete(sent.actorId);
            }
          };
        });
        transaction.oncomplete = () => resolve();
        transaction.onerror = () =>
          reject(transaction.error ?? new Error("Could not clear synced updates."));
      })
  );
}

async function rollbackChanges(changes: PendingChange[]) {
  const outbox = await getOutbox();
  const applicable = changes.filter((sent) =>
    outbox.some(
      (current) =>
        current.actorId === sent.actorId &&
        current.record.clientId === sent.record.clientId &&
        current.record.updatedAt === sent.record.updatedAt
    )
  );
  if (applicable.length === 0) return;

  const rollback: WatchlistRecord[] = [];
  for (const change of applicable) {
    if (change.before) rollback.push(change.before);
    else records.delete(change.actorId);
  }
  if (rollback.length > 0) await persistRecords(rollback);
  const toDelete = applicable.map((change) => change.actorId);
  await getDatabase().then(
    (database) =>
      new Promise<void>((resolve, reject) => {
        const transaction = database.transaction([RECORD_STORE, OUTBOX_STORE], "readwrite");
        toDelete.forEach((actorId) => {
          if (!rollback.some((record) => record.actorId === actorId)) {
            transaction.objectStore(RECORD_STORE).delete(actorId);
          }
          transaction.objectStore(OUTBOX_STORE).delete(actorId);
        });
        transaction.oncomplete = () => resolve();
        transaction.onerror = () =>
          reject(transaction.error ?? new Error("Could not roll back watchlist changes."));
      })
  );
  writeLocalStorage();
  publish();
  applicable.forEach((change) => {
    broadcast?.postMessage({
      type: "rollback",
      actorId: change.actorId,
      before: change.before,
    });
  });
}

async function removeLocalRecord(actorId: string) {
  await transact([RECORD_STORE], "readwrite", (transaction) =>
    transaction.objectStore(RECORD_STORE).delete(actorId)
  );
  records.delete(actorId);
  writeLocalStorage();
  publish();
}

function announce(record: WatchlistRecord) {
  broadcast?.postMessage({ type: "record", record });
}

async function flushQueue() {
  if (!navigator.onLine) return;
  const pending = await getOutbox();
  if (pending.length === 0) return;

  try {
    const response = await fetch("/api/watchlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ records: pending.map((change) => change.record) }),
    });
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as
        | { error?: string }
        | null;
      await rollbackChanges(pending);
      throw new WatchlistSyncRejectedError(
        body?.error || `Watchlist sync failed (${response.status}).`
      );
    }
    const payload: unknown = await response.json();
    const parsed = WatchlistResponseSchema.parse(payload);
    await clearSentChanges(pending);
    const reconciled = parsed.records.map((serverRecord) => {
      const local = records.get(serverRecord.actorId);
      return local ? mergeWatchlistRecords(local, serverRecord) : serverRecord;
    });
    await persistRecords(reconciled);
    reconciled.forEach(announce);
  } catch (error) {
    if (error instanceof WatchlistSyncRejectedError) throw error;
    if (!navigator.onLine) {
      throw new WatchlistOfflineError("The watchlist update is queued offline.");
    }
    if (navigator.onLine && pending.length > 0) {
      const stillPending = await getOutbox();
      const failed = pending.filter((sent) =>
        stillPending.some(
          (current) =>
            current.actorId === sent.actorId &&
            current.record.updatedAt === sent.record.updatedAt
        )
      );
      if (failed.length > 0) await rollbackChanges(failed);
    }
    throw error;
  }
}

function setupSynchronization() {
  if (!broadcast && "BroadcastChannel" in window) {
    broadcast = new BroadcastChannel("cineverse-watchlist");
    broadcast.onmessage = (event: MessageEvent<unknown>) => {
      const message = event.data as { type?: string; record?: unknown };
      if (message.type === "rollback") {
        const rollback = message as {
          actorId?: unknown;
          before?: unknown;
        };
        if (typeof rollback.actorId !== "string") return;
        const before = WatchlistRecordSchema.safeParse(rollback.before);
        const action = before.success
          ? persistRecords([before.data])
          : removeLocalRecord(rollback.actorId);
        void action.catch((error: unknown) =>
          console.error("Could not apply a cross-tab rollback.", error)
        );
        return;
      }
      if (message.type !== "record") return;
      const parsed = WatchlistRecordSchema.safeParse(message.record);
      if (!parsed.success) return;
      const existing = records.get(parsed.data.actorId);
      const merged = existing
        ? mergeWatchlistRecords(existing, parsed.data)
        : parsed.data;
      void persistRecords([merged]).catch((error: unknown) =>
        console.error("Could not apply a cross-tab watchlist update.", error)
      );
    };
  }

  if (!onlineListenerRegistered) {
    window.addEventListener("online", () => {
      void flushQueue().catch((error: unknown) =>
        reportSyncFailure(error)
      );
    });
    navigator.serviceWorker?.addEventListener("message", (event: MessageEvent) => {
      if (event.data?.type === "SYNC_WATCHLIST") {
        void flushQueue().catch((error: unknown) =>
          reportSyncFailure(error)
        );
      } else if (event.data?.type === "WATCHLIST_SYNC_COMPLETE") {
        void refreshFromIndexedDb().catch((error: unknown) =>
          reportSyncFailure(error)
        );
      }
    });
    onlineListenerRegistered = true;
  }
}

async function registerBackgroundSync() {
  if (!("serviceWorker" in navigator)) return;
  const registration = await navigator.serviceWorker.register("/watchlist-sw.js");
  const readyRegistration = await navigator.serviceWorker.ready;
  const staticUrls = performance
    .getEntriesByType("resource")
    .map((entry) => entry.name)
    .filter((name) => name.includes("/_next/static/"));
  readyRegistration.active?.postMessage({
    type: "CACHE_ASSETS",
    urls: [window.location.href, ...staticUrls],
  });
  const syncRegistration = registration as ServiceWorkerRegistration & {
    sync?: { register(tag: string): Promise<void> };
  };
  if (syncRegistration.sync) {
    try {
      await syncRegistration.sync.register("cineverse-watchlist-sync");
    } catch (error) {
      console.warn(
        "Background Sync is unavailable; online-event synchronization remains active.",
        error
      );
    }
  }
}

async function synchronizeServerSnapshot() {
  if (!navigator.onLine) return;
  const response = await fetch("/api/watchlist", { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Could not load the server watchlist (${response.status}).`);
  }
  const payload: unknown = await response.json();
  const parsed = WatchlistResponseSchema.parse(payload);
  const merged = new Map(records);
  parsed.records.forEach((remote) => {
    const local = merged.get(remote.actorId);
    merged.set(
      remote.actorId,
      local ? mergeWatchlistRecords(local, remote) : remote
    );
  });
  await persistRecords(Array.from(merged.values()));
}

async function refreshFromIndexedDb() {
  const cached = await getCachedRecords();
  const merged = new Map(records);
  cached.forEach((remote) => {
    const local = merged.get(remote.actorId);
    merged.set(
      remote.actorId,
      local ? mergeWatchlistRecords(local, remote) : remote
    );
  });
  const reconciled = Array.from(merged.values());
  await persistRecords(reconciled);
  reconciled.forEach(announce);
}

export function subscribeToWatchlist(listener: WatchlistListener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getWatchlistSnapshot() {
  return Array.from(records.values()).filter((record) => record.present);
}

export function initializeWatchlist(): Promise<void> {
  if (!initialized) {
    initialized = (async () => {
      setupSynchronization();
      try {
        await registerBackgroundSync();
      } catch (error) {
        reportSyncFailure(error);
      }
      const cached = await getCachedRecords();
      cached.forEach((record) => records.set(record.actorId, record));
      writeLocalStorage();
      publish();
      if (navigator.onLine) {
        try {
          await synchronizeServerSnapshot();
          await flushQueue();
        } catch (error) {
          reportSyncFailure(error);
        }
      }
    })();
  }
  return initialized;
}

export async function toggleWatchlist(actor: {
  id: string;
  slug: string;
  name: string;
  profileImage: string;
}): Promise<boolean> {
  const clientId = getClientId();
  const before = records.get(actor.id) ?? null;
  const clock = { ...(before?.clock ?? {}) };
  clock[clientId] = (clock[clientId] ?? 0) + 1;
  const record = WatchlistRecordSchema.parse({
    actorId: actor.id,
    slug: actor.slug,
    name: actor.name,
    profileImage: actor.profileImage,
    present: !before?.present,
    clock,
    updatedAt: new Date().toISOString(),
    clientId,
  });

  await persistRecords([record]);
  await queueChange({ actorId: actor.id, record, before });
  void registerBackgroundSync().catch(reportSyncFailure);
  announce(record);
  if (navigator.onLine) {
    try {
      await flushQueue();
    } catch (error) {
      if (error instanceof WatchlistOfflineError) return record.present;
      throw error;
    }
  }
  return record.present;
}
