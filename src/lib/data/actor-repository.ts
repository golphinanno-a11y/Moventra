import { Actor, MovieIndustry } from "@/types/actor";
import { MOCK_ACTORS } from "./mock-actors";
import { enforceActorReadPolicy } from "./actor-policy";

export interface IActorRepository {
  getAllActors(): Promise<Actor[]>;
  getActorBySlug(slug: string): Promise<Actor | null>;
  getFeaturedActors(): Promise<Actor[]>;
  getTrendingActors(): Promise<Actor[]>;
  getPopularCelebrities(): Promise<Actor[]>;
  getPopularThisWeek(): Promise<Actor[]>;
  getRecentlyAdded(): Promise<Actor[]>;
  getRecentlyUpdatedActors(): Promise<Actor[]>;
  getSimilarActors(slug: string): Promise<Actor[]>;
  searchActors(query: string): Promise<Actor[]>;
  getActorsByIndustry(industry: MovieIndustry | "All"): Promise<Actor[]>;
  getActorOfTheDay(): Promise<Actor>;
}

export class MockActorRepository implements IActorRepository {
  private actors: Actor[];

  constructor() {
    this.actors = MOCK_ACTORS.map((actor) => enforceActorReadPolicy(actor)).filter(
      (actor): actor is Actor => actor !== null
    );
  }

  async getAllActors(): Promise<Actor[]> {
    return [...this.actors];
  }

  async getActorBySlug(slug: string): Promise<Actor | null> {
    const actor = this.actors.find((a) => a.slug === slug);
    return actor ? enforceActorReadPolicy({ ...actor }) : null;
  }

  async getFeaturedActors(): Promise<Actor[]> {
    return this.actors.filter((a) => a.isFeatured);
  }

  async getTrendingActors(): Promise<Actor[]> {
    return this.actors.filter((a) => a.isTrending);
  }

  async getPopularCelebrities(): Promise<Actor[]> {
    return this.actors.slice(0, 4);
  }

  async getPopularThisWeek(): Promise<Actor[]> {
    return [...this.actors].sort(
      (a, b) => (b.viewsThisWeek || 0) - (a.viewsThisWeek || 0)
    );
  }

  async getRecentlyAdded(): Promise<Actor[]> {
    return [...this.actors].sort(
      (a, b) =>
        new Date(b.addedAt || b.updatedAt).getTime() -
        new Date(a.addedAt || a.updatedAt).getTime()
    );
  }

  async getRecentlyUpdatedActors(): Promise<Actor[]> {
    return [...this.actors].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  }

  async getSimilarActors(slug: string): Promise<Actor[]> {
    const actor = await this.getActorBySlug(slug);
    if (!actor) return [];
    return this.actors.filter((a) => actor.similarActorSlugs.includes(a.slug));
  }

  async searchActors(query: string): Promise<Actor[]> {
    const q = query.toLowerCase().trim();
    if (!q) return this.actors;

    return this.actors.filter((actor) => {
      const matchName = actor.name.toLowerCase().includes(q);
      const matchNat = actor.nationality.toLowerCase().includes(q);
      const matchInd = actor.industry.toLowerCase().includes(q);
      const matchAlt = Object.values(actor.alternateNames).some(
        (val) => val && val.toLowerCase().includes(q)
      );
      const matchCredit = actor.credits.some((c) =>
        c.title.toLowerCase().includes(q)
      );
      return matchName || matchNat || matchInd || matchAlt || matchCredit;
    });
  }

  async getActorsByIndustry(industry: MovieIndustry | "All"): Promise<Actor[]> {
    if (industry === "All") return [...this.actors];
    return this.actors.filter((a) => a.industry === industry);
  }

  async getActorOfTheDay(): Promise<Actor> {
    const today = new Date();
    const daySeed =
      today.getFullYear() * 365 +
      (today.getMonth() + 1) * 31 +
      today.getDate();
    const index = Math.abs(daySeed) % this.actors.length;
    return { ...this.actors[index] };
  }
}

interface FirestoreValue {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  arrayValue?: { values?: FirestoreValue[] };
  mapValue?: { fields?: Record<string, FirestoreValue> };
  nullValue?: null;
}

interface FirestoreDocument {
  name?: string;
  fields?: Record<string, FirestoreValue>;
}

function decodeFirestoreValue(val: FirestoreValue | undefined): unknown {
  if (!val) return undefined;
  if ("stringValue" in val) return val.stringValue;
  if ("integerValue" in val) return Number(val.integerValue);
  if ("doubleValue" in val) return Number(val.doubleValue);
  if ("booleanValue" in val) return Boolean(val.booleanValue);
  if ("nullValue" in val) return null;
  if ("arrayValue" in val) {
    return (val.arrayValue?.values || []).map((item) => decodeFirestoreValue(item));
  }
  if ("mapValue" in val) {
    const out: Record<string, unknown> = {};
    const fields = val.mapValue?.fields || {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = decodeFirestoreValue(v);
    }
    return out;
  }
  return undefined;
}

function decodeFirestoreDocument(doc: FirestoreDocument): Actor | null {
  if (!doc.fields) return null;
  const raw: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(doc.fields)) {
    raw[key] = decodeFirestoreValue(value);
  }
  return enforceActorReadPolicy(raw as unknown as Actor);
}

function base64UrlEncode(input: Uint8Array | string): string {
  const bytes =
    typeof input === "string" ? new TextEncoder().encode(input) : input;
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const normalized = pem
    .replace(/\\n/g, "\n")
    .replace(/-----BEGIN PRIVATE KEY-----/, "")
    .replace(/-----END PRIVATE KEY-----/, "")
    .replace(/\s+/g, "");
  const binary = atob(normalized);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

/**
 * Edge-compatible Firestore Actor Repository using the Firestore REST API
 * and Web Crypto RS256 service-account OAuth2 exchange (zero Node-only SDKs).
 * Safely falls back to MockActorRepository when Firestore credentials are not configured
 * or the upstream Firestore project has no actor records yet.
 */
export class FirestoreActorRepository implements IActorRepository {
  private mockFallback = new MockActorRepository();
  private projectId = process.env.FIREBASE_PROJECT_ID;
  private clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  private privateKey = process.env.FIREBASE_PRIVATE_KEY;
  private apiKey = process.env.FIREBASE_API_KEY;
  private accessTokenCache: { token: string; expiresAt: number } | null = null;

  private isConfigured(): boolean {
    return Boolean(
      this.projectId &&
        ((this.clientEmail && this.privateKey) || this.apiKey)
    );
  }

  private async getAccessToken(): Promise<string | null> {
    if (!this.clientEmail || !this.privateKey) return null;
    const now = Math.floor(Date.now() / 1000);
    if (this.accessTokenCache && this.accessTokenCache.expiresAt > now + 60) {
      return this.accessTokenCache.token;
    }

    const header = base64UrlEncode(JSON.stringify({ alg: "RS256", typ: "JWT" }));
    const claims = base64UrlEncode(
      JSON.stringify({
        iss: this.clientEmail,
        scope: "https://www.googleapis.com/auth/datastore",
        aud: "https://oauth2.googleapis.com/token",
        iat: now,
        exp: now + 3600,
      })
    );
    const signingInput = `${header}.${claims}`;

    const cryptoKey = await crypto.subtle.importKey(
      "pkcs8",
      pemToArrayBuffer(this.privateKey),
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
      false,
      ["sign"]
    );
    const signature = await crypto.subtle.sign(
      "RSASSA-PKCS1-v1_5",
      cryptoKey,
      new TextEncoder().encode(signingInput)
    );
    const jwt = `${signingInput}.${base64UrlEncode(new Uint8Array(signature))}`;

    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion: jwt,
      }),
    });
    if (!tokenRes.ok) return null;
    const tokenJson = (await tokenRes.json()) as {
      access_token?: string;
      expires_in?: number;
    };
    if (!tokenJson.access_token) return null;
    this.accessTokenCache = {
      token: tokenJson.access_token,
      expiresAt: now + (tokenJson.expires_in || 3600),
    };
    return tokenJson.access_token;
  }

  private async fetchFirestore(path: string, init?: RequestInit): Promise<Response | null> {
    if (!this.projectId) return null;
    const base = `https://firestore.googleapis.com/v1/projects/${this.projectId}/databases/(default)/documents${path}`;
    const url = this.apiKey && !this.clientEmail ? `${base}?key=${encodeURIComponent(this.apiKey)}` : base;
    const headers = new Headers(init?.headers);
    const token = await this.getAccessToken();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
    return fetch(url, {
      ...init,
      headers,
      next: { revalidate: 3600, tags: ["actors-list"] },
    });
  }

  async getAllActors(): Promise<Actor[]> {
    if (!this.isConfigured()) return this.mockFallback.getAllActors();
    try {
      const res = await this.fetchFirestore("/actors?pageSize=100");
      if (!res || !res.ok) return this.mockFallback.getAllActors();
      const payload = (await res.json()) as { documents?: FirestoreDocument[] };
      const parsed = (payload.documents || [])
        .map(decodeFirestoreDocument)
        .filter((a): a is Actor => a !== null);
      return parsed.length > 0 ? parsed : this.mockFallback.getAllActors();
    } catch {
      return this.mockFallback.getAllActors();
    }
  }

  async getActorBySlug(slug: string): Promise<Actor | null> {
    if (!this.isConfigured()) return this.mockFallback.getActorBySlug(slug);
    try {
      const res = await this.fetchFirestore(`/actors/${encodeURIComponent(slug)}`);
      if (res && res.ok) {
        const doc = (await res.json()) as FirestoreDocument;
        const decoded = decodeFirestoreDocument(doc);
        if (decoded) return decoded;
      }
      const all = await this.getAllActors();
      return all.find((a) => a.slug === slug) ?? this.mockFallback.getActorBySlug(slug);
    } catch {
      return this.mockFallback.getActorBySlug(slug);
    }
  }

  async getFeaturedActors(): Promise<Actor[]> {
    const all = await this.getAllActors();
    return all.filter((a) => a.isFeatured);
  }

  async getTrendingActors(): Promise<Actor[]> {
    const all = await this.getAllActors();
    return all.filter((a) => a.isTrending);
  }

  async getPopularCelebrities(): Promise<Actor[]> {
    const all = await this.getAllActors();
    return all.slice(0, 4);
  }

  async getPopularThisWeek(): Promise<Actor[]> {
    const all = await this.getAllActors();
    return [...all].sort(
      (a, b) => (b.viewsThisWeek || 0) - (a.viewsThisWeek || 0)
    );
  }

  async getRecentlyAdded(): Promise<Actor[]> {
    const all = await this.getAllActors();
    return [...all].sort(
      (a, b) =>
        new Date(b.addedAt || b.updatedAt).getTime() -
        new Date(a.addedAt || a.updatedAt).getTime()
    );
  }

  async getRecentlyUpdatedActors(): Promise<Actor[]> {
    const all = await this.getAllActors();
    return [...all].sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  }

  async getSimilarActors(slug: string): Promise<Actor[]> {
    const [actor, all] = await Promise.all([
      this.getActorBySlug(slug),
      this.getAllActors(),
    ]);
    if (!actor) return [];
    return all.filter((a) => actor.similarActorSlugs.includes(a.slug));
  }

  async searchActors(query: string): Promise<Actor[]> {
    const all = await this.getAllActors();
    const q = query.toLowerCase().trim();
    if (!q) return all;
    return all.filter((actor) => {
      const matchName = actor.name.toLowerCase().includes(q);
      const matchNat = actor.nationality.toLowerCase().includes(q);
      const matchInd = actor.industry.toLowerCase().includes(q);
      const matchAlt = Object.values(actor.alternateNames).some(
        (val) => val && val.toLowerCase().includes(q)
      );
      const matchCredit = actor.credits.some((c) =>
        c.title.toLowerCase().includes(q)
      );
      return matchName || matchNat || matchInd || matchAlt || matchCredit;
    });
  }

  async getActorsByIndustry(industry: MovieIndustry | "All"): Promise<Actor[]> {
    const all = await this.getAllActors();
    if (industry === "All") return all;
    return all.filter((a) => a.industry === industry);
  }

  async getActorOfTheDay(): Promise<Actor> {
    const all = await this.getAllActors();
    if (all.length === 0) return this.mockFallback.getActorOfTheDay();
    const today = new Date();
    const daySeed =
      today.getFullYear() * 365 +
      (today.getMonth() + 1) * 31 +
      today.getDate();
    const index = Math.abs(daySeed) % all.length;
    return { ...all[index] };
  }
}

let repositoryInstance: IActorRepository | null = null;

export function getActorRepository(): IActorRepository {
  if (repositoryInstance) return repositoryInstance;

  const dataSource = process.env.DATA_SOURCE || "mock";
  if (dataSource === "firestore") {
    repositoryInstance = new FirestoreActorRepository();
  } else {
    repositoryInstance = new MockActorRepository();
  }
  return repositoryInstance;
}
