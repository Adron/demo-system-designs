# demo-system-designs

System design write-ups for three of my recent projects. Each project has its own folder with an elaborated description, UML diagrams (architecture, deployment, class and sequence), an ERD, and importable Excalidraw files. Every diagram on GitHub is Mermaid, themed in that project's brand colours.

The three projects are related. **Substratal** is the platform layer (users, organizations, access, settings, notifications), and both **InterlinedList** and **Dashing Arrivals** are applications built on it.

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#E8E8F7','primaryTextColor':'#1A1838','primaryBorderColor':'#3D3BB8','lineColor':'#137C7A'}}}%%
flowchart LR
  IL["InterlinedList"] -->|"accounts, sign-in, settings, webhooks"| S["Substratal platform"]
  DA["Dashing Arrivals"] -->|"optional accounts, saved settings, webhooks"| S
```

## The projects

| | Project | Summary |
|---|---|---|
| <img src="interlinedlist/assets/logo.svg" alt="InterlinedList" width="48"> | **[InterlinedList](interlinedlist/)** | A time-series micro-blogging platform where structured lists and long-form documents live inside your stream. TypeScript monorepo: Next.js web/PWA, Hono API on AWS Lambda, PostgreSQL, realtime events, Yjs collaborative documents, plus native iOS and Windows clients. |
| <img src="substratal/assets/logo.svg" alt="Substratal" width="48"> | **[Substratal](substratal/)** | The user, organization, access, settings and notification layer that application developers would otherwise build themselves. A Go API on AWS Lambda with PostgreSQL, a React + Vite hub with a BFF, an OpenAPI contract, webhooks and MCP for agents. |
| <img src="dashing-arrivals/assets/logo.svg" alt="Dashing Arrivals" width="48"> | **[Dashing Arrivals](dashing-arrivals/)** | Every bus, train and ferry in the Puget Sound region, live on one map. A Next.js app on Vercel with no database: committed route data, live feeds from OneBusAway and WSDOT Ferries, an optional Redis snapshot cache, and Substratal for optional accounts. |

## What's in each folder

```
<project>/
├── README.md          # description + design: architecture, deployment, class,
│                      # sequence diagrams and ERD (Mermaid)
├── assets/            # the project's logo
└── excalidraw/
    ├── *.excalidraw   # architecture, deployment, class diagram, ERD
    └── specs/*.json   # sources the .excalidraw files are generated from
```

## Opening the Excalidraw files

Download any `.excalidraw` file, then go to [excalidraw.com](https://excalidraw.com) → menu → **Open** (or drag the file onto the canvas). Sequence diagrams are Mermaid-only.

The files are generated from the specs by [`tools/excalidraw.mjs`](tools/excalidraw.mjs):

```sh
node tools/excalidraw.mjs substratal/excalidraw/specs/erd.json substratal/excalidraw/erd.excalidraw
```

## A note on detail

InterlinedList and Substratal are private codebases. Their write-ups cover architecture, components and data models, but deliberately leave out infrastructure identifiers, secrets and configuration, security internals, and unreleased roadmap and pricing.
