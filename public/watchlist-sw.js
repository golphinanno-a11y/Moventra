const DATABASE_NAME = "cineverse-watchlist";
const DATABASE_VERSION = 1;
const RECORD_STORE = "records";
const OUTBOX_STORE = "outbox";
const REVIEW_DATABASE_NAME = "cineverse-reviews";
const PAGE_CACHE = "cineverse-pages-v1";

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      await self.clients.claim();
      const clients = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      const cache = await caches.open(PAGE_CACHE);
      await Promise.allSettled(
        clients.map((client) => (client.url ? cache.add(client.url) : Promise.resolve()))
      );
    })()
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "CACHE_ASSETS" && Array.isArray(event.data.urls)) {
    event.waitUntil(
      caches.open(PAGE_CACHE).then((cache) =>
        Promise.allSettled(
          event.data.urls
            .filter((u) => typeof u === "string" && u.startsWith(self.location.origin))
            .map((u) => cache.add(u))
        )
      )
    );
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate" || url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            event.waitUntil(
              caches.open(PAGE_CACHE).then((cache) => cache.put(request, copy))
            );
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          throw new Error("Offline and no cached page available.");
        })
    );
  }
});

function openDatabase() {
  return new Promise((resolve, reject) => {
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
      reject(request.error || new Error("Could not open the watchlist cache."));
  });
}

function readAll(database, storeName) {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction([storeName], "readonly");
    const request = transaction.objectStore(storeName).getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error || new Error("Could not read the watchlist cache."));
  });
}

function mergeRecords(left, right) {
  const keys = Array.from(
    new Set([...Object.keys(left.clock), ...Object.keys(right.clock)])
  );
  const clock = Object.fromEntries(
    keys.map((key) => [
      key,
      Math.max(left.clock[key] || 0, right.clock[key] || 0),
    ])
  );
  const leftDominates =
    keys.every((key) => (left.clock[key] || 0) >= (right.clock[key] || 0)) &&
    keys.some((key) => (left.clock[key] || 0) > (right.clock[key] || 0));
  const rightDominates =
    keys.every((key) => (right.clock[key] || 0) >= (left.clock[key] || 0)) &&
    keys.some((key) => (right.clock[key] || 0) > (left.clock[key] || 0));

  let winner = left;
  if (rightDominates) {
    winner = right;
  } else if (!leftDominates) {
    const difference =
      Date.parse(left.updatedAt) - Date.parse(right.updatedAt);
    if (difference < 0 || (difference === 0 && right.clientId > left.clientId)) {
      winner = right;
    }
  }
  return { ...winner, clock };
}

async function syncWatchlist() {
  const database = await openDatabase();
  const pending = await readAll(database, OUTBOX_STORE);
  if (pending.length === 0) return;

  const response = await fetch("/api/watchlist", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ records: pending.map((change) => change.record) }),
  });
  if (!response.ok) {
    throw new Error(`Watchlist background sync failed (${response.status}).`);
  }
  const payload = await response.json();
  if (!Array.isArray(payload.records)) {
    throw new Error("The watchlist server returned an invalid response.");
  }

  const cached = await readAll(database, RECORD_STORE);
  const merged = new Map(cached.map((record) => [record.actorId, record]));
  payload.records.forEach((remote) => {
    const local = merged.get(remote.actorId);
    merged.set(
      remote.actorId,
      local ? mergeRecords(local, remote) : remote
    );
  });

  await new Promise((resolve, reject) => {
    const transaction = database.transaction(
      [RECORD_STORE, OUTBOX_STORE],
      "readwrite"
    );
    const recordStore = transaction.objectStore(RECORD_STORE);
    const outboxStore = transaction.objectStore(OUTBOX_STORE);
    merged.forEach((record) => recordStore.put(record));
    pending.forEach((sent) => {
      const request = outboxStore.get(sent.actorId);
      request.onsuccess = () => {
        const current = request.result;
        if (
          current &&
          current.record.clientId === sent.record.clientId &&
          current.record.updatedAt === sent.record.updatedAt
        ) {
          outboxStore.delete(sent.actorId);
        }
      };
    });
    transaction.oncomplete = () => resolve();
    transaction.onerror = () =>
      reject(transaction.error || new Error("Could not persist synced records."));
    transaction.onabort = () =>
      reject(transaction.error || new Error("Could not persist synced records."));
  });

  const clients = await self.clients.matchAll({
    type: "window",
    includeUncontrolled: true,
  });
  clients.forEach((client) =>
    client.postMessage({ type: "WATCHLIST_SYNC_COMPLETE" })
  );
}

self.addEventListener("sync", (event) => {
  if (event.tag === "cineverse-watchlist-sync") {
    event.waitUntil(syncWatchlist());
  } else if (event.tag === "cineverse-reviews-sync") {
    event.waitUntil(syncReviewOutbox());
  }
});

function openReviewDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(REVIEW_DATABASE_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains("drafts")) {
        request.result.createObjectStore("drafts", { keyPath: "movieSlug" });
      }
      if (!request.result.objectStoreNames.contains("outbox")) {
        request.result.createObjectStore("outbox", { keyPath: "idempotencyKey" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Could not open review drafts."));
  });
}

async function syncReviewOutbox() {
  const database = await openReviewDatabase();
  const pending = await readAll(database, "outbox");
  for (const change of pending) {
    const payloadBody = change.review ?? {
      content: change.content,
      rating: change.rating,
      authorName: change.authorName,
    };
    const response = await fetch(`/api/movies/${encodeURIComponent(change.movieSlug)}/reviews`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": change.idempotencyKey,
      },
      body: JSON.stringify(payloadBody),
    });
    if (response.status === 401) {
      throw new Error("Sign in again before syncing pending reviews.");
    }
    if (!response.ok) throw new Error(`Review background sync failed (${response.status}).`);
    const payload = await response.json();
    await new Promise((resolve, reject) => {
      const transaction = database.transaction(["outbox"], "readwrite");
      transaction.objectStore("outbox").delete(change.idempotencyKey);
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error || new Error("Could not clear synced review."));
    });
    const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    clients.forEach((client) =>
      client.postMessage({
        type: "REVIEW_SYNC_COMPLETE",
        movieSlug: change.movieSlug,
        idempotencyKey: change.idempotencyKey,
        review: payload.review,
      })
    );
  }
}
