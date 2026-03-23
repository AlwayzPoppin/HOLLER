# HOLLER — Local Gig Marketplace

## Overview
Holler is a hyperlocal gig marketplace app built for Fayetteville, NC with plans to scale nationally. It connects people who need help with local tasks (lawn care, handyman, moving, pet care, rides) to nearby helpers who get paid to do them. The tagline is **"Just holler."**

**Key Differentiator:** Holler does NOT compete with Instacart, Uber, or DoorDash. It focuses on the local, physical tasks that national apps don't cover — mowing lawns, mounting TVs, walking dogs, giving rides to Fort Liberty.

## Tech Stack
- **Frontend:** Angular 21 (standalone components, Signals, SSR)
- **Styling:** Tailwind CSS 4
- **Backend:** Express 5.1.0 (integrated via Angular SSR in `server.ts`)
- **Auth:** Firebase Authentication (Google Sign-In + Email/Password)
- **Chat:** Firestore real-time (per-task chat between poster and claimer)
- **Payments:** Stripe Checkout + Webhooks
- **Map:** Leaflet with marker clustering
- **AI:** Gemini API (server-side) for grocery list generation (de-emphasized feature)
- **Push:** FCM service worker foundation (not fully wired)
- **Data:** Currently `db.json` file — Firestore migration planned

## Project Location
```
c:\Users\wattz\favor---fayetteville-gig-app\
```
> Note: The folder still says "favor" but the app has been rebranded to **Holler**.

## Core User Flow
```
Poster creates task → Task appears on Discover page →
Helper claims task → Real-time chat opens →
Helper checks in → Helper completes task →
Poster pays via Stripe → Both can rate each other
```

## Terminology (Post-Rebrand)
| Old Term | New Term |
|----------|----------|
| Favor | Task |
| Asker | Poster |
| Doer | Helper / Claimer |
| Request a Favor | Post a Task |
| Claim Favor | Claim Task |
| My Favors | My Tasks |

## Key Files
| File | Purpose |
|------|---------|
| `src/server.ts` | Express backend — all API routes, Stripe, Gemini, auth middleware, seed data |
| `src/app/app.html` | App shell — header (Holler branding), bottom nav, auth wrapper |
| `src/app/app.routes.ts` | All routes: login, dashboard, map, request, my-tasks, feedback, detail |
| `src/app/components/dashboard/dashboard.ts` | Main "Discover" page — task cards, category filters, claim buttons |
| `src/app/components/request-form/request-form.ts` | Post a Task form — title, description, category, pay, neighborhood |
| `src/app/components/my-favors/my-favors.ts` | My Tasks page — active/completed tabs, status actions, rating UI |
| `src/app/components/favor-detail/favor-detail.ts` | Task detail — status stepper, action buttons, chat, activity log |
| `src/app/components/login/login.ts` | Login page — Google + email/password auth |
| `src/app/components/feedback/feedback.ts` | Suggestions page — feature ideas, category requests, bug reports |
| `src/app/components/map-view/map-view.ts` | Leaflet map — task markers by neighborhood |
| `src/app/services/auth.service.ts` | Firebase Auth wrapper (signals-based) |
| `src/app/services/api.service.ts` | HTTP client for all backend API calls |
| `src/app/services/chat.service.ts` | Firestore real-time chat |
| `src/app/services/payment.service.ts` | Stripe Checkout session creation |
| `src/app/services/grocery.service.ts` | Open Food Facts search + Gemini AI list generation |
| `src/app/constants/neighborhoods.ts` | Fayetteville neighborhood → lat/lng mapping |
| `src/app/models/favor.model.ts` | TypeScript interfaces for Task, User, StatusUpdate |

## Task Categories (Ordered by Priority)
1. 🏡 Lawn Care
2. 🔧 Handyman
3. 📦 Moving Help
4. 🐕 Pet Care
5. 🚗 Rides
6. 📋 Errands
7. 🛒 Shopping (de-emphasized — competes with Instacart/Spark)
8. Other

## Task Lifecycle States
```
Created → Open → Claimed → Check-in → Completed → Paid
                                                  ↳ Cancelled (at any point by poster)
                         ↳ Open (unclaim by helper)
```

## Security Features
- **JWT Enforcement:** All write API routes require valid Firebase Bearer token (enforced, not optional)
- **Self-Claim Prevention:** Server rejects with 403 if poster tries to claim their own task
- **Atomic Claiming:** `claimLocks` Set prevents race condition double-claims (returns 409)
- **Server-side State Machine:** Only valid status transitions are allowed
- **Stripe Webhooks:** Payment confirmation via `checkout.session.completed` event (not client-side spoofable)
- **Server-side AI:** Gemini API key stays on the server, never exposed to browser

## Known Limitations / Tech Debt
- **db.json persistence:** No real database yet — Firestore migration is planned
- **Hardcoded neighborhoods:** Limited to Fayetteville neighborhoods in `neighborhoods.ts`
- **No background checks:** Planned via Checkr (helper-pays model)
- **No image uploads:** No proof-of-completion photos yet
- **No dispute resolution:** No report/block system yet
- **Dashboard polling:** 30s interval — should migrate to Firestore real-time listeners
- **FCM not fully wired:** Service worker exists but push notifications not end-to-end

## Environment Variables
- `GEMINI_API_KEY` — Used server-side for AI grocery list generation
- `STRIPE_SECRET_KEY` — Stripe API key for Checkout sessions
- Firebase config is in `src/environments/environment.ts`

## Deployment
- **Target:** Firebase Hosting (free tier)
- **Build:** `npx ng build` → outputs to `dist/app/`
- **Dev:** `npx ng serve` → http://localhost:4200
- **SSR:** `node dist/app/server/server.mjs`

## Business Context
- **Owner:** Michael Watkins (nexgensynapse@gmail.com)
- **Launch Market:** Fayetteville, NC (Haymount, Westover, Terry Sanford, Cape Fear, etc.)
- **Revenue Model:** Stripe payment processing fees + potential platform fee
- **Competitive Position:** No direct local competitor — TaskRabbit not active in Fayetteville
- **Growth Plan:** Start Fayetteville → expand to other NC cities → national
