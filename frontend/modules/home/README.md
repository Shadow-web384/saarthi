# HOME MODULE - Isolated

> **Purpose:** Landing page with Voyage Ocean, fully independent from auth & dashboard

## Location
- **Main component:** `app/modules/home/HomePage.tsx` (COPY of original home page)
- **Components:** `app/modules/home/components/`
  - `voyage/VoyageHero.tsx` - Hero with ocean canvas
  - `voyage/voyage-core.js` - 40KB ocean engine (6 wave layers, foam, smoke, wake)
  - `voyage/voyage-hero.css` - Hero styles
  - `Footer.tsx` - Dark footer 4 columns
  - `Brand.tsx` - Saarthi logo
  - `CustomCursor.tsx` - Dot + ring cursor (copy)
  - `PageTransition.tsx` - Page transitions (copy)
- **Original backup:** removed in cleanup (was `OriginalHomePage_Backup.tsx` — no longer needed)
- **Routes:**
  - `/` → thin wrapper importing HomePage (production)
  - `/home-isolated` → isolated preview with WIP modal for cross-module nav

## What it contains (functional up until sign-in)
- **VoyageBackground** - Canvas ocean #dbe9f3, cargo ship Paradip→Vizag, scroll-driven dawn→monsoon→night
- **VoyageHero** - Eyebrow, title FROM CARGO TO CHARTER, description, trust strip, waypoints rail (6), ticker (PDP→CJK $9.85), telemetry (LAT, LON, DRAFT, SEA STATE, SOG, HDG, BDI)
- **Header** - Transparent nav, no white box, 4 links (Platform, How It Works, Intelligence, Live Demo), Sign In + Get Started buttons
- **Platform Capabilities** - 5 cards (Freight Intelligence, Vessel Analytics, Port Operations, Weather & Risk, Market Economics) with → buttons
- **Vessel Intelligence** - 400vh pinned vertical scroll through Handysize (20k-35k), Supramax (50k-60k), Panamax (65k-80k), Capesize (150k-180k) - must scroll all before Intelligence section
- **Workflow** - 5 steps with pipe fill animation (Cargo Requirements → Contract Execution)
- **Intelligence Pipeline** - 10 cards (Data Integration → Operations Dashboard)
- **CTA** - Intelligence for Every Voyage, Launch Platform + Sign In
- **Footer** - Dark 4 columns, tagline, ©2026, operational status

## Functions & Buttons
- `scrollToId(id)` - Smooth scroll to section (platform, vessels, workflow, demo)
- `handleLaunch()` - Checks localStorage `freightiq_user` + `freightiq_remember`, if not logged → goes to /login (auth module), else /dashboard (dashboard module)
- `handleCapability(cap)` - Same auth check, then maps capability to dashboard route
- All nav links - Scroll within home, no cross-module
- **Sign In** button - Goes to auth module (`/login`)
- **Get Started / Launch Platform** - Goes to auth if not logged, else dashboard
- Capability → buttons - Go to dashboard sub-routes (requires auth)

## Connections to Other Modules
| Button/Function | Source | Target | What Happens |
|----------------|--------|--------|--------------|
| Sign In (header) | Home | Auth (`/login`) | In normal mode: navigates to login. In isolated mode OR if auth in-progress: shows WIP modal "Auth module in progress" |
| Get Started | Home | Auth or Dashboard | Checks localStorage, if no user → auth, else dashboard. Shows WIP if target in-progress |
| Launch Platform (CTA) | Home | Auth/Dashboard | Same as Get Started |
| Capability cards → | Home | Dashboard (various) | Requires auth, maps to /dashboard, /dashboard/routes, /dashboard/ports, /dashboard/risk-center, /dashboard/what-if. Shows WIP if dashboard in-progress |
| Footer Live Demo | Home | Dashboard | Goes to /dashboard, shows WIP if dashboard in-progress |
| Footer Port Intelligence etc | Home | Dashboard sub-pages | Goes to /dashboard/ports etc, WIP if needed |

## How to Edit Without Breaking Others
1. **Edit ONLY files in `app/modules/home/`**
2. **Never import from `../auth` or `../dashboard`** - use WIP modal pattern for cross-module
3. **To test isolated:** Visit `/home-isolated` - it shows yellow banner "HOME MODULE ISOLATED PREVIEW" and cross-module clicks show WIP modal
4. **To change status:** Edit `app/modules/shared/ModuleStatus.ts` - set `home: 'in-progress'` when editing, then other modules will show WIP when trying to access home
5. **Styles:** All home styles are inline in HomePage.tsx via `<style dangerouslySetInnerHTML>` - editing this won't affect dashboard (dashboard uses different styles)
6. **Ocean:** Edit `components/voyage/voyage-core.js` for wave behavior - only affects home

## Dependencies
- `framer-motion` (not used in home directly, but in WIP modal)
- Local Inter font file (`frontend/fonts`) via `next/font/local` (via root layout)
- No backend calls - purely static + canvas

## What Happens When It Needs Other Modules
- When button needs auth/dashboard, it calls `handleNavigation(target, path)`
- `handleNavigation` checks `MODULE_STATUS[target]` and `isolated` flag
- If `isolated=true` OR `MODULE_STATUS[target] !== 'ready'` → shows `WIPModal` with message "Module in progress"
- WIP modal has 2 options: Stay in home, or Go anyway (forces navigation)
- This prevents breaking other modules during edits

## Checklist for Home Edits
- [ ] Edit `HomePage.tsx` only
- [ ] Test in `/home-isolated` first
- [ ] Test scroll: vessel 400vh pinned must go through all 4 vessels before workflow
- [ ] Test ocean: ship visible at top without scroll, waves waving naturally
- [ ] Test header: transparent, no white box, navlinks work
- [ ] Test footer: 4 columns, ©2026, operational status
- [ ] Test cross-module: Sign In → should show WIP in isolated mode, navigate in normal mode
- [ ] Build: `npm run build` must pass (no hydration error - uses dangerouslySetInnerHTML)
