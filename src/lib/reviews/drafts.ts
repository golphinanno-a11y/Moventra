export interface ReviewDraft {
  movieSlug: string;
  authorName: string;
  content: string;
  rating: number;
  updatedAt: string;
}

export interface PendingReview {
  movieSlug: string;
  authorName: string;
  content: string;
  rating: number;
  idempotencyKey: string;
}

const DATABASE_NAME = "cineverse-reviews";
const DATABASE_VERSION = 1;

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains("drafts")) {
        database.createObjectStore("drafts", { keyPath: "movieSlug" });
      }
      if (!database.objectStoreNames.contains("outbox")) {
        database.createObjectStore("outbox", { keyPath: "idempotencyKey" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Could not open the review draft database."));
  });
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Review draft storage failed."));
  });
}

export async function loadReviewDraft(movieSlug: string): Promise<ReviewDraft | null> {
  const database = await openDatabase();
  return (await requestResult(
    database.transaction("drafts", "readonly").objectStore("drafts").get(movieSlug)
  )) as ReviewDraft | null;
}

export async function saveReviewDraft(draft: ReviewDraft): Promise<void> {
  const database = await openDatabase();
  await requestResult(database.transaction("drafts", "readwrite").objectStore("drafts").put(draft));
}

export async function removeReviewDraft(movieSlug: string): Promise<void> {
  const database = await openDatabase();
  await requestResult(
    database.transaction("drafts", "readwrite").objectStore("drafts").delete(movieSlug)
  );
}

export async function queueReviewDraft(review: PendingReview): Promise<void> {
  const database = await openDatabase();
  await requestResult(
    database.transaction("outbox", "readwrite").objectStore("outbox").put(review)
  );
}

export async function readPendingReviews(): Promise<PendingReview[]> {
  const database = await openDatabase();
  return (await requestResult(
    database.transaction("outbox", "readonly").objectStore("outbox").getAll()
  )) as PendingReview[];
}

export async function removePendingReview(idempotencyKey: string): Promise<void> {
  const database = await openDatabase();
  await requestResult(
    database.transaction("outbox", "readwrite").objectStore("outbox").delete(idempotencyKey)
  );
}
