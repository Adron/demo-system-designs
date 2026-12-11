<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="assets/logo.svg">
    <img src="assets/logo.svg" alt="Substratal Apps" width="140">
  </picture>
</p>

<h3 align="center">Substratal: system design</h3>

<p align="center">
  The user, organization, access, settings and notification layer that application developers would otherwise build themselves.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/API-Go-3D3BB8?style=flat-square" alt="API: Go">
  <img src="https://img.shields.io/badge/DB-PostgreSQL%2016-137C7A?style=flat-square" alt="DB: PostgreSQL 16">
  <img src="https://img.shields.io/badge/compute-AWS%20Lambda-E2674A?style=flat-square" alt="Compute: AWS Lambda">
  <img src="https://img.shields.io/badge/web-React%2019%20%2B%20Vite-E0457B?style=flat-square" alt="Web: React 19 + Vite">
  <img src="https://img.shields.io/badge/IaC-Terraform-8DBF2E?style=flat-square" alt="IaC: Terraform">
  <img src="https://img.shields.io/badge/contract-OpenAPI-C9A26A?style=flat-square" alt="Contract: OpenAPI">
  <img src="https://img.shields.io/badge/agents-MCP-1A1838?style=flat-square" alt="Agents: MCP">
</p>

<p align="center">
  <a href="#1-what-substratal-is">Overview</a> ·
  <a href="#3-architecture">Architecture</a> ·
  <a href="#4-deployment">Deployment</a> ·
  <a href="#5-domain-model-class-diagram">Domain model</a> ·
  <a href="#6-key-flows">Flows</a> ·
  <a href="#7-data-model-erd">ERD</a> ·
  <a href="#8-excalidraw-files">Excalidraw</a> ·
  <a href="#9-design-notes-and-trade-offs">Trade-offs</a>
</p>

---

## Brand palette

The colours used in the diagrams and badges come from the Substratal logo standard. The mark uses pink, indigo and lime over an ink ground line, and the wordmark uses teal, coral and sand.

| Swatch | Role | Hex |
|---|---|---|
| ![](https://img.shields.io/badge/-%20%20%20%20-E0457B?style=flat-square) | Mark: cap and runner (pink) | `#E0457B` |
| ![](https://img.shields.io/badge/-%20%20%20%20-3D3BB8?style=flat-square) | Mark: root strand 1 (indigo) | `#3D3BB8` |
| ![](https://img.shields.io/badge/-%20%20%20%20-8DBF2E?style=flat-square) | Mark: root strand 2 (lime) | `#8DBF2E` |
| ![](https://img.shields.io/badge/-%20%20%20%20-137C7A?style=flat-square) | Wordmark: "stratal" (teal), used for diagram lines | `#137C7A` |
| ![](https://img.shields.io/badge/-%20%20%20%20-E2674A?style=flat-square) | Wordmark: brackets (coral) | `#E2674A` |
| ![](https://img.shields.io/badge/-%20%20%20%20-C9A26A?style=flat-square) | Wordmark: diamond (sand) | `#C9A26A` |
| ![](https://img.shields.io/badge/-%20%20%20%20-1A1838?style=flat-square) | Ink, used for diagram text | `#1A1838` |
| ![](https://img.shields.io/badge/-%20%20%20%20-E8E8F7?style=flat-square) | Tint, used for node fills | `#E8E8F7` |
| ![](https://img.shields.io/badge/-%20%20%20%20-F3F3FA?style=flat-square) | Paper, used for group and label backgrounds | `#F3F3FA` |

Every Mermaid diagram sets these colours with an `init` directive. Nodes have light fills and ink text, and lines are teal, so the diagrams stay readable in both GitHub's light and dark modes.

---

## 1. What Substratal is

**Substratal** (Substratal Apps, [substratalapps.com](https://substratalapps.com)) is a multi-tenant identity and access platform for application developers. Auth0, Clerk and WorkOS have a similar shape, but Substratal covers more of what a multi-tenant app needs behind one API:

- **Accounts and sign-in.** Native email and password, TOTP MFA, passkeys, per-organization SSO, and SCIM provisioning.
- **Organizations and membership.** Companies or teams, with org admins, invitations, and org-wide grants to applications.
- **Entitlements.** Whether a user (or a whole organization) can use an application right now, and through which access path.
- **Roles and permissions.** Platform roles for the Hub, plus app-scoped roles whose permissions apply only inside one application.
- **Profiles and settings.** Global profile and settings, with per-app profiles and settings layered on top and validated against each app's declared JSON schema.
- **Webhooks.** Signed, retried event delivery so a customer application learns about access changes as soon as they happen.
- **Push notifications and inbox.** APNs, FCM and Web Push on each application's own credentials, plus a unified inbox.
- **Subscriptions.** Free and Standard plans for end users and organizations, synced from Stripe. Customer applications receive the plan as a claim in the app token.
- **Audit, usage and operations.** An append-only audit log with archival, daily usage rollups, and operations screens.
- **An MCP server** so AI agents can call the same API with the same credentials.

### Who it's for

| Audience | What they get |
|---|---|
| **Application developers** (customer applications) | They don't need their own user table. Customer apps register as an *Application*, send users through hosted sign-in, verify a short-lived app token locally, and subscribe to webhooks for revocation. Native (iOS, macOS, Windows, Linux, Android) and web apps are supported equally. |
| **End users** | One identity across every Substratal-powered app, with one place (the **Hub**) to manage their account, organizations, devices, notifications and subscription. |
| **Organization admins** | Membership, SSO/SCIM, and org-wide app access with allow/deny member scoping. |
| **Platform staff** | Application review, support tooling, audit, and read-only operations dashboards. |

### The platform family

| Part | Where | What it is |
|---|---|---|
| **Platform API** | `substratalapps.com` repo | A Go REST API generated from one OpenAPI contract, with an MCP server, webhook and push worker, Stripe sync, scheduled jobs, and a blog engine (a first-party application on the same platform). |
| **Hub (web) + BFF** | `substratalapps.com-web` repo | A React 19 / Vite PWA that is both the end-user dashboard and the management console. It also hosts the OAuth **`/authorize`** page. A small Go BFF keeps the refresh token in an HttpOnly cookie and serves a read-only Ops gateway. |
| **Hub native apps + specs** | `substratalapps-applications-specs` repo | Build specs, the theme system and the brand kit for six Hub clients (macOS, Windows, iOS/iPadOS, Android, Linux, Web). All six run as the first-party application `app_hub`. |
| **Customer applications** | External, e.g. [InterlinedList](../interlinedlist/) | Separately hosted apps that consume the public API, hosted sign-in and webhooks. |

### Tech stack

| Layer | Choice |
|---|---|
| API language | Go, standard-library `net/http`. Routes and binding are generated from `openapi.yaml` (`oapi-codegen`), and request and response bodies are hand-written. |
| Compute | AWS Lambda (arm64, `provided.al2023`) behind API Gateway HTTP API. Each entry point has its own function. |
| Database | PostgreSQL 16. Production uses Aurora Serverless v2 through the RDS Data API (no VPC). Local development and CI use plain Postgres via `pgx`, behind one driver interface. |
| Migrations | Forward-only numbered SQL files with an in-repo runner, following expand-then-contract. |
| Async | A transactional outbox in Postgres, a queue nudge, worker Lambdas, and a scheduler for timed jobs. |
| Secrets and crypto | Managed KMS for token signing and secret encryption. Password hashing is memory-hard. |
| Web | TypeScript, React 19, Vite, TanStack Router and Query, React Aria, Playwright, and Lighthouse CI. |
| BFF | Go, deployed as a Lambda behind the CDN. |
| Infra | Terraform, with remote state in object storage. |
| Local development | Docker Compose with Postgres, LocalStack (queue, KMS, secrets, S3) and Mailpit, plus a single-process `devserver`. |

---

## 2. Integration surfaces for customer applications

A customer application integrates with Substratal through four surfaces:

| Surface | Purpose |
|---|---|
| **Hosted sign-in (OAuth 2.0 authorization code + PKCE)** | The app sends the user to the Hub's `/authorize` page and gets a one-time code, which it exchanges at `POST /auth/oauth/token`. Self-registered (third-party) apps must use this flow and never see the user's password. Staff-created first-party apps may also use embedded login. |
| **App token (JWT)** | A short-lived JWT whose audience is that one application. It carries `sub`, `sid`, `org_id`, `entitlement_status`, `effective_permissions` (only `app.<slug>.*` keys) and `plan`. The app verifies it **locally** against the published JWKS. |
| **Live introspection** | `GET /users/{id}/apps/{appId}/effective-permissions` returns the authoritative answer. Use it before destructive actions. |
| **Webhooks** | Signed HTTPS POSTs. Subscribing to `access.revoked` and `role.removed` is **required**, so a revoked user's open session can be ended right away. These derived, per-user events fire whenever a user's *resolved* access changes, whatever the cause. |
| **App-scoped API keys** | Server-to-server calls that are confined to the key's own application's rows, for example granting entitlements, assigning app roles, or sending notifications. |

---

## 3. Architecture

The platform is a set of small, single-purpose Go functions around one Postgres database. Every state change commits its audit row and its outgoing events (webhooks and pushes) **in the same transaction**. A worker drains this outbox, so the API never makes slow outbound calls while serving a request.

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#E8E8F7','primaryTextColor':'#1A1838','primaryBorderColor':'#3D3BB8','lineColor':'#137C7A','secondaryColor':'#EEF6DD','tertiaryColor':'#F3F3FA','clusterBkg':'#F3F3FA','clusterBorder':'#137C7A','titleColor':'#1A1838','edgeLabelBackground':'#F3F3FA','fontFamily':'JetBrains Mono, ui-monospace, monospace'}}}%%
flowchart LR
    subgraph Clients["Clients"]
        HubWeb["Hub web PWA<br/>(React 19, Vite)"]
        HubNative["Hub native apps<br/>(iOS, macOS, Android,<br/>Windows, Linux)"]
        Customer["Customer applications<br/>(e.g. InterlinedList)"]
        Agent["AI agents<br/>(MCP clients)"]
    end

    subgraph Edge["Hub edge"]
        CDN["CDN"]
        SPA[("Static SPA<br/>(object storage)")]
        BFF["BFF (Go)<br/>refresh cookie + Ops gateway"]
    end

    subgraph Platform["Platform API"]
        GW["API gateway<br/>(HTTP API)"]
        API["API function (Go)<br/>core · access · auth · httpx"]
        MCP["MCP function<br/>(tools generated from OpenAPI)"]
        StripeHook["Billing webhook function"]
        Worker["Webhook + push worker"]
        Jobs["Scheduled jobs<br/>(sweeps, rollups, archival)"]
        Queue[["Queue (nudge)"]]
        Sched["Scheduler"]
    end

    subgraph Data["Data and services"]
        PG[("Managed Postgres<br/>(core + blog schemas)")]
        KMS["Key management<br/>(token signing, secret encryption)"]
        Obj[("Object storage<br/>(images, audit archive, exports)")]
        Mail["Transactional email"]
    end

    subgraph External["External services"]
        Stripe["Stripe"]
        PushProv["APNs / FCM / Web Push"]
        Hooks["Customer webhook endpoints"]
    end

    HubWeb --> CDN
    CDN --> SPA
    CDN -->|"/bff"| BFF
    BFF -->|"HTTPS"| GW
    HubWeb -->|"HTTPS + Bearer"| GW
    HubNative -->|"HTTPS + Bearer"| GW
    Customer -->|"OAuth + PKCE, REST"| GW
    Customer -.->|"redirect to /authorize"| HubWeb
    Agent -->|"/mcp"| GW
    Stripe -->|"signed webhook"| GW

    GW --> API
    GW --> MCP
    GW --> StripeHook
    MCP -->|"same Bearer"| GW

    API --> PG
    StripeHook --> PG
    API --> KMS
    API -->|"after commit"| Queue
    Queue --> Worker
    Sched --> Worker
    Sched --> Jobs
    Worker --> PG
    Jobs --> PG
    Jobs --> Obj
    API --> Mail
    Worker -->|"signed POST"| Hooks
    Worker --> PushProv
    Hooks -.-> Customer

    classDef ext fill:#FCE4EE,stroke:#E0457B,color:#1A1838
    classDef data fill:#E8E8F7,stroke:#3D3BB8,color:#1A1838
    classDef edgec fill:#EEF6DD,stroke:#8DBF2E,color:#1A1838
    class Customer,Agent,Stripe,PushProv,Hooks ext
    class PG,Obj,KMS,Mail data
    class CDN,SPA,BFF edgec
```

**Notable components**

| Component | Responsibility |
|---|---|
| `internal/core` | Implements every OpenAPI operation, plus the request pipeline (principal, idempotency, ETags, PATCH field presence) and domain logic for jobs. |
| `internal/access` | Access resolution as a **pure function** over a user's access paths: `Resolve`, `Allowed` and `EffectivePermissions`. |
| `internal/auth` | Password hashing, TOTP, passkeys, JWT signing (KMS in production, a local signer elsewhere), and envelope encryption. |
| `internal/webhooks` | The outbox dispatcher and the signed delivery worker, with health tracking. |
| `internal/db` | One small driver interface with two backends: the RDS Data API (production) and `pgx` (local and CI). |
| `internal/mcp` | A stateless MCP over HTTP that proxies tool calls to the REST API. |
| `internal/blog` | The blog engine. It is a first-party application that signs its admins in through Substratal itself. |
| `bff/` (web repo) | Holds the refresh token in an HttpOnly cookie for the Hub SPA, and serves a read-only Ops gateway that is checked against the API's JWKS and staff role. |

---

## 4. Deployment

Everything runs on pay-per-request services, with no always-on compute and no NAT. The API reaches Postgres over the Data API's signed HTTPS rather than from inside a VPC. Deploys are run from a script on `main`: migrations run first (safe because of the expand/contract rule), then `terraform apply` moves each function's `live` alias, then smoke tests run. There is no shared deployed dev environment. The local Docker Compose stack fills that role.

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#E8E8F7','primaryTextColor':'#1A1838','primaryBorderColor':'#3D3BB8','lineColor':'#137C7A','secondaryColor':'#EEF6DD','tertiaryColor':'#F3F3FA','clusterBkg':'#F3F3FA','clusterBorder':'#137C7A','titleColor':'#1A1838','edgeLabelBackground':'#F3F3FA','fontFamily':'JetBrains Mono, ui-monospace, monospace'}}}%%
flowchart TB
    subgraph Devices["End-user devices"]
        Browser["Browser / PWA"]
        Native["Native Hub apps"]
    end

    subgraph CustEnv["Customer environments (external)"]
        CustApp["Customer application"]
        CustHook["Webhook receiver"]
    end

    subgraph AWSWeb["AWS: Hub web stack (Terraform)"]
        CF["CloudFront<br/>(hub.substratalapps.com)"]
        S3Web[("S3: SPA build")]
        BFFfn["Lambda: BFF<br/>(function URL)"]
    end

    subgraph AWSApi["AWS: Platform API stack (Terraform)"]
        APIGW["API Gateway HTTP API<br/>(api.substratalapps.com)"]
        subgraph Lambdas["Lambda functions (arm64)"]
            Lapi["api"]
            Lmcp["mcp"]
            Lstripe["stripe-webhook"]
            Lworker["webhook-worker"]
            Ljobs["jobs"]
            Lblog["blog-api / blog-worker / blog-jobs"]
        end
        SQS[["SQS queues"]]
        EB["EventBridge Scheduler"]
        Aurora[("Aurora Serverless v2<br/>PostgreSQL 16")]
        S3Data[("S3: images, audit archive,<br/>exports, blog site")]
        KMSk["KMS"]
        SM["Secrets Manager"]
        SES["SES"]
        CW["CloudWatch logs + alarms,<br/>Budgets"]
    end

    subgraph Third["Third-party services"]
        StripeS["Stripe"]
        Push["APNs / FCM / Web Push"]
    end

    subgraph Pages["GitHub Pages"]
        Docs["docs.substratalapps.com<br/>(API spec site)"]
    end

    Browser --> CF
    CF --> S3Web
    CF --> BFFfn
    Browser --> APIGW
    Native --> APIGW
    CustApp --> APIGW
    BFFfn --> APIGW
    APIGW --> Lapi
    APIGW --> Lmcp
    APIGW --> Lstripe
    Lapi -->|"Data API"| Aurora
    Lstripe -->|"Data API"| Aurora
    Lapi --> SQS
    SQS --> Lworker
    EB --> Ljobs
    EB --> Lworker
    Lworker -->|"Data API"| Aurora
    Ljobs -->|"Data API"| Aurora
    Lblog --> Aurora
    Ljobs --> S3Data
    Lapi --> KMSk
    Lapi -.-> SM
    Lapi --> SES
    Lworker --> CustHook
    Lworker --> Push
    StripeS --> APIGW
    Lambdas -.-> CW

    classDef ext fill:#FCE4EE,stroke:#E0457B,color:#1A1838
    class CustApp,CustHook,StripeS,Push ext
```

| Environment | Hosts | Notes |
|---|---|---|
| Platform API stack | API Gateway, the Lambdas, SQS, EventBridge Scheduler, Aurora, S3, KMS, Secrets Manager, SES, CloudWatch | One account and region. Each function has its own IAM role. A budget alarm and cost anomaly detection were set up before any other resource. |
| Hub web stack | CloudFront, S3 (private origin), a BFF Lambda | Its own Terraform root, so a SPA release never touches the API. |
| GitHub Pages | API docs site (versioned), Hub help centre | The API spec site is published from the same commit as the code it describes. |
| Local | `docker compose` (Postgres, LocalStack, Mailpit) and `devserver` | Serves every route on one port, with the workers in-process. CI runs the same stack. |

---

## 5. Domain model (class diagram)

These are the core Go types in `internal/core` (rows and response bodies), `internal/access` (resolution) and `internal/webhooks`. Response bodies are hand-written structs rather than generated models, because the API contract needs explicit JSON `null` values and PATCH field presence, which generated models can't express.

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#E8E8F7','primaryTextColor':'#1A1838','primaryBorderColor':'#3D3BB8','lineColor':'#137C7A','secondaryColor':'#EEF6DD','tertiaryColor':'#F3F3FA','edgeLabelBackground':'#F3F3FA','fontFamily':'JetBrains Mono, ui-monospace, monospace'}}}%%
classDiagram
    direction LR
    class Principal {
        +string Type
        +string ID
        +string UserID
        +string SessionID
        +Set~string~ Perms
        +string KeyScope
        +bool TestMode
        +IsUser() bool
        +AppKey() string
        +PlatformKey() bool
    }
    class User {
        +string ID
        +string Email
        +bool EmailVerified
        +string Status
        +bool MFAEnabled
        +string Plan
        +List~PlanSource~ PlanSources
        +bool TestMode
    }
    class Organization {
        +string ID
        +string Name
        +string Status
        +int MemberCount
    }
    class Membership {
        +string UserID
        +string Role
        +string Status
    }
    class Tenant {
        +string ID
        +string OwnerType
        +string Tier
        +string Status
    }
    class Application {
        +string ID
        +string Slug
        +string LaunchURL
        +List~string~ RedirectURIs
        +JSON SettingsSchema
        +List~AppPermission~ Permissions
        +List~string~ AvailableAppRoles
        +string DefaultAppRole
        +string Visibility
        +string AccessTier
        +string ReviewStatus
        +bool SelfRegistered
        +bool FirstParty
        +string TenantID
    }
    class Role {
        +string ID
        +string Name
        +string Scope
        +List~string~ Permissions
        +bool Seed
    }
    class RoleAssignment {
        +string UserID
        +string RoleID
        +string ApplicationID
        +bool Implicit
    }
    class AccessPath {
        <<access.Path>>
        +string EntitlementID
        +string Source
        +string Status
        +string OrganizationID
        +time StartsAt
        +time EndsAt
        +string MemberScope
        +IsOrg() bool
    }
    class Resolution {
        <<access.Resolution>>
        +string Status
        +AccessPath ActiveVia
    }
    class AccessResolver {
        <<package access>>
        +Resolve(userID, paths, now) Resolution
        +Allowed(userStatus, r) bool
        +EffectivePermissions(allowed, roles) List~string~
    }
    class AppTokenClaims {
        +string Aud
        +string Sub
        +string Sid
        +string OrgID
        +string EntitlementStatus
        +List~string~ EffectivePermissions
        +string Plan
        +int64 Exp
    }
    class Subscription {
        +string ID
        +string SubscriberType
        +string Plan
        +string Status
        +string MemberScope
    }
    class APIKey {
        +string ID
        +string Scope
        +List~string~ Permissions
        +string Mode
        +string IntendedUse
        +bool RestrictDestructive
    }
    class Notification {
        +string ID
        +string UserID
        +string ApplicationID
        +string Source
        +string Category
        +string Title
        +string State
    }
    class Deliverer {
        <<webhooks.Deliverer>>
        +Dispatch(ctx, limit) int
        +DeliverDue(ctx, limit) int
        +DisableLongUnhealthy(ctx) int
        +Run(ctx) error
    }

    User "1" --> "0..*" Membership
    Organization "1" --> "0..*" Membership
    Tenant "1" --> "0..*" Application : hosts
    User "1" --> "0..*" AccessPath : personal grants
    Organization "1" --> "0..*" AccessPath : org grants
    Application "1" --> "0..*" AccessPath
    Subscription "1" --> "0..*" AccessPath : platform-managed
    AccessResolver ..> AccessPath : reads
    AccessResolver ..> Resolution : produces
    Role "1" --> "0..*" RoleAssignment
    User "1" --> "0..*" RoleAssignment
    AccessResolver ..> Role : app roles
    AppTokenClaims ..> Resolution : snapshot of
    Principal ..> User : authenticates as
    Principal ..> APIKey : or as
    APIKey "0..*" --> "0..1" Application : scoped to
    User "1" --> "0..*" Notification
    Deliverer ..> Notification : pushes
```

The access check is a pure function, `allow(user, application)`. Every access path (personal grant, org-wide grant with member scoping, platform-managed subscription or free grant) is collected and then resolved, with personal grants taking precedence. The resolution is ANDed with the user's own status. Effective permissions are the union of the user's app-scoped roles plus the application's default role, and are empty unless access is allowed.

---

## 6. Key flows

Sequence diagrams are Mermaid-only. They have no Excalidraw versions.

### 6a. Customer application sign-in (hosted sign-in, authorization code + PKCE)

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#E8E8F7','primaryTextColor':'#1A1838','primaryBorderColor':'#3D3BB8','lineColor':'#137C7A','secondaryColor':'#EEF6DD','tertiaryColor':'#F3F3FA','actorBkg':'#E8E8F7','actorBorder':'#3D3BB8','actorTextColor':'#1A1838','actorLineColor':'#137C7A','signalColor':'#137C7A','signalTextColor':'#137C7A','labelBoxBkgColor':'#EEF6DD','labelBoxBorderColor':'#8DBF2E','labelTextColor':'#1A1838','loopTextColor':'#137C7A','noteBkgColor':'#F6EEDF','noteBorderColor':'#C9A26A','noteTextColor':'#1A1838','activationBkgColor':'#FCE4EE','activationBorderColor':'#E0457B','fontFamily':'JetBrains Mono, ui-monospace, monospace'}}}%%
sequenceDiagram
    autonumber
    actor U as User
    participant App as Customer app
    participant Hub as Hub /authorize (web)
    participant API as Platform API
    participant DB as Postgres

    U->>App: Open app / "Sign in with Substratal"
    App->>App: Create PKCE verifier + challenge, state
    App->>Hub: Redirect (client_id, redirect_uri, code_challenge, state)
    alt No Hub session
        Hub->>U: Sign-in form (password, MFA, passkey, or SSO)
        U->>Hub: Credentials
        Hub->>API: POST /auth/login
        API->>DB: Verify identity, create session
        API-->>Hub: Platform session
    end
    Hub->>API: POST /auth/oauth/authorization-codes
    API->>DB: Check redirect_uri, resolve access to app
    alt Access allowed
        API-->>Hub: One-time code
        Hub->>App: Redirect to redirect_uri?code&state
        App->>API: POST /auth/oauth/token (code + verifier)
        API->>DB: Consume code, resolve entitlement and effective permissions
        API-->>App: App token (short-lived JWT, aud = app) + refresh token
        App->>API: GET /.well-known/jwks.json (cached)
        App->>App: Verify JWT locally, key local session by sid
    else No access
        Hub->>App: Redirect with error=access_denied&state
    end
    Note over App,API: Later: refresh with oauth/token (grant_type=refresh_token). Each refresh resolves access again.
```

### 6b. Access revoked: webhook delivery to a customer application

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#E8E8F7','primaryTextColor':'#1A1838','primaryBorderColor':'#3D3BB8','lineColor':'#137C7A','secondaryColor':'#EEF6DD','tertiaryColor':'#F3F3FA','actorBkg':'#E8E8F7','actorBorder':'#3D3BB8','actorTextColor':'#1A1838','actorLineColor':'#137C7A','signalColor':'#137C7A','signalTextColor':'#137C7A','labelBoxBkgColor':'#EEF6DD','labelBoxBorderColor':'#8DBF2E','labelTextColor':'#1A1838','loopTextColor':'#137C7A','noteBkgColor':'#F6EEDF','noteBorderColor':'#C9A26A','noteTextColor':'#1A1838','activationBkgColor':'#FCE4EE','activationBorderColor':'#E0457B','fontFamily':'JetBrains Mono, ui-monospace, monospace'}}}%%
sequenceDiagram
    autonumber
    actor Admin as Org admin (Hub)
    participant API as Platform API
    participant DB as Postgres (outbox)
    participant Q as Queue
    participant W as Webhook worker
    participant App as Customer webhook endpoint

    Admin->>API: Remove member from organization
    activate API
    API->>DB: BEGIN
    API->>DB: Update membership, append audit_event
    API->>DB: Recompute resolved access for affected (user, app) pairs
    API->>DB: Insert webhook_events (access.revoked, reason=org_member_removed)
    API->>DB: COMMIT
    API-->>Admin: 200 OK
    API-)Q: Nudge (no payload)
    deactivate API
    Note over Q,W: A scheduled sweep also runs as a backstop, so a lost nudge only delays delivery
    Q->>W: Invoke
    W->>DB: Claim undispatched events, match subscriptions, create deliveries
    W->>W: Build envelope at subscription's payload version, sign it
    W->>App: POST signed event
    alt 2xx
        App->>App: Verify signature, end local sessions for user / sid
        App-->>W: 2xx
        W->>DB: Delivery succeeded, reset failure count
    else Timeout or non-2xx
        W->>DB: Delivery failed, schedule retry with backoff
        Note over W,DB: Repeated failures mark the subscription unhealthy, then disabled, and the owner is emailed
    end
```

---

## 7. Data model (ERD)

The schema comes from `migrations/*.sql`. IDs are prefixed text, for example `usr_…`, `app_…` and `ses_…`. Most tables carry `test_mode`, which row-level security enforces, so live and test data share one database and never see each other. Most mutable rows also carry `version`, which is used for ETags and optimistic concurrency.

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#E8E8F7','primaryTextColor':'#1A1838','primaryBorderColor':'#3D3BB8','lineColor':'#137C7A','secondaryColor':'#EEF6DD','tertiaryColor':'#F3F3FA','edgeLabelBackground':'#F3F3FA','attributeBackgroundColorOdd':'#FFFFFF','attributeBackgroundColorEven':'#F3F3FA','fontFamily':'JetBrains Mono, ui-monospace, monospace'}}}%%
erDiagram
    users {
        text id PK
        citext email
        text status
        boolean email_verified
        text signup_application_id FK
        boolean test_mode
        timestamptz created_at
    }
    organizations {
        text id PK
        text name
        text status
        text created_by FK
    }
    organization_memberships {
        text user_id PK, FK
        text organization_id PK, FK
        text role
        text status
    }
    sessions {
        text id PK
        text user_id FK
        text_array amr
        timestamptz revoked_at
    }
    tenants {
        text id PK
        text owner_type
        text owner_user_id FK
        text owner_organization_id FK
        text tier
        text status
    }
    applications {
        text id PK
        text slug UK
        text launch_url
        text_array redirect_uris
        jsonb settings_schema
        jsonb permissions
        text default_app_role
        text visibility
        text access_tier
        text review_status
        boolean self_registered
        boolean first_party
        text tenant_id FK
    }
    entitlements {
        text id PK
        text user_id FK
        text organization_id FK
        text application_id FK
        text tenant_id FK
        text subscription_id FK
        text status
        text source
        timestamptz starts_at
        timestamptz ends_at
        text member_scope
    }
    subscriptions {
        text id PK
        text user_id FK
        text organization_id FK
        text plan
        text status
        text member_scope
    }
    roles {
        text id PK
        text name
        text scope
        text_array permissions
        boolean seed
    }
    user_role_assignments {
        text user_id PK, FK
        text role_id PK, FK
        text application_id
        text assigned_by_type
    }
    app_settings {
        text user_id PK, FK
        text application_id PK, FK
        text tenant_id FK
        jsonb overrides
    }
    webhook_subscriptions {
        text id PK
        text scope
        text tenant_id FK
        text url
        text_array events
        text api_version
        text status
    }
    webhook_events {
        text id PK
        text type
        text application_id
        jsonb payload
        timestamptz dispatched_at
    }
    webhook_deliveries {
        text id PK
        text subscription_id FK
        text event_id FK
        int attempt
        text status
        timestamptz next_retry_at
    }
    devices {
        text id PK
        text user_id FK
        text application_id FK
        text session_id FK
        text provider
        text status
    }
    notifications {
        text id PK
        text user_id FK
        text application_id FK
        text source
        text category
        text push_status
        timestamptz read_at
    }

    users ||--o{ organization_memberships : "belongs to"
    organizations ||--o{ organization_memberships : has
    users ||--o{ sessions : "signs in"
    users |o--o| tenants : owns
    organizations |o--o| tenants : owns
    tenants ||--o{ applications : hosts
    applications ||--o{ entitlements : "grants access to"
    users |o--o{ entitlements : "personal grant"
    organizations |o--o{ entitlements : "org grant"
    subscriptions |o--o{ entitlements : "platform-managed"
    users |o--o| subscriptions : subscribes
    organizations |o--o| subscriptions : subscribes
    roles ||--o{ user_role_assignments : "assigned via"
    users ||--o{ user_role_assignments : holds
    users ||--o{ app_settings : configures
    applications ||--o{ app_settings : "scoped to"
    tenants |o--o{ webhook_subscriptions : owns
    webhook_subscriptions ||--o{ webhook_deliveries : receives
    webhook_events ||--o{ webhook_deliveries : "fans out to"
    users ||--o{ devices : registers
    applications ||--o{ devices : "installed as"
    sessions |o--o{ devices : "tied to"
    users ||--o{ notifications : receives
    applications |o--o{ notifications : sends
```

**Other tables**

| Area | Tables |
|---|---|
| Identity and auth | `user_identities` (password or SSO identity, MFA state), `refresh_tokens`, `auth_tokens` (verification, reset, invitation, and authorization-code tokens, stored hashed), `mfa_recovery_codes`, `webauthn_credentials` (passkeys), `sso_connections`, `scim_tokens` |
| Profiles and settings | `profiles` (global), `settings` (global), `app_profiles` (per app) |
| Integration | `api_keys` (stores only a hash), `application_bff_keys` (public keys for first-party backends), `push_credentials` (encrypted), `notification_deliveries` |
| Audit and compliance | `audit_events` (append-only, enforced by a trigger), `audit_exports`, `erasure_requests`, `tier_change_requests` |
| Platform plumbing | `stripe_events`, `idempotency_keys`, `rate_limit_counters`, `platform_settings`, `usage_daily`, `schema_migrations` |
| Blog (`blog` schema) | About 35 tables for posts, revisions, series, scheduling slots, publish runs, linkbacks, sessions, and daily analytics rollups. The blog shares the cluster but not the API's request path. |

---

## 8. Excalidraw files

Editable versions of the structural diagrams are in [`excalidraw/`](excalidraw/), and their generator specs are in [`excalidraw/specs/`](excalidraw/specs/). To open one, go to <https://excalidraw.com>, then choose **menu → Open** and pick the file, or drag and drop the file onto the canvas.

| File | Contents |
|---|---|
| [`excalidraw/architecture.excalidraw`](excalidraw/architecture.excalidraw) | The component architecture: clients, Hub edge, Platform API functions, data services, and external services |
| [`excalidraw/deployment.excalidraw`](excalidraw/deployment.excalidraw) | The deployment environments: the Hub web stack, the Platform API stack, third parties, GitHub Pages, and customer environments |
| [`excalidraw/erd.excalidraw`](excalidraw/erd.excalidraw) | The core tables with key columns and cardinality-labelled relationships |
| [`excalidraw/class-diagram.excalidraw`](excalidraw/class-diagram.excalidraw) | The core Go domain types and their associations |

The sequence diagrams (section 6) exist only in Mermaid.

To regenerate the files, run this from the repo root:

```bash
for n in architecture deployment erd class-diagram; do
  node tools/excalidraw.mjs substratal/excalidraw/specs/$n.json substratal/excalidraw/$n.excalidraw
done
```

---

## 9. Design notes and trade-offs

- **The contract comes first.** Routes and binding are generated from `openapi.yaml`, so an operation without a handler doesn't compile. Contract tests validate every response against the spec. Request and response bodies are hand-written because generated models can't express explicit `null` values or PATCH field presence.
- **Cost puts a floor on the architecture.** Lambda, the Data API and a scheduler keep idle cost close to zero, with no NAT and no always-on hosts. The trade-off is a serverless Postgres minimum and occasional cold starts, which Go keeps small.
- **Two database backends, one interface.** Production uses the Data API, while local development and CI use `pgx`. This keeps the whole stack runnable on a laptop, but it limits the schema to types that both backends carry cleanly. For example, keys are stored as base64 text rather than `bytea`.
- **Outbox over direct calls.** Webhooks, pushes and audit rows are committed with the change that caused them, so there are no lost or phantom events. Delivery is at least once, so receivers must be idempotent.
- **Three layers of revocation.** A short-lived token is verified locally, introspection gives the authoritative answer before sensitive actions, and webhooks are required for near-immediate revocation. The hub can emit events but can't force a customer application to act on them, so review and onboarding enforce compliance.
- **Customer applications are trusted less.** Self-registered applications can only use hosted sign-in, app-scoped keys are confined to their own application's rows, and new applications stay off the catalog until they are reviewed.
- **Tenant and Organization are separate concepts.** A tenant decides where an application's data is placed. An organization groups users for membership and access. Keeping them apart means a placement change never alters who can sign in.
- **Test mode lives in the same database.** Row-level security on `test_mode` gives every application a sandbox without a second stack. Every query depends on that policy being correct, so the test suite covers it explicitly.
- **Expand-then-contract migrations.** Migrations are forward-only and run before the new code deploys. A rollback only moves function aliases and never reverts the schema.

> **Sanitization note.** The source repositories are private. This write-up describes the architecture and the shape of the data only. It leaves out credentials, account identifiers, resource names, internal hostnames, security parameters (token lifetimes, rate limits, signing schemes, MFA internals), and commercial or roadmap details.
