<p align="center"><img src="assets/logo.svg" alt="InterlinedList" width="140"></p>

<h1 align="center">InterlinedList</h1>

<p align="center"><strong>Productivity. Connection.</strong><br>
A time-series micro-blogging platform where structured lists and long-form documents live inside your stream.</p>

<p align="center">
  <img src="https://img.shields.io/badge/web-Next.js-184860" alt="Next.js">
  <img src="https://img.shields.io/badge/api-Hono%20%2B%20OpenAPI%203.1-184860" alt="Hono">
  <img src="https://img.shields.io/badge/lang-TypeScript-2FA877" alt="TypeScript">
  <img src="https://img.shields.io/badge/compute-AWS%20Lambda-2FA877" alt="AWS Lambda">
  <img src="https://img.shields.io/badge/data-PostgreSQL%2016-0C2C3A" alt="PostgreSQL">
  <img src="https://img.shields.io/badge/realtime-AppSync%20Events-F0A830" alt="AppSync Events">
  <img src="https://img.shields.io/badge/collab-Yjs%20CRDT-F0A830" alt="Yjs">
  <img src="https://img.shields.io/badge/platform-Substratal-7FB8C4" alt="Substratal">
</p>

<p align="center">
  <a href="#overview">Overview</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#deployment">Deployment</a> ·
  <a href="#domain-model">Domain model</a> ·
  <a href="#key-flows">Key flows</a> ·
  <a href="#data-model-erd">ERD</a> ·
  <a href="#excalidraw">Excalidraw</a> ·
  <a href="#design-notes-and-trade-offs">Trade-offs</a>
</p>

> **Brand palette** (from the app's design tokens, used in the badges and every diagram below):
>
> | Teal | Teal deep | Green | Amber | Teal accent | Sand |
> |---|---|---|---|---|---|
> | `#184860` structure | `#0C2C3A` ink / masthead | `#2FA877` primary action | `#F0A830` live / highlight | `#7FB8C4` links in dark | `#FBF7EF` surface |

---

## Overview

**InterlinedList** ([interlinedlist.com](https://interlinedlist.com)) is a writing tool and a social feed in one.
Most writing tools are private by default and most social tools are noisy by default; InterlinedList sits between
them. You post short messages to a time-ordered stream, but the same stream can also hold **structured lists**
(typed fields, rows, table/board views) and **long-form documents** (collaboratively edited Markdown). Anything you
write can be turned into any of the other forms ("Create from…") and can be **syndicated** to the wider social web.

**Who it's for**

| Persona | What they need |
|---|---|
| Reader (anonymous) | Fast, server-rendered public pages, RSS and embeds reached from a syndicated link |
| Member | A fast composer, lists and documents, cross-posting, notifications, optional AI assistance |
| Team member | Shared lists, documents and an org feed through a Substratal organization |
| Developer | A versioned REST API with OpenAPI, scoped tokens, webhooks and delta sync |
| Moderator / operator | Report queue, standing tools, audit trail, admin console |

**Key features**

- **Messages** — posts, replies, pushes (reposts), quotes, digs (likes), bookmarks, drafts and minute-accurate
  scheduled posts, with images, video, link cards and content warnings.
- **Lists** — typed schemas, up to tens of thousands of rows, saved views, row comments and history, templates, and
  optional **GitHub-backed** lists kept in sync by webhooks.
- **Documents** — real-time co-editing over a **Yjs CRDT**, comments, version history, templates, folders, and
  one-click **blog** publishing with email subscribers.
- **Sharing** — per-resource ACL grants (viewer, commenter, editor, manager), share links and invitations.
- **Syndication** — post once to Mastodon, Bluesky, LinkedIn and X, with per-network thread splitting and status.
- **Realtime everywhere, no polling** — DMs, notifications, list rows, documents and AI output stream over websockets.
- **AI assistance** — compose help, tag and alt-text suggestions, summarize, rewrite, translate and generate.
- **Developer platform** — OpenAPI 3.1 and AsyncAPI documents, personal access tokens, outbound webhooks, exports
  and imports.

**The client family**

| Client | Stack | Notes |
|---|---|---|
| **Web / PWA** | Next.js (App Router) server-rendered via OpenNext, Tiptap + Yjs editor | Also acts as the backend-for-frontend (BFF) that holds the Substratal session |
| **iOS / iPadOS** | Swift 6, SwiftUI, SwiftData cache, client generated from the OpenAPI document | Share extension, App Intents, widgets; Yjs through Yrs bindings (planning stage) |
| **Windows** | .NET, WinUI 3, MVVM, SQLite cache + offline outbox, WebView2-hosted Tiptap/Yjs editor | Distributed as an MSI for x64 and ARM64 (planning stage) |
| **CLI / integrations** | Any HTTP client | Personal access tokens against the public `/v1` API |

All clients speak the **same public contract**: REST `/v1` (OpenAPI), realtime channels (AsyncAPI) and a shared
document schema, so the native apps are peers of the website rather than special cases.

**Built on Substratal.** InterlinedList owns no passwords, MFA secrets or payment state. Identity, sign-in, plans,
organizations, roles, push delivery and platform webhooks come from the **Substratal** platform; InterlinedList is a
first-party Substratal *Application*. See the sibling write-up: [**Substratal**](../substratal/).

**Tech stack at a glance**

| Layer | Choice |
|---|---|
| Language | TypeScript everywhere on the server side (npm workspaces monorepo) |
| Web | Next.js + React, Bootstrap-based theme with IL design tokens, Tiptap, CodeMirror |
| API | Hono + Zod (`@hono/zod-openapi` generates the OpenAPI 3.1 document) |
| Compute | AWS Lambda (Node.js, arm64), no VPC, no always-on servers |
| Data | PostgreSQL 16 (managed, serverless) through Drizzle ORM; DynamoDB for ephemeral KV; S3 for media |
| Async | SQS queues, EventBridge Scheduler one-time schedules, S3 and MediaConvert events |
| Realtime | AWS AppSync Events (managed websocket pub/sub) with a Lambda authorizer |
| Search | Postgres `tsvector` + GIN and `pg_trgm` (no separate search cluster) |
| Email | Amazon SES with React Email templates |
| AI | Anthropic Claude API |
| IaC / CI | Terraform; GitHub Actions with OIDC deploys |

**Monorepo layout**

| Path | Responsibility |
|---|---|
| `apps/web` | Next.js pages, BFF sign-in session, OAuth callbacks for connected accounts, RSS, sitemap, oEmbed |
| `apps/api` | REST `/v1` + inbound webhook receivers (Substratal, GitHub, email events) |
| `apps/worker` | All queued jobs: fan-out, notifications, syndication, email, link previews, exports/imports, AI, GitHub sync |
| `apps/media` | Image validation and variants; video transcoding hand-off and completion |
| `apps/sched` | Targets for one-time schedules plus one daily maintenance run |
| `apps/rt-auth` | Realtime authorizer: validates tickets and channel access |
| `packages/domain` | Entities, capabilities/limits engine, sharing ACL engine, list validation |
| `packages/db` | Drizzle schema and SQL migrations (the source of truth for the ERD below) |
| `packages/substratal` | Generated Substratal client, BFF helpers, app-token verification, webhook parsing |
| `packages/syndication` | Mastodon / Bluesky / LinkedIn / X adapters and the thread splitter |
| `packages/doc-model` | Shared editor schema (nodes, marks) and Markdown/HTML projections |
| `packages/ui`, `email`, `ai-prompts` | Components and tokens, email templates, versioned prompts with evals |

---

## Architecture

Every request enters through one CDN distribution. Static assets and public media are served from object storage;
pages go to the Next.js function (which also holds the signed-in session as a BFF); `/v1` and webhooks go through an
HTTP API to the API function. Anything slow is pushed onto a queue after the database commit and handled by the
worker. Clients receive live updates over a managed websocket service; the API and worker *publish* to it, clients
only *subscribe* (plus lossy presence/typing/awareness). There is **no polling** anywhere in the system: future work
is a one-time schedule, external changes arrive by webhook.

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#E3F1EA','primaryTextColor':'#0C2C3A','primaryBorderColor':'#184860','lineColor':'#28936A','secondaryColor':'#FBF7EF','tertiaryColor':'#F1EADD','clusterBkg':'#FBF7EF','clusterBorder':'#184860','titleColor':'#0C2C3A','edgeLabelBackground':'#FBF7EF','fontFamily':'Manrope, Segoe UI, sans-serif'}}}%%
flowchart LR
  subgraph Clients
    WEB["Web browser / PWA"]
    IOS["iOS / iPadOS app"]
    WIN["Windows app"]
    CLI["CLI and integrations"]
  end

  subgraph Edge
    CDN["CDN (CloudFront)"]
    GW["HTTP API gateway"]
    RT["Realtime pub/sub (AppSync Events)"]
  end

  subgraph Compute["Serverless compute (Lambda)"]
    BFF["Web + BFF (Next.js)"]
    API["API /v1 (Hono)"]
    RTA["Realtime authorizer"]
    WRK["Worker"]
    MED["Media processor"]
    SCH["Scheduler targets"]
  end

  subgraph Async["Queues and schedules"]
    QJ[["Jobs queue (SQS)"]]
    QM[["Media queue (SQS)"]]
    EBS["One-time schedules (EventBridge)"]
  end

  subgraph Data
    PG[("Postgres (Aurora Serverless)")]
    KV[("Ephemeral KV (DynamoDB)")]
    S3[("Object storage (S3)")]
  end

  subgraph External
    SUB["Substratal platform"]
    AI["Anthropic Claude API"]
    SOC["Mastodon / Bluesky / LinkedIn / X"]
    GH["GitHub"]
    SES["Email (SES)"]
  end

  WEB --> CDN
  IOS --> CDN
  WIN --> CDN
  CLI --> CDN
  WEB -.->|"wss"| RT
  IOS -.->|"wss"| RT
  WIN -.->|"wss"| RT

  CDN -->|"pages"| BFF
  CDN -->|"/v1, webhooks"| GW --> API
  CDN -->|"assets, media"| S3
  BFF -->|"app token"| API
  BFF -->|"sign-in, plans"| SUB
  API -->|"verify, proxy native sign-in"| SUB
  SUB -.->|"platform webhooks"| GW

  RT --> RTA
  API --> PG
  API --> KV
  API -->|"publish"| RT
  API -->|"after commit"| QJ
  API --> EBS

  QJ --> WRK
  EBS --> SCH --> QJ
  S3 -->|"upload event"| QM --> MED
  MED --> S3
  MED -->|"media.ready"| RT

  WRK --> PG
  WRK -->|"publish"| RT
  WRK --> AI
  WRK --> SOC
  WRK --> GH
  WRK --> SES
  WRK -->|"push, inbox"| SUB
  GH -.->|"repo webhooks"| GW
```

**Responsibility split with Substratal**

| Concern | System of record |
|---|---|
| Credentials, MFA, sessions, account email | Substratal |
| Plan (Free / Standard), access entitlement, app roles, organizations | Substratal (carried as claims in a short-lived app token) |
| Display name, avatar, language/time zone/theme | Substratal global profile (InterlinedList caches for rendering) |
| Push delivery, device registry, in-app inbox | Substratal |
| Handles, content, media, social graph, sharing ACLs, moderation, realtime, app email, end-user API tokens | InterlinedList |

---

## Deployment

Production is a single Terraform root module in one AWS region. InterlinedList runs as an isolated **tenant** in the
Substratal platform's AWS account: it reuses the platform's managed Postgres cluster (in its **own schema with its
own database roles**) and the account's email sending, while every other resource is InterlinedList's own, separated
by naming, tags, IAM boundaries, its own encryption key, secrets and budget. Nothing runs in a VPC; Lambdas reach
Postgres through the HTTPS **RDS Data API**. There are only two environments: **local** (Postgres in Docker,
Substratal test mode, in-memory KV/S3 adapters) and **prod**. Native apps ship through their stores and talk only to
the public API.

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#E3F1EA','primaryTextColor':'#0C2C3A','primaryBorderColor':'#184860','lineColor':'#28936A','secondaryColor':'#FBF7EF','tertiaryColor':'#F1EADD','clusterBkg':'#FBF7EF','clusterBorder':'#184860','titleColor':'#0C2C3A','edgeLabelBackground':'#FBF7EF','fontFamily':'Manrope, Segoe UI, sans-serif'}}}%%
flowchart TB
  subgraph Devices["User devices"]
    BR["Browser / PWA"]
    IPH["iPhone / iPad (App Store)"]
    PC["Windows PC (MSI installer)"]
  end

  subgraph CICD["GitHub"]
    GHA["GitHub Actions: lint, test, E2E, terraform plan"]
  end

  subgraph AWS["AWS account shared with Substratal (one region)"]
    subgraph EdgeL["Edge"]
      DNS["DNS (Route 53)"]
      CF["CDN (CloudFront) + edge function"]
      APIGW["HTTP API (API Gateway)"]
      APPS["AppSync Events"]
    end
    subgraph ILC["InterlinedList compute (Lambda, arm64, no VPC)"]
      L1["web"]
      L2["api"]
      L3["worker"]
      L4["media"]
      L5["sched"]
      L6["rt-auth"]
    end
    subgraph ILM["Messaging"]
      SQS1[["jobs queue + DLQ"]]
      SQS2[["media queue + DLQ"]]
      EVS["EventBridge Scheduler"]
      MC["MediaConvert"]
    end
    subgraph ILD["InterlinedList data"]
      DDB[("DynamoDB on-demand, TTL")]
      S3W[("S3 web assets")]
      S3M[("S3 media")]
      SEC["Secrets Manager + KMS"]
    end
    subgraph Shared["Shared with the platform"]
      AUR[("Aurora PostgreSQL Serverless v2 - interlinedlist schema")]
      SESX["SES"]
    end
  end

  SUBX["Substratal platform API + Hub"]
  THIRD["Anthropic, social networks, GitHub"]

  BR --> DNS --> CF
  IPH --> CF
  PC --> CF
  BR -.-> APPS
  IPH -.-> APPS
  PC -.-> APPS
  CF --> L1
  CF --> APIGW --> L2
  CF --> S3W
  CF --> S3M
  APPS --> L6
  L2 -->|"Data API (HTTPS)"| AUR
  L3 -->|"Data API (HTTPS)"| AUR
  L2 --> DDB
  L1 --> DDB
  L2 --> SQS1 --> L3
  S3M --> SQS2 --> L4
  L4 --> MC
  EVS --> L5
  L3 --> SESX
  L1 --> SUBX
  L2 --> SUBX
  L3 --> THIRD
  GHA -->|"OIDC deploy: migrate, apply, publish aliases"| ILC
```

**Deploy order:** run database migrations → `terraform apply` → publish Lambda versions and move aliases → upload
static assets → invalidate HTML paths only. **Rollback** moves the aliases back. Every compute function has reserved
concurrency, which caps cost and protects the shared database cluster from bursts.

---

## Domain model

The core domain revolves around four content types — **Message**, **List**, **Document** and **DM** — owned by a
**User** whose identity lives in Substratal. Lists and documents are shared through a single polymorphic
**ResourceGrant** ACL; messages use a visibility field instead. **Capabilities** is the single server-side function
that every UI gate and API check consults (plan, standing, verification, role powers, limits). Cross-form
relationships ("Create from…", embeds, links) are recorded as **ResourceReference** rows.

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#E3F1EA','primaryTextColor':'#0C2C3A','primaryBorderColor':'#184860','lineColor':'#28936A','secondaryColor':'#FBF7EF','tertiaryColor':'#F1EADD','edgeLabelBackground':'#FBF7EF','fontFamily':'Manrope, Segoe UI, sans-serif'}}}%%
classDiagram
  direction LR
  class User {
    +String id
    +String substratalUserId
    +String handle
    +String displayName
    +Plan plan
    +Standing standing
    +Boolean emailVerified
    +Boolean isPrivate
  }
  class Capabilities {
    +Plan plan
    +Standing standing
    +Map can
    +Map denials
    +Limits limits
    +check(action) Decision
  }
  class Message {
    +String id
    +MessageKind kind
    +Visibility visibility
    +MessageStatus status
    +String content
    +DateTime scheduledAt
    +Integer version
    +publish()
    +schedule(at)
  }
  class MediaAsset {
    +String id
    +MediaKind kind
    +MediaStatus status
    +Boolean isPrivate
    +String altText
  }
  class ConnectedAccount {
    +String id
    +Network platform
    +String handle
    +Health health
  }
  class SyndicationJob {
    +String id
    +Op op
    +JobStatus status
    +String externalUrl
  }
  class List {
    +String id
    +String title
    +Visibility visibility
    +Source source
    +Integer schemaVersion
  }
  class ListField {
    +String key
    +FieldType type
    +Boolean required
  }
  class ListRow {
    +String id
    +Json data
    +String position
    +Integer version
  }
  class ListView {
    +String id
    +ViewKind kind
    +Json config
  }
  class Document {
    +String id
    +String title
    +Bytes ydocState
    +String markdown
    +Boolean isTemplate
    +Json blog
    +applyUpdate(update)
    +compact()
  }
  class ResourceGrant {
    +ResourceType resourceType
    +String resourceId
    +PrincipalType principalType
    +Role role
  }
  class ResourceReference {
    +String fromType
    +String toType
    +RefKind kind
  }
  class DmConversation {
    +String id
    +String kind
    +DateTime lastMessageAt
  }
  class DmMessage {
    +String id
    +String body
    +Json reactions
  }
  class Plan {
    <<enumeration>>
    free
    standard
  }
  class Role {
    <<enumeration>>
    viewer
    commenter
    editor
    manager
  }

  User "1" --> "*" Message : authors
  User "1" --> "*" List : owns
  User "1" --> "*" Document : owns
  User "1" --> "*" ConnectedAccount : links
  User "1" ..> "1" Capabilities : evaluated by
  Message "1" --> "*" Message : replies
  Message "1" o-- "*" MediaAsset : attaches
  Message "1" --> "*" SyndicationJob : cross-posts
  ConnectedAccount "1" --> "*" SyndicationJob : targets
  List "1" *-- "*" ListField : schema
  List "1" *-- "*" ListRow : rows
  List "1" *-- "*" ListView : views
  List "1" --> "*" ResourceGrant : shared via
  Document "1" --> "*" ResourceGrant : shared via
  ResourceGrant ..> Role
  User ..> Plan
  ResourceReference ..> Message
  ResourceReference ..> Document
  DmConversation "1" *-- "*" DmMessage : contains
  User "*" --> "*" DmConversation : participates
```

---

## Key flows

### 1. Web sign-in through Substratal (hosted, authorization code + PKCE)

The browser never talks to Substratal's APIs directly: all platform calls go through the server-side BFF. The BFF
starts a PKCE authorization request, the Substratal Hub authenticates the person (or reuses its own session, giving
single sign-on across Substratal apps), and the BFF exchanges the code for a short-lived **app token** whose claims
carry the access entitlement and the person's **plan**. The BFF keeps the session in the KV store and forwards the
app token to the API, which verifies it on every request and keeps a small cached projection of the user.

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#E3F1EA','primaryTextColor':'#0C2C3A','primaryBorderColor':'#184860','lineColor':'#28936A','secondaryColor':'#FBF7EF','tertiaryColor':'#F1EADD','actorBkg':'#184860','actorTextColor':'#FFFFFF','actorBorder':'#0C2C3A','actorLineColor':'#3F8A9C','signalColor':'#28936A','signalTextColor':'#3F8A9C','labelBoxBkgColor':'#F0A830','labelBoxBorderColor':'#0C2C3A','labelTextColor':'#0C2C3A','loopTextColor':'#3F8A9C','noteBkgColor':'#FBF7EF','noteTextColor':'#0C2C3A','noteBorderColor':'#184860','activationBkgColor':'#E3F1EA','activationBorderColor':'#184860','sequenceNumberColor':'#FFFFFF','fontFamily':'Manrope, Segoe UI, sans-serif'}}}%%
sequenceDiagram
  autonumber
  actor U as Person
  participant B as Browser
  participant W as Web BFF (Next.js)
  participant K as KV store
  participant H as Substratal Hub
  participant P as Substratal API
  participant A as IL API
  participant D as Postgres

  U->>B: Open /login
  B->>W: GET /login
  W->>K: Store PKCE verifier + state (single use)
  W-->>B: Redirect to Hub authorize (code_challenge, state)
  B->>H: Authorize request
  H->>U: Sign in, or reuse existing Hub session
  H-->>B: Redirect to /auth/callback (code, state)
  B->>W: GET /auth/callback
  W->>K: Take and delete pending record, check state
  W->>P: Exchange code + verifier for tokens
  P-->>W: App token (entitlement, plan) + rotating refresh token
  W->>K: Create session (encrypted refresh token)
  W-->>B: Set session cookie, redirect to /home
  B->>W: GET /home
  W->>A: Request with Bearer app token
  A->>A: Verify JWT signature (cached JWKS), issuer, audience, entitlement
  A->>D: Upsert user projection, store plan if changed
  A-->>W: Data
  W-->>B: Server-rendered page
  Note over W,P: Near expiry the BFF refreshes single-flight under a KV lock and stores the rotated refresh token
```

### 2. Posting from a native client, with media, syndication and realtime fan-out

Native apps sign in through IL's own `/v1/auth/*` endpoints (which proxy to Substratal) and receive an opaque IL
**device token**. Media is uploaded **directly to object storage** with a presigned POST, so bytes never pass
through Lambda; processing completes asynchronously and is announced on the user's realtime channel. The message
itself is committed first, then side effects (timeline fan-out, notifications, cross-posts) are queued. An
**idempotency key** makes the post safe for the client's offline outbox to retry.

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#E3F1EA','primaryTextColor':'#0C2C3A','primaryBorderColor':'#184860','lineColor':'#28936A','secondaryColor':'#FBF7EF','tertiaryColor':'#F1EADD','actorBkg':'#184860','actorTextColor':'#FFFFFF','actorBorder':'#0C2C3A','actorLineColor':'#3F8A9C','signalColor':'#28936A','signalTextColor':'#3F8A9C','labelBoxBkgColor':'#F0A830','labelBoxBorderColor':'#0C2C3A','labelTextColor':'#0C2C3A','loopTextColor':'#3F8A9C','noteBkgColor':'#FBF7EF','noteTextColor':'#0C2C3A','noteBorderColor':'#184860','activationBkgColor':'#E3F1EA','activationBorderColor':'#184860','sequenceNumberColor':'#FFFFFF','fontFamily':'Manrope, Segoe UI, sans-serif'}}}%%
sequenceDiagram
  autonumber
  participant C as iOS / Windows app
  participant A as IL API
  participant S as Object storage
  participant M as Media processor
  participant D as Postgres
  participant Q as Jobs queue
  participant W as Worker
  participant R as Realtime channels
  participant X as Mastodon / Bluesky / ...

  C->>A: POST /v1/media/uploads (kind, type, size)
  A-->>C: media_id + presigned POST
  C->>S: Upload file directly
  S-)M: Object-created event (via media queue)
  M->>M: Validate, strip metadata, write variants
  M->>D: Mark asset ready
  M-)R: media.ready on user channel
  R-)C: media.ready
  C->>A: POST /v1/messages (content, media_id, syndication targets, Idempotency-Key)
  A->>D: Check capabilities, insert message + syndication jobs (one transaction)
  alt Publish now
    A-)Q: message.published, syndication.run (after commit)
  else Scheduled for later
    A->>A: Create a one-time schedule for the exact minute
  end
  A-->>C: 201 message + queued cross-posts
  Q->>W: message.published
  W->>D: Fan-out, notifications, mentions
  W-)R: timeline.new / notification.created to followers
  Q->>W: syndication.run
  W->>X: Post (split into a thread if needed)
  X-->>W: External URL
  W->>D: Mark syndication job posted
  W-)R: syndication.updated on user channel
  R-)C: syndication.updated
```

---

## Data model (ERD)

The schema lives in a dedicated PostgreSQL schema, defined by plain SQL migrations. IDs are **prefixed ULIDs stored
as `text`** (`u_…`, `m_…`, `l_…`, `d_…`), so they are opaque to clients and sortable by time. Soft deletes
(`deleted_at`) back trash and restore, and `tsvector` columns with GIN indexes provide search. The diagram shows the
16 core tables; some relationships (DM tables, join tables, polymorphic grants) are enforced in application code
rather than by a declared foreign key, and are still marked `FK` here for readability.

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#E3F1EA','primaryTextColor':'#0C2C3A','primaryBorderColor':'#184860','lineColor':'#28936A','secondaryColor':'#FBF7EF','tertiaryColor':'#FBF7EF','attributeBackgroundColorOdd':'#FBF7EF','attributeBackgroundColorEven':'#F1EADD','edgeLabelBackground':'#FBF7EF','fontFamily':'Manrope, Segoe UI, sans-serif'}}}%%
erDiagram
  users {
    text id PK
    text substratal_user_id UK "platform user id"
    text handle UK
    text display_name "cached from platform"
    text plan "free or standard"
    text standing
    boolean email_verified
    boolean is_private
    timestamptz created_at
    timestamptz deleted_at
  }
  follows {
    text follower_id PK, FK
    text followee_id PK, FK
    text status "accepted or pending"
    timestamptz created_at
  }
  messages {
    text id PK
    text author_id FK
    text parent_id FK
    text root_id FK
    text kind "post reply push quote"
    text visibility
    text status "draft scheduled published"
    text content
    timestamptz scheduled_at
    timestamptz published_at
    tsvector search_vector
  }
  message_media {
    text message_id PK, FK
    text media_id PK, FK
    smallint position
  }
  media_assets {
    text id PK
    text owner_id FK
    text kind "image video file"
    text status
    jsonb variants
    boolean is_private
    text alt_text
  }
  connected_accounts {
    text id PK
    text user_id FK
    text platform "mastodon bluesky linkedin x github"
    text external_id
    text handle
    text health
  }
  syndication_jobs {
    text id PK
    text message_id FK
    text account_id FK
    text op
    text status
    text external_url
  }
  lists {
    text id PK
    text owner_id FK
    text parent_list_id FK
    text title
    text visibility
    text source "local or github"
    integer schema_version
    integer row_count
  }
  list_fields {
    text id PK
    text list_id FK
    text key
    text type
    boolean required
    integer display_order
  }
  list_rows {
    text id PK
    text list_id FK
    jsonb data
    text position
    integer version
    timestamptz deleted_at
  }
  documents {
    text id PK
    text owner_id FK
    text title
    text visibility
    bytea ydoc_state "compacted CRDT state"
    text markdown "projection"
    integer version
    boolean is_template
    jsonb blog
  }
  document_updates {
    bigserial id PK
    text document_id FK
    bytea update "Yjs update"
    text actor_id
    timestamptz created_at
  }
  resource_grants {
    text id PK
    text resource_type "list document folder"
    text resource_id FK
    text principal_type "user or org"
    text principal_id FK
    text role "viewer commenter editor manager"
  }
  dm_conversations {
    text id PK
    text kind
    text pair_key UK
    timestamptz last_message_at
  }
  dm_participants {
    text conversation_id PK, FK
    text user_id PK, FK
    text last_read_message_id
  }
  dm_messages {
    text id PK
    text conversation_id FK
    text sender_id FK
    text body
    jsonb reactions
    timestamptz created_at
  }

  users ||--o{ follows : "follows"
  users ||--o{ follows : "is followed"
  users ||--o{ messages : "authors"
  messages |o--o{ messages : "parent of"
  messages ||--o{ message_media : "attaches"
  media_assets ||--o{ message_media : "used in"
  users |o--o{ media_assets : "owns"
  users |o--o{ connected_accounts : "links"
  messages ||--o{ syndication_jobs : "cross-posted by"
  connected_accounts ||--o{ syndication_jobs : "targets"
  users |o--o{ lists : "owns"
  lists |o--o{ lists : "parent of"
  lists ||--o{ list_fields : "schema"
  lists ||--o{ list_rows : "rows"
  users |o--o{ documents : "owns"
  documents ||--o{ document_updates : "pending updates"
  lists ||--o{ resource_grants : "shared via"
  documents ||--o{ resource_grants : "shared via"
  users ||--o{ resource_grants : "granted to"
  dm_conversations ||--|{ dm_participants : "has"
  users ||--o{ dm_participants : "joins"
  dm_conversations ||--o{ dm_messages : "contains"
  users ||--o{ dm_messages : "sends"
```

**Other tables** (not drawn, grouped by area):

| Area | Tables |
|---|---|
| Users and handles | `handle_history`, `reserved_handles`, `legacy_id_map` |
| Safety and moderation | `blocks`, `mutes`, `muted_words`, `reports`, `moderation_actions`, `appeals` |
| Messages | `message_edits`, `message_tags`, `mentions`, `digs`, `bookmarks`, `link_previews` |
| Syndication | `mastodon_apps`, `linkedin_targets`, `linkedin_target_assignments` |
| Lists | `list_folders`, `list_row_history`, `list_views`, `list_view_prefs`, `list_connections`, `row_comments`, `list_templates` |
| Documents | `doc_folders`, `document_versions`, `doc_comments` |
| Sharing and cross-links | `share_links`, `share_invites`, `watchers`, `resource_tags`, `resource_references` |
| Direct messages | `dm_deletions` |
| Organizations (cache of platform orgs) | `org_profiles`, `org_member_cache` |
| Notifications and email | `notification_events`, `email_suppressions`, `email_log`, `blog_subscribers`, `blog_notifications` |
| Developer platform | `api_tokens`, `device_tokens`, `user_webhooks`, `user_webhook_deliveries` |
| AI, jobs, ops | `ai_generations`, `export_jobs`, `import_jobs`, `pending_jobs`, `audit_log` (append-only), `analytics_daily`, `config` |

Ephemeral state (sessions, idempotency keys, webhook de-duplication, locks, notification aggregation windows, short
ACL and capability caches) is **not** in Postgres; it lives in a single DynamoDB table with TTL expiry.

---

## Excalidraw

Editable versions of the structural diagrams live in [`excalidraw/`](excalidraw/). To open one:
**go to https://excalidraw.com → menu → Open → pick the file** (or drag-and-drop the file onto the canvas).

| File | Contents |
|---|---|
| [`excalidraw/architecture.excalidraw`](excalidraw/architecture.excalidraw) | Component architecture: clients, edge, compute, queues, data and external systems |
| [`excalidraw/deployment.excalidraw`](excalidraw/deployment.excalidraw) | Deployment: devices, CI/CD, the AWS tenant layout and shared platform resources |
| [`excalidraw/class-diagram.excalidraw`](excalidraw/class-diagram.excalidraw) | Core domain classes and their relationships |
| [`excalidraw/erd.excalidraw`](excalidraw/erd.excalidraw) | The 16 core tables with key columns and cardinalities |

The sequence diagrams are **Mermaid-only** (Excalidraw has no sequence-diagram layout). The drawings are generated
from the specs in [`excalidraw/specs/`](excalidraw/specs/) and can be rebuilt with:

```sh
node tools/excalidraw.mjs interlinedlist/excalidraw/specs/architecture.json interlinedlist/excalidraw/architecture.excalidraw
```

---

## Design notes and trade-offs

- **Serverless, pay-per-request, no idle compute.** No containers, load balancers, NAT or caches billed by the hour;
  the idle cost is a few dollars a month. The price is cold starts (kept small with bundled arm64 handlers and CDN
  caching of anonymous pages) and per-statement latency through the Data API, so handlers keep statement counts low.
- **No polling, anywhere.** Scheduled posts, blog publishing and digests are one-time schedules for an exact moment;
  external changes (GitHub, the platform, email events) arrive by webhook; clients get websocket events and catch up
  over REST after reconnecting. The only recurring job is one daily maintenance run.
- **Commit first, then queue.** Jobs are sent after the database commit; if a send fails the job is parked in a
  table and flushed later. This avoids a separate outbox relay process at the cost of at-least-once handlers, which
  are written to be idempotent.
- **Collaborative documents without a stateful server.** Yjs updates are appended to Postgres and re-published over
  the managed pub/sub; the API compacts them into a snapshot periodically. A CRDT makes ordering irrelevant, trading a
  little latency for zero always-on infrastructure.
- **Postgres does search.** `tsvector` + `pg_trgm` covers messages, lists, documents and people; a dedicated search
  cluster is a deliberate future decision, not a launch cost.
- **Delegated identity.** Substratal owns accounts, plans, organizations and push. InterlinedList stores no
  credentials or payment state and caches only what it needs to render. The dependency is real: if the platform is
  down, public pages still serve and existing sessions continue, but new sign-ins fail.
- **Tenant on a shared cluster.** Reusing the platform's database cluster saves a large fixed cost. Isolation comes
  from a dedicated schema and roles, statement timeouts and reserved concurrency; because the schema is
  self-contained, moving to a dedicated cluster later is a dump-and-restore plus a configuration change.
- **One public contract for every client.** Web, iOS, Windows and the CLI share OpenAPI, AsyncAPI and the editor
  schema. Native apps get offline outboxes via idempotency keys and `ETag`/`If-Match` optimistic concurrency rather
  than bespoke sync endpoints.
