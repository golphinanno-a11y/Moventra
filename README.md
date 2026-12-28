# Moventra – Advanced Actor Profile & Filmography Explorer

Moventra is a modern, responsive, production-ready cinema personality platform built with **Next.js 14 App Router, React Server Components (RSC), TypeScript, and Tailwind CSS**.

The platform provides comprehensive actor biographies, interactive filmographies with TanStack Virtual list virtualization, awards timelines, official social links, similar talent recommendations, and full multi-lingual support (**English, தமிழ் - Tamil, and हिन्दी - Hindi**).

---

## 🌟 Key Features

### 1. Hybrid Server and Client Architecture (RSC)
- **Server Components (RSC)**: Handle core actor profile information, biographies, career stats, SEO meta tags, and structured JSON-LD data with zero unnecessary JavaScript delivered to the client.
- **Client Components**: Power interactive filmography faceted filtering, search, sorting, TanStack list virtualization, and language switching.

### 2. Interactive Filmography Explorer (TanStack Virtual)
- **Multi-faceted Filtering**: Simultaneously filter by:
  - Film title search with instant query matching
  - Genre (Action, Sci-Fi, Drama, Thriller, Biography, etc.)
  - Role Type (Lead, Supporting, Cameo)
  - Audio Language (English, Tamil, Hindi, Telugu, etc.)
  - Release Decade / Year (2020s, 2010s, 2000s, 1990s, Classic)
- **Sorting**: Newest First, Oldest First, Highest Rated, Title (A-Z).
- **Dual View Modes**:
  - Responsive Cinematic Card Grid
  - Virtualized List View powered by `@tanstack/react-virtual` for ultra-smooth 60fps scrolling with large filmographies.
- **Movie Detail Modal**: Click any card to inspect full details, director, box office gross, and localized synopsis.
- **Movie Details Page**: Open the full movie page from a filmography detail modal for an animated, keyboard-accessible gallery, cast, and audience reviews.

### 2.1 Progressive Movie Details
- Movie core details stream with independently suspended cast and review server components.
- The optional `TMDB_API_KEY` enriches the local film catalog; static catalog placeholders remain available when TMDB is unconfigured or unavailable.
- Identical upstream requests are coalesced, ETags are conditionally revalidated, and provider failures use a jittered exponential circuit breaker.
- The movie API returns `Cache-Control` and ETag headers; adjacent catalog titles are prefetched on hover and keyboard focus.
- The carousel supports autoplay controls, reduced-motion preferences, swipe/inertial dragging, roving tabs, and a focus-trapped trailer dialog.
- A Content Security Policy explicitly allows the movie image and YouTube embed hosts. Playwright covers keyboard, dialog, and cache behavior.

### 3. Next.js Parallel Routes (`@awards`, `@social`, `@similar`)
The dynamic actor profile route `/[locale]/actors/[slug]` leverages Next.js parallel route slots:
- `@awards`: Independently loaded awards & nominations timeline with Won/Nominated filtering.
- `@social`: Verified industry profiles (IMDb, Wikipedia, X/Twitter, Instagram).
- `@similar`: Recommended collaborating and similar style actors.
- Each parallel slot features its own **independent loading skeleton, error boundary, and fallback defaults**.

### 4. Incremental Static Regeneration (ISR) & On-Demand Revalidation
- Configured with `revalidate = 3600` for background revalidation.
- **Secure On-Demand Endpoint**: `POST /api/revalidate?secret=...&slug=...` allows instant cache purges and updates without requiring redeployment.
- **Interactive UI Trigger**: Click the **"Revalidate Profile"** button in the profile header to witness real-time on-demand cache revalidation with visual feedback!

### 5. Edge Runtime & Anti-Tamper Image Delivery
- Edge-compatible HMAC-SHA256 signature generator (`src/lib/images/signed-url.ts`) using the standard Web Crypto API.
- Protects image requests against URL parameter tampering and hotlinking.
- LCP image prioritized using Next.js `<Image priority>` with responsive `sizes` and automatic AVIF/WebP format negotiation.

### 6. Internationalization (`next-intl`)
- Full support for **English (`en`)**, **Tamil (`ta` - தமிழ்)**, and **Hindi (`hi` - हिन्दी)**.
- Preserves native script names (e.g. கமல்ஹாசன், शाहरुख़ ख़ान, சிலியன் மர்பி, ज़ेंडया) alongside original Romanized text.
- Locale switcher in the navigation bar updates routes dynamically (`/en/actors/...`, `/ta/actors/...`, `/hi/actors/...`).

### 7. SEO & Schema.org Person JSON-LD
- Fully compliant `Schema.org/Person` JSON-LD structured data embedded safely.
- Dynamic OpenGraph and Twitter cards generated via `generateMetadata`.
- Multi-lingual alternate links (`hreflang`) and canonical URLs.

### 8. Dual Data Layer Architecture
- Abstract repository interface `IActorRepository` in `src/lib/data/actor-repository.ts`.
- **Option A**: Mock API Provider (Default, ultra-fast, zero external dependency).
- **Option B**: Firebase Firestore Provider with granular security rules in `firestore.rules`.

### 9. Offline-First Watchlist
- Actor profiles have an animated, accessible **Add to Watchlist** toggle.
- Updates persist optimistically to LocalStorage and IndexedDB, replay through a queued API sync when connectivity returns, and propagate to open tabs with `BroadcastChannel`.
- A service worker requests queued synchronization through the Background Sync API where supported.
- The mock `/api/watchlist` server validates updates with Zod and merges vector clocks, using last-write-wins for concurrent edits.
- Run the Playwright coverage with `npm run test:e2e` (install the Playwright browser once with `npx playwright install chromium`).

### 10. Reviews, Movie Search, and Themes
- Review routes validate requests with Zod, require a signed reviewer session for mutations, and support idempotent writes, revision history, soft-delete/undo, voting, moderation flags, cursor pagination, and SSE updates.
- Review drafts and offline submissions are stored in IndexedDB and queued for Background Sync where supported.
- Movie search uses the TMDb/OMDb provider abstraction, cursor pagination, TanStack Query caching/prefetch, and retry/circuit-breaker fallbacks to the local catalog.
- Theme preference is server-seeded from a cookie and reconciled with LocalStorage; authenticated users can sync preferences to Upstash.
- Set `REVIEW_SESSION_SECRET` and either `REVIEW_ACCESS_TOKEN` or `REVIEW_USERS_JSON` to enable reviewer sign-in. `TMDB_API_KEY` and `OMDB_API_KEY` are optional.
- Configure both `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` for shared durable review snapshots and user preferences. Without them, review data, preferences, rate limits, and SSE fan-out are process-local and are not durable or shared across server instances.
- `npm run test:e2e` covers review flows, themes, movie-provider retry behavior, accessibility, and watchlist behavior. Web Vitals are reported, but the TTI-under-2-seconds and 100-review no-jank targets have not been benchmarked.

---

## 🛠️ Technology Stack

- **Framework**: [Next.js 14 (App Router)](https://nextjs.org/)
- **UI Library**: [React 18](https://react.dev/)
- **Styling**: [Tailwind CSS 3](https://tailwindcss.com/)
- **Icons**: [Lucide React](https://lucide.dev/)
- **Motion**: [Framer Motion](https://www.framer.com/motion/)
- **Virtualization**: [@tanstack/react-virtual](https://tanstack.com/virtual/v3)
- **Internationalization**: [next-intl](https://next-intl.dev/)
- **Type Checking**: [TypeScript 5](https://www.typescriptlang.org/)

---

## 📁 Project Structure

```
project 1/
├── firestore.rules                  # Firebase Firestore security rules & schema validation
├── LIGHTHOUSE_REPORT.md             # Performance audit and Core Web Vitals report
├── next.config.mjs                  # Next.js & next-intl configuration
├── package.json                     # Project scripts and dependencies
├── tailwind.config.ts               # Cinematic dark palette, glows, animations
├── tsconfig.json                    # TypeScript compiler options
├── .env.example                     # Environment variables template
├── .env.local                       # Local environment variables
└── src/
    ├── app/
    │   ├── api/
    │   │   ├── revalidate/route.ts  # Secure ISR on-demand revalidation endpoint
    │   │   └── search/route.ts      # Fast autocomplete search endpoint
    │   │   └── movies/[slug]/route.ts # Movie API with ETag validation
    │   ├── [locale]/
    │   │   ├── layout.tsx           # Locale layout with next-intl provider & Navbar/Footer
    │   │   ├── page.tsx             # Cinematic Homepage
    │   │   ├── not-found.tsx        # 404 Error Page
    │   │   ├── error.tsx            # Global Error Boundary
    │   │   ├── loading.tsx          # Streaming skeleton loading state
    │   │   └── actors/
    │   │       ├── page.tsx         # Actors Directory
    │   │       └── [slug]/
    │   │           ├── layout.tsx   # Parallel routes layout
    │   │           ├── page.tsx     # Dynamic Actor Profile Server Component
    │   │           ├── @awards/     # Parallel Route Slot for Awards Timeline
    │   │           ├── @social/     # Parallel Route Slot for Official Social Channels
    │   │           └── @similar/    # Parallel Route Slot for Similar Actors
    │   │   └── movies/[slug]/      # Streaming movie detail page
    │   ├── globals.css              # Custom cinema scrollbar & base styles
    │   └── layout.tsx               # Root HTML wrapper
    ├── components/
    │   ├── actor/                   # ActorHeader, ActorOverview, AwardsTimeline, etc.
    │   ├── common/                  # Navbar, Footer, GlobalSearch, LanguageSelector
    │   ├── filmography/             # FilmographyExplorer (TanStack Virtualized)
    │   ├── home/                    # HeroBanner, ActorCard, RecentlyViewed
    │   └── seo/                     # ActorJsonLd structured data component
    ├── i18n/                        # next-intl routing, navigation, and request handlers
    ├── lib/
    │   ├── data/                    # IActorRepository, MockActorRepository, Firestore
    │   └── images/                  # Edge HMAC URL signing & verification
    ├── messages/                    # en.json, ta.json, hi.json translations
    └── types/                       # TypeScript interfaces (Actor, MovieCredit, Award)
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18.17+ or 20+
- npm, pnpm, or yarn

### 1. Installation
Clone the repository and install dependencies:
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```

Default settings in `.env.local`:
```env
DATA_SOURCE=mock
REVALIDATION_SECRET=cineverse_super_secret_token_2026
IMAGE_SIGNING_SECRET=cineverse_edge_secure_hmac_secret_2026
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

### 3. Run in Development Mode
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 4. Build for Production
```bash
npm run build
npm run start
```

---

## 🔒 Testing On-Demand ISR Revalidation

To test on-demand cache revalidation via HTTP `POST`:

### Authorized Revalidation Request:
```bash
curl -X POST "http://localhost:3000/api/revalidate?secret=cineverse_super_secret_token_2026&slug=cillian-murphy"
```

**Expected Response (200 OK):**
```json
{
  "revalidated": true,
  "slug": "cillian-murphy",
  "revalidatedPaths": [
    "/en/actors/cillian-murphy",
    "/ta/actors/cillian-murphy",
    "/hi/actors/cillian-murphy"
  ],
  "revalidatedTag": "actor-cillian-murphy",
  "timestamp": "2026-10-31T09:08:08.224Z"
}
```

### Unauthorized Request (Protection Verification):
```bash
curl -X POST "http://localhost:3000/api/revalidate?secret=invalid_token"
```

**Expected Response (401 Unauthorized):**
```json
{
  "revalidated": false,
  "error": "Unauthorized",
  "message": "Invalid or missing revalidation secret token"
}
```

---

## 🌍 Supported Locales & Sample Actors

| Actor | Native Script | Industry | Route |
| :--- | :--- | :--- | :--- |
| **Cillian Murphy** | சிலியன் மர்பி / सिलियन मर्फी | Hollywood / Irish | `/en/actors/cillian-murphy` |
| **Kamal Haasan** | கமல்ஹாசன் / कमल हासन | Indian Cinema (Kollywood) | `/ta/actors/kamal-haasan` |
| **Shah Rukh Khan** | शाहरुख़ ख़ान / ஷாருக் கான் | Indian Cinema (Bollywood) | `/hi/actors/shah-rukh-khan` |
| **Zendaya** | ஜெண்டயா / ज़ेंडया | Hollywood | `/en/actors/zendaya` |
| **Leonardo DiCaprio** | லியோனார்டோ டிகாப்ரியோ / लियोनार्डो डिकैप्रियो | Hollywood | `/en/actors/leonardo-dicaprio` |
| **Deepika Padukone** | தீபிகா படுகோன் / दीपिका पादुकोण | Indian Cinema | `/hi/actors/deepika-padukone` |

---

## 📄 License
MIT License. Cinematic metadata, images, and trademarks belong to their respective copyright holders.
