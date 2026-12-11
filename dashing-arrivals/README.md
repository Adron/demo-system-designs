<p align="center">
  <img src="assets/logo.svg" alt="Dashing Arrivals" width="128">
</p>

<h1 align="center">Dashing Arrivals</h1>

<p align="center">
  <em>Every bus, train and ferry in the Puget Sound region, live on one map.</em>
</p>

<p align="center">
  <a href="https://dashingarrivals.com/"><img alt="Live site" src="https://img.shields.io/badge/live-dashingarrivals.com-2563eb?style=flat-square"></a>
  <a href="https://github.com/Adron/dashingarrivals"><img alt="Source" src="https://img.shields.io/badge/source-Adron%2Fdashingarrivals-0f172a?style=flat-square&logo=github&logoColor=white"></a>
  <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-1e40af?style=flat-square&logo=nextdotjs&logoColor=white">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-2563eb?style=flat-square&logo=react&logoColor=white">
  <img alt="TypeScript 5" src="https://img.shields.io/badge/TypeScript-5-1e40af?style=flat-square&logo=typescript&logoColor=white">
  <img alt="MapLibre GL 5" src="https://img.shields.io/badge/MapLibre_GL-5-2563eb?style=flat-square&logo=maplibre&logoColor=white">
  <img alt="Vercel pdx1" src="https://img.shields.io/badge/Vercel-pdx1-0f172a?style=flat-square&logo=vercel&logoColor=white">
  <img alt="Upstash Redis (optional)" src="https://img.shields.io/badge/Upstash_Redis-optional-64748b?style=flat-square&logo=redis&logoColor=white">
</p>

<p align="center">
  <img alt="#1e40af" src="https://img.shields.io/badge/%231e40af-Brand_Blue-1e40af?style=flat-square">
  <img alt="#0f172a" src="https://img.shields.io/badge/%230f172a-Midnight-0f172a?style=flat-square">
  <img alt="#2563eb" src="https://img.shields.io/badge/%232563eb-Signal_Blue-2563eb?style=flat-square">
  <img alt="#93c5fd" src="https://img.shields.io/badge/%2393c5fd-Sky-93c5fd?style=flat-square">
  <img alt="#64748b" src="https://img.shields.io/badge/%2364748b-Slate-64748b?style=flat-square">
</p>

---

## What it is

**Dashing Arrivals** is a TriMet-style live transit map for the Puget Sound region:
Seattle, Bellevue, Redmond, Tacoma, Everett, Kitsap and the ferry lanes in between.
It plots **every in-service vehicle in real time** (King County Metro, Sound
Transit, Community Transit, Pierce Transit, Kitsap Transit, Everett Transit and
Washington State Ferries) on one pannable, filterable map, and lets riders click
any stop for upcoming arrivals with real-time predictions.

**Who it's for:** riders who want to see where their bus actually is, transit fans
who like watching the whole network move, and anyone who wants one map instead of
seven agency apps.

### Key features

- **Live vehicles.** Markers glide between 5-second snapshots (eased on
  `requestAnimationFrame`) instead of jumping. Popups show route, fleet number,
  speed and heading.
- **Filters.** Toggle buses, trains and ferries, or turn single agencies on and off.
- **All-routes layer.** Every route's geometry, pre-built into one static GeoJSON
  file, drawn under the vehicles. Click a line or search for a route to highlight it
  with its stops.
- **Stop arrivals.** Viewport stops appear at zoom 14 and above. Clicking one opens a
  panel of live countdowns, marked "sched" when no real-time prediction exists,
  plus how early or late each trip is running.
- **Service alerts.** GTFS-realtime alerts from every agency, shown as a pill and
  drawer and matched to the routes and stops they affect.
- **Optional accounts.** Sign in with a Substratal Apps account (MFA supported) to
  keep a theme, **Top 5 Routes** and up to 20 saved stops across devices. Signed-out
  visitors see a **Most Popular Top 5** tallied across all accounts.
- **Light, dark and system themes**, with matching basemaps.
- **First-party analytics** at `/analytics`: page views, clicks, popular routes and
  vehicles. No third-party trackers.

### Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript 5 |
| Map | MapLibre GL 5 with OpenFreeMap vector basemaps (`liberty` light, `dark` dark) |
| Client state | Zustand 5 stores, plus polling hooks (no SSE or websockets) |
| Styling | Tailwind CSS 4, with a class-driven `dark:` variant |
| Realtime decoding | `gtfs-realtime-bindings` (protobuf) on the Node.js runtime |
| Shared state | Upstash Redis via `@upstash/redis` (optional; falls back to per-instance memory) |
| Accounts | Substratal Apps API (embedded login, per-app settings, signed webhooks) |
| Hosting | Vercel serverless functions pinned to `pdx1` (Portland) |
| Quality | Vitest 4 (17 unit-test suites), ESLint 9, `tsc --noEmit`, GitHub Actions CI |

> [!NOTE]
> **No database.** Route metadata and geometry are static JSON committed to the repo.
> Live data (vehicles, stops, arrivals, alerts) comes from public transit APIs on
> each request. The only state the app keeps itself is in HttpOnly cookies and an
> optional Redis store.

---

## 1. Component architecture

The browser only talks to its own origin. A thin layer of **route handlers**
(`app/api/**`) wraps a set of single-purpose `lib/` modules. Each module owns one
upstream: OneBusAway, WSDOT, Substratal or Redis. Two static JSON artifacts, built
ahead of time, give vehicles human-readable route labels and supply the all-routes
geometry, so neither needs a runtime fetch.

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#1e40af','primaryTextColor':'#ffffff','primaryBorderColor':'#93c5fd','lineColor':'#64748b','secondaryColor':'#2563eb','tertiaryColor':'#dbeafe','textColor':'#64748b','edgeLabelBackground':'#1e40af','clusterBkg':'#eff6ff','clusterBorder':'#2563eb','titleColor':'#1e40af'}}}%%
flowchart LR
  subgraph Browser["Browser · React 19 + MapLibre GL"]
    UI["Page UI<br/>MapView · TopBar · FilterControls<br/>ArrivalsPanel · AlertsBar · AccountControls"]
    Hooks["Polling hooks<br/>useVehicleStream 5 s<br/>useStopArrivals 20 s · useAlerts 60 s"]
    Stores["Zustand stores<br/>filters · selection · routeShapes · account"]
    Tracker["AnalyticsTracker<br/>sendBeacon"]
  end

  subgraph Handlers["Next.js route handlers · Node runtime"]
    RVeh["/api/vehicles"]
    RStops["/api/stops<br/>/api/stops/[id]/arrivals<br/>/api/routes/shape"]
    RAlerts["/api/alerts"]
    RAuth["/api/auth/*<br/>/api/account/settings"]
    RPop["/api/popular-routes"]
    RAn["/api/analytics/*"]
    RHook["/api/substratal/webhook"]
  end

  subgraph Lib["lib/ modules"]
    Cache["lib/cache<br/>memory → Redis → single-flight → last-good"]
    Snap["lib/vehicles + lib/gtfs<br/>decode protobuf · normalize"]
    Wsf["lib/wsf"]
    Oba["lib/oba<br/>OneBusAway REST client"]
    Alerts["lib/alerts<br/>60 s TTL + last-good"]
    Sess["lib/session + lib/substratal<br/>HttpOnly cookie tokens"]
    Pop["lib/popularRoutes<br/>hashed tally"]
    An["lib/analytics<br/>counters + HyperLogLog"]
    Verify["lib/webhook<br/>HMAC-SHA256"]
  end

  subgraph Static["Build-time static data"]
    RoutesJson[("data/routes.json")]
    ShapesJson[("public/data/route-shapes.json")]
  end

  subgraph External["External services"]
    OBA["OneBusAway Puget Sound<br/>GTFS-RT + REST"]
    WSDOT["WSDOT Ferries API"]
    SUB["Substratal Apps API"]
    KV[("Upstash Redis")]
    OFM["OpenFreeMap tiles"]
  end

  UI --- Hooks
  UI --- Stores
  UI -->|basemap| OFM
  Stores -->|"once, on Routes toggle"| ShapesJson
  Hooks --> RVeh & RStops & RAlerts
  Stores --> RAuth & RPop
  Tracker --> RAn

  RVeh --> Cache --> Snap
  Snap --> RoutesJson
  Snap -->|vehicle positions| OBA
  Snap --> Wsf --> WSDOT
  Cache -.->|shared snapshot| KV
  RStops --> Oba --> OBA
  RAlerts --> Alerts -->|alerts .pb| OBA
  RAuth --> Sess --> SUB
  RAuth -->|sync Top 5| Pop
  RPop --> Pop --> KV
  RAn --> An --> KV
  SUB -.->|signed webhook| RHook --> Verify
  RHook -->|access.revoked| Pop

  classDef ext fill:#f1f5f9,stroke:#64748b,color:#0f172a
  classDef data fill:#dbeafe,stroke:#1e40af,color:#0f172a
  classDef api fill:#2563eb,stroke:#0f172a,color:#ffffff
  class OBA,WSDOT,SUB,KV,OFM ext
  class RoutesJson,ShapesJson,Cache,Snap,Wsf,Oba,Alerts,Sess,Pop,An,Verify data
  class RVeh,RStops,RAlerts,RAuth,RPop,RAn,RHook api
```

**Responsibilities at a glance**

| Concern | Where | Notes |
|---|---|---|
| Vehicle snapshot | `lib/cache.ts` → `lib/vehicles.ts` | Fans out to six OBA agency feeds and WSDOT in parallel, merges them, records per-source health in `sources[]` |
| Protobuf → `Vehicle` | `lib/gtfs/decode.ts`, `lib/gtfs/normalize.ts` | Drops coordinates outside the PNW bounding box and prefixes ids with the agency (`KCM_1234`) |
| Route labels and mode | `lib/routesLookup.ts` + `data/routes.json` | Maps GTFS `route_type` to bus, train or ferry, so Link and Sounder count as trains |
| Stops, arrivals, shapes | `lib/oba.ts` | OBA `api/where` REST: `stops-for-location`, `arrivals-and-departures-for-stop`, `stops-for-route` |
| Alerts | `lib/alerts.ts`, `lib/gtfs/alerts.ts` | Keeps only active alerts and serves the last good set if every feed fails |
| Sessions | `lib/session.ts`, `lib/substratal.ts` | Tokens never reach page JavaScript. A single refresh is in flight at a time, because refresh tokens are single-use |
| Settings | `lib/accountSettings.ts` | Sanitizes and caps every write (5 routes, 20 stops), because the upstream schema can't express limits |

---

## 2. Deployment

The app runs on **Vercel's Hobby plan** with no cron and no paid features. Route
handlers are serverless functions pinned to **`pdx1`**, the closest region to
Seattle and to the OneBusAway API. Route data is a **build-time concern**: two
scripts query OneBusAway from a developer machine and commit the JSON, so
`next build` never calls an upstream feed and CI can't fail because a feed is down.

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#1e40af','primaryTextColor':'#ffffff','primaryBorderColor':'#93c5fd','lineColor':'#64748b','secondaryColor':'#2563eb','tertiaryColor':'#dbeafe','textColor':'#64748b','edgeLabelBackground':'#1e40af','clusterBkg':'#eff6ff','clusterBorder':'#2563eb','titleColor':'#1e40af'}}}%%
flowchart TB
  subgraph Dev["Developer workstation · build-time data"]
    S1["npm run routes:build<br/>scripts/build-routes.mjs"]
    S2["npm run routes:shapes<br/>scripts/build-route-shapes.mjs<br/>simplify ~8 m · content hash"]
    S1 -->|routes.json feeds| S2
  end

  subgraph GH["GitHub"]
    Repo[("Repo<br/>data/routes.json<br/>public/data/route-shapes.json<br/>data/route-shapes.meta.json")]
    CI["GitHub Actions CI<br/>lint · typecheck · test · build"]
  end

  subgraph Vercel["Vercel"]
    Build["next build<br/>no upstream calls"]
    Edge["Edge network / CDN<br/>static assets · s-maxage caching"]
    Fn["Serverless functions<br/>Node.js runtime · region pdx1"]
  end

  subgraph Client["Client"]
    Browser["Browser<br/>MapLibre map + React UI"]
  end

  subgraph Ext["External services"]
    OBA["OneBusAway Puget Sound<br/>api.pugetsound.onebusaway.org"]
    WSDOT["WSDOT Ferries<br/>vessellocations"]
    SUB["Substratal Apps API"]
    KV[("Upstash Redis<br/>Vercel Marketplace")]
    OFM["OpenFreeMap tiles"]
  end

  S1 -.->|routes-for-agency| OBA
  S2 -.->|stops-for-route polylines| OBA
  S1 & S2 -->|commit JSON| Repo
  Repo -->|push / PR| CI
  Repo -->|"main → production, PR → preview"| Build
  Build --> Edge
  Build --> Fn
  Browser -->|HTTPS| Edge
  Edge -->|cache miss| Fn
  Browser -->|basemap style + tiles| OFM
  Fn --> OBA
  Fn --> WSDOT
  Fn --> SUB
  Fn --> KV
  SUB -.->|webhooks| Fn

  classDef ext fill:#f1f5f9,stroke:#64748b,color:#0f172a
  classDef data fill:#dbeafe,stroke:#1e40af,color:#0f172a
  class OBA,WSDOT,SUB,KV,OFM ext
  class S1,S2,CI,Build,Browser data
```

**Caching tiers, from the browser in:**

| Tier | TTL | Applies to |
|---|---|---|
| Immutable static asset (`?v=<hash>`) | forever | `route-shapes.json` (~1.3 MB, 312 routes), fetched once when Routes is toggled on |
| Vercel edge `s-maxage` + `stale-while-revalidate` | 5 s / 10 s / 60 s / 1 h | vehicles / arrivals / stops / route shape |
| Per-instance memory | `CACHE_TTL_MS` (5 s), alerts 60 s, shapes 6 h | snapshot, alerts, route shapes |
| Upstash Redis (`vehicles:snapshot`) | same TTL, `SET … EX` | shared across serverless instances |
| Last-good fallback | until the next success | snapshot and alerts, when every upstream fails |

---

## 3. Core domain types

The shared vocabulary lives in `lib/types.ts`, with account types in
`lib/accountSettings.ts` and `lib/substratal.ts`, agency config in
`lib/agencies.ts`, and UI selection types in `lib/store.ts`. Every agency feed is
normalized into one `Vehicle` shape. The client never sees an agency-specific
payload.

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#dbeafe','primaryTextColor':'#0f172a','primaryBorderColor':'#1e40af','lineColor':'#2563eb','secondaryColor':'#93c5fd','tertiaryColor':'#eff6ff','textColor':'#64748b','edgeLabelBackground':'#eff6ff'}}}%%
classDiagram
  class VehicleType {
    <<enumeration>>
    bus
    train
    ferry
  }
  class VehicleSnapshot {
    +Vehicle[] vehicles
    +number updatedAt
    +SourceStatus[] sources
  }
  class SourceStatus {
    +string agency
    +boolean ok
    +number count
    +string error
  }
  class Vehicle {
    +string id
    +string agency
    +string agencyName
    +VehicleType type
    +string routeId
    +string routeShortName
    +string vehicleNumber
    +string tripId
    +number lat
    +number lon
    +number bearing
    +number speed
    +number timestamp
  }
  class AgencyConfig {
    +string code
    +string name
    +string obaId
    +VehicleType defaultType
    +boolean enabled
  }
  class RouteSummary {
    +string agency
    +string routeId
    +string shortName
    +string longName
    +VehicleType mode
    +string color
  }
  class RouteShape {
    +string routeId
    +string shortName
    +string color
    +MultiLineString path
    +Stop[] stops
  }
  class Stop {
    +string id
    +string code
    +string name
    +number lat
    +number lon
    +string direction
    +string[] routeIds
  }
  class StopArrivals {
    +string stopName
    +string stopCode
    +Arrival[] arrivals
  }
  class Arrival {
    +string routeId
    +string routeShortName
    +string headsign
    +boolean predicted
    +number arrivalTime
    +number scheduledTime
    +VehicleType mode
    +string agency
    +number deviationMs
  }
  class Alert {
    +string id
    +string agency
    +string header
    +string description
    +string effect
    +number severity
    +string[] routeIds
    +string[] stopIds
    +AlertPeriod[] activePeriods
  }
  class AlertPeriod {
    +number start
    +number end
  }
  class AccountSettings {
    +ThemeMode theme
    +FavoriteRoute[] favoriteRoutes
    +FavoriteStop[] favoriteStops
  }
  class FavoriteRoute {
    +string agency
    +string routeId
    +string shortName
    +string color
  }
  class PopularRoute {
    +number count
  }
  class FavoriteStop {
    +string id
    +string code
    +string name
    +number lat
    +number lon
    +string direction
  }
  class SelectedRoute {
    +string agency
    +string routeId
    +string shortName
    +string color
  }
  class AuthSession {
    +string access_token
    +number expires_in
    +string refresh_token
    +number refresh_token_expires_in
    +string session_id
    +string user_id
    +boolean email_verified
  }
  class AccountUser {
    +string id
    +string email
    +string displayName
    +boolean emailVerified
  }

  VehicleSnapshot "1" *-- "0..*" Vehicle : vehicles
  VehicleSnapshot "1" *-- "1..*" SourceStatus : sources
  Vehicle --> VehicleType : type
  AgencyConfig --> VehicleType : defaultType
  RouteSummary --> VehicleType : mode
  Arrival --> VehicleType : mode
  RouteShape "1" o-- "0..*" Stop : stops
  StopArrivals "1" *-- "0..*" Arrival : arrivals
  Alert "1" *-- "1..*" AlertPeriod : activePeriods
  Alert ..> Arrival : matched by routeId
  AccountSettings "1" *-- "0..5" FavoriteRoute : Top 5
  AccountSettings "1" *-- "0..20" FavoriteStop : saved stops
  FavoriteRoute <|-- PopularRoute
  FavoriteStop ..> Stop : subset of
  SelectedRoute ..> FavoriteRoute : same fields
  AuthSession ..> AccountUser : user_id
```

Optional TypeScript fields (`?`) are shown as plain members. Most `Vehicle` fields
after `type` are optional, because agencies report different subsets.

---

## 4. Key flows

### 4a. Live map: vehicle snapshot (cache-aside), then stop arrivals

Polling is used instead of SSE because it works on every Vercel plan. The server
cache keeps upstream traffic at roughly one refresh per TTL, however many browsers
are watching.

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#1e40af','primaryTextColor':'#ffffff','primaryBorderColor':'#93c5fd','lineColor':'#64748b','secondaryColor':'#2563eb','tertiaryColor':'#dbeafe','textColor':'#64748b','noteBkgColor':'#dbeafe','noteTextColor':'#0f172a','noteBorderColor':'#2563eb','actorLineColor':'#64748b','signalColor':'#64748b','signalTextColor':'#64748b','loopTextColor':'#64748b','activationBkgColor':'#93c5fd','activationBorderColor':'#1e40af'}}}%%
sequenceDiagram
  autonumber
  actor Rider
  participant UI as Browser (MapView)
  participant Edge as Vercel Edge
  participant Fn as /api/vehicles
  participant Cache as lib/cache
  participant KV as Upstash Redis
  participant OBA as OneBusAway
  participant WSF as WSDOT Ferries
  participant Arr as /api/stops/:id/arrivals

  loop every ~5 s (useVehicleStream)
    UI->>Edge: GET /api/vehicles
    alt edge copy fresh (s-maxage=5)
      Edge-->>UI: cached VehicleSnapshot
    else miss or stale
      Edge->>Fn: forward request
      Fn->>Cache: getCachedSnapshot()
      alt in-memory snapshot unexpired
        Cache-->>Fn: snapshot
      else Redis has vehicles:snapshot
        Cache->>KV: GET vehicles:snapshot
        KV-->>Cache: snapshot
      else rebuild (single-flight per instance)
        par six agency feeds
          Cache->>OBA: GET vehicle-positions-for-agency/:id.pb
          OBA-->>Cache: GTFS-RT protobuf
        and ferries
          Cache->>WSF: GET vessellocations
          WSF-->>Cache: JSON vessels
        end
        Cache->>Cache: decode, normalize, label via routes.json
        Cache->>KV: SET vehicles:snapshot EX ttl
      end
      Note over Cache: any error → serve last-good snapshot
      Cache-->>Fn: VehicleSnapshot
      Fn-->>Edge: 200 JSON + Cache-Control
      Edge-->>UI: VehicleSnapshot
    end
    UI->>UI: ease markers to new positions (rAF)
  end

  Rider->>UI: click a stop (zoom 14+)
  loop every 20 s while the stop is selected
    UI->>Arr: GET /api/stops/:id/arrivals (edge s-maxage=10)
    Arr->>OBA: arrivals-and-departures-for-stop (minutesAfter=60)
    OBA-->>Arr: arrivals + stop references
    Arr-->>UI: StopArrivals (predicted, else scheduled, soonest first)
  end
  Note over UI: results tagged with stopId, so a stale stop never renders
```

### 4b. Sign-in with Substratal (embedded login + optional MFA)

The site's own form posts to its own route handlers. Those handlers call
Substratal server-side and keep tokens in **HttpOnly cookies** (`da_at` access,
`da_rt` rotating refresh, `da_mfa` short-lived challenge). Substratal's CORS only
admits its own hub, and this design also keeps tokens out of page scripts. The
client queues every account request, because refresh tokens are single-use.

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#1e40af','primaryTextColor':'#ffffff','primaryBorderColor':'#93c5fd','lineColor':'#64748b','secondaryColor':'#2563eb','tertiaryColor':'#dbeafe','textColor':'#64748b','noteBkgColor':'#dbeafe','noteTextColor':'#0f172a','noteBorderColor':'#2563eb','actorLineColor':'#64748b','signalColor':'#64748b','signalTextColor':'#64748b','loopTextColor':'#64748b','activationBkgColor':'#93c5fd','activationBorderColor':'#1e40af'}}}%%
sequenceDiagram
  autonumber
  actor Rider
  participant B as Browser (SignInDialog, account store)
  participant API as /api/auth/* handlers
  participant S as Substratal Apps API
  participant KV as Upstash Redis

  Rider->>B: email + password
  B->>API: POST /api/auth/login (queued)
  API->>S: POST /auth/login
  alt account has two-factor on
    S-->>API: mfa_required + mfa_token
    API-->>B: Set-Cookie da_mfa (HttpOnly) · mfaRequired
    Rider->>B: one-time code
    B->>API: POST /api/auth/mfa
    API->>S: POST /auth/mfa/verify (mfa_token from cookie)
  end
  S-->>API: AuthSession (access 15 min, refresh 30 days)
  API->>API: Set-Cookie da_at + da_rt (HttpOnly, SameSite=Lax, Secure)
  API->>S: GET /users/me and /users/me/profile
  API->>S: GET /users/me/apps/:appId/settings
  S-->>API: resolved settings (theme, favorite_routes, favorite_stops)
  API->>KV: sync this account's Top 5 into pop:* (hashed id)
  API-->>B: SessionPayload (user + settings)
  B->>B: apply theme, Top 5 Routes, saved stops

  Note over B,S: Later saves use PATCH /api/account/settings. withAccessToken() refreshes once on 401, then retries
```

---

## 5. Logical data model

> [!IMPORTANT]
> This is a **logical model** of the domain entities. **None of these are database
> tables.** Each entity is a JSON file in the repo, a live response from an
> upstream API, a cookie, or a key in an optional Redis store. The keys and
> cardinalities below are what the code relies on when joining them in memory.

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#dbeafe','primaryTextColor':'#0f172a','primaryBorderColor':'#1e40af','lineColor':'#2563eb','secondaryColor':'#93c5fd','tertiaryColor':'#eff6ff','textColor':'#64748b','attributeBackgroundColorOdd':'#ffffff','attributeBackgroundColorEven':'#eff6ff'}}}%%
erDiagram
  AGENCY ||--o{ ROUTE : operates
  AGENCY ||--o{ VEHICLE : runs
  AGENCY ||--o{ ALERT : publishes
  ROUTE ||--o| ROUTE_SHAPE : "drawn as"
  ROUTE }o--o{ STOP : serves
  ROUTE |o--o{ VEHICLE : "assigned to"
  STOP ||--o{ ARRIVAL : "upcoming at"
  ROUTE ||--o{ ARRIVAL : "runs as"
  ALERT ||--|{ ALERT_PERIOD : "active during"
  ALERT }o--o{ ROUTE : affects
  ALERT }o--o{ STOP : affects
  ACCOUNT ||--|| ACCOUNT_SETTINGS : has
  ACCOUNT_SETTINGS ||--o{ FAVORITE_ROUTE : "Top 5"
  ACCOUNT_SETTINGS ||--o{ FAVORITE_STOP : "saved stops"
  ROUTE ||--o{ FAVORITE_ROUTE : "saved as"
  STOP ||--o{ FAVORITE_STOP : "saved as"
  ROUTE ||--o| POPULAR_TALLY : "counted in"
  ACCOUNT ||--o| POPULAR_CONTRIBUTION : "contributes"
  POPULAR_CONTRIBUTION }o--o{ POPULAR_TALLY : increments

  AGENCY {
    string code PK "KCM, ST, CT, PT, KT, ET, WSF"
    string obaId "OneBusAway agency id"
    string name
    string defaultType "bus, train or ferry"
    boolean enabled
  }
  ROUTE {
    string agency PK, FK
    string routeId PK "unprefixed GTFS-RT id"
    string shortName
    string longName
    int gtfsType "GTFS route_type"
    string color
  }
  ROUTE_SHAPE {
    string routeKey PK, FK "agency:routeId"
    string geometry "GeoJSON MultiLineString"
    string mode
    string color
  }
  STOP {
    string id PK "OBA id, e.g. 1_1040"
    string code
    string name
    float lat
    float lon
    string direction
  }
  ARRIVAL {
    string stopId FK
    string routeId FK "OBA-prefixed"
    string headsign
    boolean predicted
    bigint arrivalTime "epoch ms"
    bigint scheduledTime "epoch ms"
    bigint deviationMs
  }
  VEHICLE {
    string id PK "agency-prefixed, e.g. KCM_1234"
    string agency FK
    string routeId FK
    string tripId
    string vehicleNumber
    float lat
    float lon
    float bearing
    float speed "m/s"
    bigint timestamp "epoch ms"
  }
  ALERT {
    string id PK
    string agency FK
    string header
    string description
    string effect
    int severity
  }
  ALERT_PERIOD {
    string alertId FK
    bigint startMs
    bigint endMs
  }
  ACCOUNT {
    string userId PK "Substratal user id"
    string email
    string displayName
    boolean emailVerified
  }
  ACCOUNT_SETTINGS {
    string userId PK, FK
    string theme "light, dark, system or null"
  }
  FAVORITE_ROUTE {
    string userId FK
    string agency FK
    string routeId FK
    string shortName
    string color
  }
  FAVORITE_STOP {
    string userId FK
    string stopId FK
    string code
    string name
    float lat
    float lon
  }
  POPULAR_TALLY {
    string routeKey PK "agency:routeId"
    int count "accounts with it in Top 5"
  }
  POPULAR_CONTRIBUTION {
    string userHash PK "truncated SHA-256"
    string routeKeys "JSON list last reported"
  }
```

**Where each entity actually lives**

| Entity | Physical home | Lifetime |
|---|---|---|
| `AGENCY` | `lib/agencies.ts` (code constant) | Deploy |
| `ROUTE` | `data/routes.json`, bundled into the server build (from OBA `routes-for-agency`) | Until `routes:build` is re-run |
| `ROUTE_SHAPE` | `public/data/route-shapes.json` (GeoJSON features), versioned by `data/route-shapes.meta.json`. Single routes are also fetched live from `/api/routes/shape` | Static, plus a 6 h per-instance cache |
| `STOP` | OneBusAway REST (`stops-for-location`, `stops-for-route`), live | Edge cache 60 s |
| `ARRIVAL` | OneBusAway REST (`arrivals-and-departures-for-stop`), live | Edge cache 10 s |
| `VEHICLE` | OBA GTFS-RT VehiclePositions + WSDOT `vessellocations`, merged into the `VehicleSnapshot`. Kept in memory and in Redis `vehicles:snapshot` | ~5 s |
| `ALERT`, `ALERT_PERIOD` | OBA GTFS-RT `alerts-for-agency`, held in per-instance memory | 60 s |
| `ACCOUNT` | Substratal Apps (`/users/me`). The browser holds only HttpOnly session cookies | Substratal-managed |
| `ACCOUNT_SETTINGS`, `FAVORITE_*` | Substratal per-app settings overrides (`favorite_routes`, `favorite_stops`, `theme`) | Until changed |
| `POPULAR_TALLY`, `POPULAR_CONTRIBUTION` | Upstash Redis `pop:routes` (sorted set), `pop:meta` (hash), `pop:u:<hash>`. Falls back to memory | Until an `access.revoked` webhook arrives |
| *(not modelled)* analytics | Redis `a:*` counters, HyperLogLog uniques and a recent-events list. Anonymous `da_vid` cookie | Rolling |

---

## 6. Excalidraw versions

Editable copies of the static diagrams are in [`excalidraw/`](excalidraw/).
To view one, go to <https://excalidraw.com>, open the menu and choose **Open**, or
drag the file onto the canvas.

| File | Contents |
|---|---|
| [`excalidraw/architecture.excalidraw`](excalidraw/architecture.excalidraw) | Component architecture: UI, route handlers, `lib/` modules, static data, external services |
| [`excalidraw/deployment.excalidraw`](excalidraw/deployment.excalidraw) | Deployment: workstation build scripts, GitHub and CI, Vercel edge and functions (pdx1), external APIs |
| [`excalidraw/erd.excalidraw`](excalidraw/erd.excalidraw) | Logical data model, with each entity labelled by its physical home and edges labelled with cardinality |
| [`excalidraw/class-diagram.excalidraw`](excalidraw/class-diagram.excalidraw) | Core TypeScript types and their relationships |

The sequence diagrams (§4) are **Mermaid-only**. The Excalidraw files are
generated from the JSON specs in [`excalidraw/specs/`](excalidraw/specs/) with
`node tools/excalidraw.mjs <spec.json> <out.excalidraw>` from the repo root.

---

## 7. Design notes and trade-offs

- **Polling over push.** Clients poll every 5 s instead of holding SSE or websocket
  connections. This works on Vercel Hobby, and edge `s-maxage` plus the
  server-side cache keeps upstream load flat. The cost is up to ~5 s of extra
  latency, which marker easing hides.
- **Cache-aside with honest limits.** Single-flight is per serverless instance, not
  global. Redis sharing keeps upstream calls near one per TTL in practice, and a
  Redis lock is listed as future hardening. Last-good fallback means a bad
  upstream minute shows slightly stale vehicles, not an empty map.
- **Static data at build time, not runtime.** Route names and types (48 KB) and
  all-route geometry (~1.3 MB, simplified to ~8 m) are committed artifacts. The
  map never waits on hundreds of `stops-for-route` calls, and builds never depend
  on feed uptime. The trade-off is that service changes need a manual
  `routes:build` and `routes:shapes` re-run.
- **Node runtime only.** GTFS-realtime protobuf decoding isn't reliable on the edge
  runtime, so every upstream-facing handler is `runtime = "nodejs"`.
- **MapLibre GL v5, not v6.** v6 is ESM-only with a split module worker that doesn't
  bundle cleanly under Next. v5's UMD build with an inlined worker is
  bundler-agnostic.
- **Tokens never reach JavaScript.** The BFF pattern (route handlers plus HttpOnly
  cookies) beats storing tokens in the browser, and Substratal's CORS policy
  requires it anyway. Requests are serialized on the client because refresh
  tokens rotate and are single-use.
- **Account-owned favorites.** Nothing is saved on the device, so a shared browser
  never leaks one person's Top 5 to the next. Signed-out users see the anonymized
  Most Popular Top 5 instead. That tally stores only hashed account ids and is
  purged by a signed `access.revoked` webhook (HMAC-SHA256, 5-minute replay
  window, dual secrets during rotation).
- **Graceful degradation without Redis.** Every Redis-backed feature (shared
  snapshot, analytics, popular tally) falls back to per-instance memory. Local dev
  needs zero setup, but production numbers are only meaningful with Redis.
- **Partial-failure transparency.** One agency failing never empties the map. Each
  snapshot carries a per-agency `SourceStatus` (`ok`, `count`, `error`), so a dead
  feed shows up in `/api/vehicles` instead of just looking like fewer buses.

<p align="center">
  <img alt="Brand Blue" src="https://img.shields.io/badge/-%20-1e40af?style=flat-square">
  <img alt="Signal Blue" src="https://img.shields.io/badge/-%20-2563eb?style=flat-square">
  <img alt="Sky" src="https://img.shields.io/badge/-%20-93c5fd?style=flat-square">
  <img alt="Midnight" src="https://img.shields.io/badge/-%20-0f172a?style=flat-square">
  <br>
  <sub>Brand palette: <code>#1e40af</code> Brand Blue (logo gradient top) · <code>#0f172a</code> Midnight (logo gradient base) · <code>#2563eb</code> Signal Blue (logo pin, links) · <code>#93c5fd</code> Sky (dark-mode accent) · <code>#64748b</code> Slate (muted text). Diagram tints <code>#dbeafe</code> and <code>#eff6ff</code> are lighter steps of the same blue.</sub>
</p>
