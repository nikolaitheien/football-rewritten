# nikocms

A small, schema-driven CMS engine for Astro + Cloudflare projects. Content is a
single JSON document stored in D1 (one row for `draft`, one for `published`),
media lives in R2, admin sessions live in a KV-backed session cookie, and the
editor UI (Svelte 5) is generated from your schema — you never hand-write a
form component per field.

nikocms **never references a specific project's collections**. Everything
project-specific (the actual schema, the actual page components, the actual
routes) lives in the host project; nikocms only provides the generic engine.
That's what makes it safe to copy into a new project wholesale.

This doc is written for future-you (or another project) dropping this folder
into a fresh repo. It assumes you've read this once before and just need the
steps + a reference, not a tutorial.

## Contents

- [Why it's shaped this way](#why-its-shaped-this-way)
- [Folder structure](#folder-structure)
- [Prerequisites](#prerequisites)
- [Integration steps](#integration-steps)
  1. [Cloudflare resources + wrangler config](#1-cloudflare-resources--wrangler-config)
  2. [Astro config](#2-astro-config)
  3. [`env.d.ts`](#3-envdts)
  4. [Define your schema](#4-define-your-schema)
  5. [Read content on pages](#5-read-content-on-pages)
  6. [Serve media](#6-serve-media)
  7. [Auth: middleware + login route](#7-auth-middleware--login-route)
  8. [Admin API routes](#8-admin-api-routes)
  9. [Mount the editor UI](#9-mount-the-editor-ui)
  10. [Click-to-locate wiring (optional but recommended)](#10-click-to-locate-wiring-optional-but-recommended)
- [Field type reference](#field-type-reference)
- [Adding a new field type](#adding-a-new-field-type)
- [API reference](#api-reference)
- [Design decisions / known limitations](#design-decisions--known-limitations)

## Why it's shaped this way

- **One JSON document, two states.** Content isn't modeled as many D1 rows —
  it's one big object validated by one Zod schema, stored twice (`draft`,
  `published`). This mirrors how a small marketing/portfolio site actually
  thinks about its content (as one coherent whole you either preview or ship),
  and it means publishing is always "copy draft over published," full stop —
  no per-row bookkeeping.
- **Schema drives the editor, not the other way around.** Every field builder
  (`text`, `image`, `enumField`, etc.) returns a Zod validator *and* the
  metadata the admin UI needs (label, media kind, enum options, item shape).
  The editor's `FieldInput` component dispatches on `field.fieldType` to a
  registry of Svelte components — add a field to your schema, get a working
  editor for free. No new UI code per field.
- **Feature-sliced, not layered.** Folders are `content/`, `media/`, `auth/`,
  `editor/` — each owns whatever it needs internally (its own `models/`,
  `api.ts`, `components/`). This is deliberate: a layered split (`models/`,
  `api/`, `admin/`) scatters one concern's server code and UI code into
  separate top-level folders, which makes the "is this reusable engine
  self-contained" question harder to answer at a glance.
- **Cloudflare Access is the login gate; JWT verification is the real
  boundary.** `/admin` in production requires Access to have already
  challenged the user, but the worker independently re-verifies the
  `Cf-Access-Jwt-Assertion` JWT against Access's own JWKS before trusting it.
  Defense in depth, not just trusting the edge.

## Folder structure

```
nikocms/
├── response.ts              Tiny cross-cutting helpers (jsonNoStore, isSameOriginRequest)
│                            used by content/, media/, and auth/ alike.
├── content/
│   ├── models/
│   │   ├── fields.ts        Field builders (text, textarea, number, boolean,
│   │   │                    datetime, enumField, image, repeater, objectList)
│   │   │                    + the FieldDef/FieldType types.
│   │   ├── collection.ts    defineCollection / defineSchema.
│   │   └── index.ts
│   ├── api.ts                loadContent / saveContent / publishContent /
│   │                          discardContent / hasUnpublishedContent — the D1
│   │                          draft/published store.
│   ├── request.ts            readJsonBody / RequestBodyTooLargeError (size-limited
│   │                          request body reading, used by the content PATCH route).
│   └── index.ts
├── media/
│   ├── api.ts                storeMediaObject (R2 upload) / serveMediaObject
│   │                          (R2 read, with byte-range/206 support for video).
│   └── index.ts
├── auth/
│   ├── session.ts             Session-cookie admin auth: isAdminRequest,
│   │                          requireAdmin, startAdminSession, endAdminSession.
│   ├── access.ts              Independent Cloudflare Access JWT verification
│   │                          (verifyAccessJwt + JWKS fetch/cache).
│   └── index.ts
└── editor/
    ├── types.ts               SaveStatus types.
    ├── api.ts                 Client-side fetch wrapper (loadDraft, saveDraft,
    │                          publishDraft, discardDraft, uploadMedia, logout, ...).
    ├── validation.ts          validateDraft — safeParse + a readable error message.
    ├── utils.ts                defaultFieldValue / defaultItemValue / collectionLabel.
    ├── mount.ts                mountAdminShell(container, { initiallyAuthenticated, schema }).
    └── components/
        ├── AdminShell.svelte          Publish/discard/save-status state machine,
        │                              click-to-locate click listener, mounts AdminSidebar.
        ├── AdminSidebar.svelte        The whole editor surface (own design, not the
        │                              host page's theme): header (logout, collapse),
        │                              unpublished-changes banner, schema-driven body
        │                              (one CollectionAccordion per collection, draft
        │                              load/save loop), footer (discard/publish).
        ├── CollectionAccordion.svelte One <details> per collection; opens + scrolls
        │                              itself when `activeCollection` matches its key.
        ├── FieldsetFields.svelte      Renders one FieldInput per entry in a
        │                              Record<string, FieldDef>.
        ├── ListCollectionEditor.svelte Top-level list-collection editor: add/remove/
        │                              Pointer Events-based drag-reorder, each item
        │                              expandable via <details>.
        ├── FieldInput.svelte          THE FIELD REGISTRY — dispatches fieldType -> component.
        └── fields/
            ├── TextField.svelte
            ├── TextareaField.svelte
            ├── NumberField.svelte
            ├── BooleanField.svelte
            ├── DatetimeField.svelte
            ├── EnumField.svelte
            ├── ImageField.svelte       Upload button + image/video preview.
            ├── RepeaterField.svelte    Primitive-item list (e.g. a bullet list of strings).
            └── ObjectListField.svelte  Structured-item list (e.g. { value, label } rows).
```

Nothing in this tree imports anything from outside `nikocms/` except Astro's
own types (`astro/zod`, `astro:middleware`, `APIContext`, etc.) and Svelte.
The only file in a host project that's allowed to import a *concrete* schema
alongside nikocms's generic `mountAdminShell` is that project's own small glue
file (see [step 9](#9-mount-the-editor-ui)).

## Prerequisites

- Astro with `output: "server"` and the `@astrojs/cloudflare` adapter.
- `@astrojs/svelte` integration + Svelte 5 (runes mode).
- Tailwind (the editor components are styled with Tailwind utility classes
  using a `brand-*` color scale — either define one or find-and-replace it).
- A Cloudflare account with D1, R2, and KV available (all free-tier friendly
  at small scale).
- Optionally, a Cloudflare Access team (for production admin auth — local dev
  works without it).

## Integration steps

### 1. Cloudflare resources + wrangler config

Create the three bindings this engine needs:

```
wrangler d1 create <project>-cms
wrangler r2 bucket create <project>-media
wrangler kv namespace create <project>-cache
```

Add a `migrations/0001_content.sql`:

```sql
CREATE TABLE content (
  state TEXT PRIMARY KEY CHECK (state IN ('draft', 'published')),
  doc TEXT NOT NULL CHECK (json_valid(doc)),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);
```

Apply it locally and remotely:

```
wrangler d1 migrations apply <project>-cms --local
wrangler d1 migrations apply <project>-cms --remote
```

Seed both the `draft` and `published` rows once (whatever your starting
content is) — `loadContent` throws if a state row doesn't exist yet.

`wrangler.jsonc` bindings (binding *names* — `DB`/`MEDIA`/`SESSION` — are
load-bearing; nikocms's code reads `env.DB`/`env.MEDIA`/`env.SESSION` by
these exact names via `cloudflare:workers`):

```jsonc
{
  "d1_databases": [
    { "binding": "DB", "database_name": "<project>-cms", "database_id": "...", "migrations_dir": "migrations" }
  ],
  "r2_buckets": [
    // "remote": true makes local `astro dev`/`wrangler dev` read the REAL
    // bucket instead of an empty local emulation — needed unless you also
    // upload placeholder media to a purely-local bucket.
    { "binding": "MEDIA", "bucket_name": "<project>-media", "remote": true }
  ],
  "kv_namespaces": [
    { "binding": "SESSION", "id": "..." }
  ]
}
```

Don't hand-set `"main"` in `wrangler.jsonc` — `@astrojs/cloudflare` v14
auto-generates `dist/server/wrangler.json` with the correct entrypoint at
build time.

### 2. Astro config

```js
import cloudflare from "@astrojs/cloudflare";
import svelte from "@astrojs/svelte";
import { defineConfig } from "astro/config";

export default defineConfig({
  output: "server",
  integrations: [svelte()],

  // Required: nikocms's session-cookie auth (auth/session.ts) uses Astro's
  // built-in session API, which needs a session config to know which KV
  // binding + cookie settings to use.
  session: {
    ttl: 60 * 60 * 24,
    cookie: {
      name: "<project>-admin",
      httpOnly: true,
      // Lax, not Strict: the cookie is first set on the redirect back from
      // Cloudflare Access, and Strict cookies get dropped on that hop even
      // though it lands back on your own site. CSRF protection for
      // state-changing requests comes from isSameOriginRequest (Origin
      // header check) inside requireAdmin, not from SameSite.
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24,
    },
  },

  adapter: cloudflare({
    // Unless you've provisioned a Cloudflare Images binding, disable it —
    // otherwise the adapter auto-enables it and complains it's missing.
    imageService: "passthrough",
  }),
});
```

### 3. `env.d.ts`

```ts
declare namespace App {
  interface Locals {
    isAdmin: boolean;
  }

  interface SessionData {
    admin: {
      authenticatedAt: number;
      email?: string;
    };
  }
}
```

### 4. Define your schema

This is the one file that describes *your* project's content — nikocms
never sees it directly, it only receives it as a value.

```ts
// src/schemas/cms.ts (path is up to you)
import {
  boolean, datetime, defineCollection, defineSchema, enumField,
  image, objectList, repeater, text, textarea,
} from "../modules/nikocms/content/models";

export const cmsSchema = defineSchema({
  hero: defineCollection({
    mode: "singleton",
    fields: {
      heading: text({ label: "Heading", required: true, maxLength: 120 }),
      ctaUrl: text({ label: "CTA URL", maxLength: 2048 }),
      heroImage: image({ label: "Hero Image" }),
    },
  }),

  gallery: defineCollection({
    mode: "list",
    itemLabelField: "caption", // which field's value labels each item in the sidebar
    fields: {
      image: image({ label: "Image" }),
      caption: text({ label: "Caption", maxLength: 200 }),
    },
  }),
});

export type CmsSiteContent = ReturnType<typeof cmsSchema.zod.parse>;
```

`mode: "singleton"` collections are one object; `mode: "list"` collections
are an array of objects, reorderable and add/removable in the editor.

Collections default to the sidebar's "Page Content" group. Pass
`group: "general"` for collections that aren't a single on-page section —
site-wide config (social links, channel IDs) or data that isn't rendered
1:1 anywhere — so the sidebar renders them under a separate "General"
heading instead of implying every accordion maps to a page section:

```ts
socialLinks: defineCollection({
  mode: "list",
  itemLabelField: "platform",
  group: "general",
  fields: { /* ... */ },
}),
```

### 5. Read content on pages

```ts
// src/lib/site-content.ts
import { loadContent } from "../modules/nikocms/content";
import { cmsSchema } from "../schemas/cms";

export function getSiteContent(db: D1Database, options: { preview?: boolean } = {}) {
  return loadContent(db, cmsSchema.zod, options.preview ? "draft" : "published");
}
```

```astro
---
// src/pages/index.astro
import { env } from "cloudflare:workers";
import { getSiteContent } from "../lib/site-content";

const isAdmin = Astro.locals.isAdmin ?? false;
const content = await getSiteContent(env.DB, { preview: isAdmin });
---
```

Reading `draft` when `isAdmin` is true (and `published` otherwise) *is* the
entire live-preview mechanism — there's no separate preview environment.

### 6. Serve media

```ts
// src/pages/media/[...key].ts
import { env } from "cloudflare:workers";
import type { APIRoute } from "astro";
import { serveMediaObject } from "../../modules/nikocms/media";

export const prerender = false;

export const GET: APIRoute = async ({ params, request }) =>
  serveMediaObject(env.MEDIA, params.key ?? "", request);
```

Image/video fields store just the R2 key; render them as `` `/media/${key}` ``
(`getPublicMediaUrl(key)` from `nikocms/media` does this for you).

### 7. Auth: middleware + login route

```ts
// src/middleware.ts
import { defineMiddleware } from "astro:middleware";
import { isAdminRequest } from "./modules/nikocms/auth";

export const onRequest = defineMiddleware(async (context, next) => {
  context.locals.isAdmin = await isAdminRequest(context);
  const response = await next();
  if (context.locals.isAdmin && !context.url.pathname.startsWith("/media/")) {
    response.headers.set("Cache-Control", "private, no-store");
  }
  return response;
});
```

The login route (`src/pages/admin.ts`) is the one piece of auth glue that's
long enough to be worth copying wholesale rather than re-deriving — see this
project's `src/pages/admin.ts` for the full implementation. In short:

- **Dev** (`import.meta.env.DEV`): serves a plain email-form login page,
  no Cloudflare Access needed locally.
- **Production**: requires a valid `Cf-Access-Jwt-Assertion` header. Verifies
  it via `verifyAccessJwt(token, ACCESS_TEAM_DOMAIN, POLICY_AUD)`
  (`nikocms/auth`), checks the resulting email against a comma-separated
  `ADMIN_EMAILS` env var, then calls `startAdminSession(context.session, email)`.
- If `ACCESS_TEAM_DOMAIN`/`POLICY_AUD` aren't set as `wrangler.jsonc` `vars`,
  production requests 503 rather than silently allowing anyone in — this is
  the intended fail-closed state until you've actually created a Cloudflare
  Access Application.

**Setting up the real Cloudflare Access Application** (do this before relying
on production auth):
1. Cloudflare dashboard → Zero Trust → Access → Applications → Add an
   application → **Self-hosted**.
2. Domain: your `<worker>.<account>.workers.dev` hostname, **Path**: `/admin`.
   This *does* work — path-scoping a self-hosted Access Application to just
   `/admin` on a `*.workers.dev` hostname is confirmed working in production
   (verified directly via the Access API's `destinations`/`self_hosted_domains`
   fields on a live app: `{ "type": "public", "uri": "<worker>.<account>.workers.dev/admin" }`).
   The rest of the site is unaffected — Access only challenges requests that
   match the configured path. (There's outdated guidance floating around
   suggesting `workers.dev` can't be path-scoped because you don't own that
   DNS zone; that's not been the actual behavior here. If you hit an account
   where it genuinely doesn't work, the fallback is a second dedicated worker
   serving only `/admin`, sharing the same D1/R2/KV bindings, gated on its
   *entire* route via Access's one-click toggle instead.)
3. Policy: allow specific emails (One-Time PIN), optionally + Google as a
   second identity provider.
4. Copy the Application's Audience (AUD) tag and your team domain
   (`https://<team>.cloudflareaccess.com`) into `wrangler.jsonc`'s `vars`:
   `ACCESS_TEAM_DOMAIN`, `POLICY_AUD`, and your own `ADMIN_EMAILS`
   (comma-separated).
5. Sanity-check without a browser: hit `/admin` on the deployed worker with
   no `Cf-Access-Jwt-Assertion` header. You should get `403 Cloudflare Access
   authentication is required.`, not `503 Authentication is not configured.`
   — 503 means the `vars` above aren't wired up yet; 403 means Access is live
   and just correctly rejecting the unauthenticated request.

### 8. Admin API routes

Four small routes, all gated by `requireAdmin` from `nikocms/auth`:

| Route | Method | Does |
|---|---|---|
| `/api/admin/content` | GET | Returns the current `draft` document. |
| `/api/admin/content` | PATCH | Validates the full posted document against your schema, saves it as `draft`. |
| `/api/admin/publish` | GET | Returns `{ hasUnpublishedChanges }` (draft vs. published diff). |
| `/api/admin/publish` | POST | Copies `draft` → `published`. |
| `/api/admin/media` | POST | Multipart upload (`file`, `kind: "image" \| "video"`) → R2, returns the new key. |
| `/api/admin/logout` | POST | Destroys the admin session. |

Each is a thin wrapper — see this project's `src/pages/api/admin/*.ts` for
the reference implementations (~20-70 lines each, mostly `requireAdmin` +
one nikocms call + `jsonNoStore`).

### 9. Mount the editor UI

nikocms's `mount.ts` takes your schema as a parameter — it never imports it
directly. Write one small glue file in your project that does:

```ts
// src/lib/admin-loader.ts
import { mountAdminShell } from "../modules/nikocms/editor/mount";
import { cmsSchema } from "../schemas/cms";

const container = document.querySelector<HTMLElement>("[data-admin-shell]");

if (container?.dataset.adminAuthenticated === "true") {
  mountAdminShell(container, { initiallyAuthenticated: true, schema: cmsSchema });
}
```

In your layout, add a mount point and load the glue script only for admins
(keeps anonymous-visitor HTML byte-identical, no dead admin bundle shipped):

```astro
<div id="admin-shell-root" data-admin-shell data-admin-authenticated={Astro.locals.isAdmin ? "true" : "false"}>
</div>

{Astro.locals.isAdmin && (
  <script>
    import "../lib/admin-loader";
  </script>
)}
```

The `AdminShell` component also toggles a `[data-site-content]` right margin
at runtime to dock the sidebar without covering your page content — wrap your
page content in a `[data-site-content]` element if you want that docking
behavior; otherwise the sidebar just overlays as a fixed drawer, which is also
fine. The sidebar renders with its own fixed design tokens and system font
stack (see `AdminSidebar.svelte`) rather than your host page's theme, so it
reads as an obviously separate admin surface and won't shift if your page's
theme changes.

### 10. Click-to-locate wiring (optional but recommended)

Give each page section a `data-cms-collection="<key>"` attribute, **only**
when `isAdmin` is true, matching a key in your schema:

```astro
---
interface Props { isAdmin?: boolean; /* ...other props */ }
const { isAdmin = false } = Astro.props;
---
<section id="hero" {...isAdmin ? { "data-cms-collection": "hero" } : {}}>
```

`AdminShell` listens for clicks on `[data-cms-collection]` (only while the
sidebar is open, and only when the click didn't land on a link/button/form
control — so your page's own interactive elements keep working normally) and
opens + scrolls to the matching `CollectionAccordion`. This is per-*section*,
not per-field — deep per-field click targeting would mean wrapping every
text node individually, which wasn't judged worth the invasiveness for a
first version.

## Field type reference

| Builder | Renders as | Notes |
|---|---|---|
| `text({ label, required, maxLength, default })` | `TextField` | Single-line input. |
| `textarea({ label, required, maxLength, default })` | `TextareaField` | Multi-line input. |
| `number({ label, required, default })` | `NumberField` | `<input type="number">`. |
| `boolean({ label, default })` | `BooleanField` | Checkbox. |
| `datetime({ label, required })` | `DatetimeField` | Stores ISO-8601 with offset (`z.iso.datetime({ offset: true })`); UI converts to/from a `datetime-local` input. |
| `enumField(values, { label, default })` | `EnumField` | `<select>`; `values` is a readonly const tuple, also stored on the field def so the UI doesn't need to introspect the Zod schema. |
| `image({ label, kind })` | `ImageField` | Stores an R2 key (string). `kind: "image" \| "video"` (default `"image"`) picks the preview element and upload validation. |
| `repeater(itemField, { label, maxItems })` | `RepeaterField` | A list of a *single* field type (e.g. a bullet list of `text()` strings). Reorder via up/down buttons. |
| `objectList(itemFields, { label, maxItems })` | `ObjectListField` | A list of structured objects — `itemFields` is a `Record<string, FieldDef>`, same shape as a collection's `fields`. Reorder via up/down buttons. |

Top-level **collections** (`defineCollection({ mode: "list", ... })`) get
drag-and-drop reordering in the sidebar; nested `repeater`/`objectList`
*fields* (inside a singleton or inside a list item) use simpler up/down
buttons instead — reordering a handful of bullet points doesn't need a full
drag-and-drop implementation.

## Adding a new field type

1. Add the name to `FieldType` in `content/models/fields.ts`.
2. Write the builder function (returns `{ fieldType, label, zod, ...anyExtraMetadataTheUINeeds }`).
   **Do not** annotate the return type as `FieldDef` — let TypeScript infer
   the concrete shape (see the big comment at the top of `fields.ts` for why;
   this is a real, previously-hit Zod v4 inference footgun).
3. Write `editor/components/fields/YourField.svelte` — same prop contract as
   every other field component: `{ field, value, disabled, onChange, onCommit }`.
4. Register it in `editor/components/FieldInput.svelte`'s `registry` object.

That's the entire extension surface — no other file needs to change.

## API reference

**`content/` (`src/modules/nikocms/content`)**
- `loadContent(db, schema, state)` → `Promise<z.infer<Schema>>` — reads and validates one state (`"draft" | "published"`). Throws if the row doesn't exist or contains invalid JSON.
- `saveContent(db, schema, state, input)` → validates `input`, throws if it exceeds `MAX_CONTENT_DOCUMENT_BYTES` (512 KB), upserts the row.
- `hasUnpublishedContent(db, schema)` → `boolean` — `JSON.stringify(draft) !== JSON.stringify(published)`.
- `publishContent(db, schema)` → loads `draft`, saves it as `published`.
- `discardContent(db, schema)` → loads `published`, saves it as `draft` (the reverse of publish — used to revert unpublished edits).
- `readJsonBody(request, maxBytes)` / `RequestBodyTooLargeError` — streaming, size-capped JSON body reader (used by the content PATCH route so an oversized request can't be parsed into memory unbounded).
- `defineSchema(collections)` / `defineCollection({ mode, fields, itemLabelField?, group? })` — the schema DSL (see [step 4](#4-define-your-schema)).

**`media/` (`src/modules/nikocms/media`)**
- `storeMediaObject(bucket, kind, file)` → uploads to R2 under `<kind>/<uuid>.<ext>`, validates size (`MAX_IMAGE_UPLOAD_BYTES` 20 MB / `MAX_VIDEO_UPLOAD_BYTES` 200 MB) and MIME type by `kind`. Throws `MediaUploadError` (has a `.status` for the HTTP response).
- `serveMediaObject(bucket, key, request)` → `Response`, with `Range` header support (206 partial content) for video scrubbing, long-lived immutable `Cache-Control`.
- `isSafeMediaKey(key)` — path-traversal guard.
- `getPublicMediaUrl(key)` → `` `/media/${key}` ``.

**`auth/` (`src/modules/nikocms/auth`)**
- `isAdminRequest(context)` → `boolean` — used by middleware to set `Locals.isAdmin`.
- `requireAdmin(context)` → `Response | undefined` — returns a 403/401 JSON response if the request isn't same-origin or isn't authenticated; call at the top of every admin API route and return early if it's non-`undefined`.
- `startAdminSession(session, email?)` / `endAdminSession(session)`.
- `verifyAccessJwt(token, teamDomain, expectedAudience)` → verified claims or `undefined`. Fetches + caches Access's JWKS (1 hour) and imported `CryptoKey`s.
- `AccessVerificationUnavailableError` — thrown (not returned as `undefined`) when Access's JWKS endpoint itself is unreachable/invalid, so callers can distinguish "not authenticated" from "can't verify right now" (503, not 403).

**Editor client (`nikocms/editor/api.ts`, browser-only)**
- `loadDraft()` / `saveDraft(content)` — GET/PATCH `/api/admin/content`.
- `loadPublishStatus()` / `publishDraft()` — GET/POST `/api/admin/publish`.
- `uploadMedia(file, kind)` — POST `/api/admin/media`.
- `logout()` — POST `/api/admin/logout`.
- `AdminApiError` (has `.status`) — thrown on any non-OK response; UI code checks `error.status === 401` to force a reload (session expired).

These client functions hit fixed paths (`/api/admin/*`) — if your project
uses different route paths, either match these or fork `editor/api.ts`.

## Design decisions / known limitations

- **Whole-site publish only.** There's no per-section/per-collection publish
  — `publishContent` always copies the entire draft document. Simpler mental
  model; add per-section publish later only if you actually need it (it'd be
  a real schema change, not a small tweak).
- **No HTML caching layer.** Every request reads D1 directly (or re-derives
  from an already-fetched document). Fine at small content sizes (tens of
  rows/KB); revisit if/when D1 read latency actually shows up as a problem.
- **One document, one size cap.** `MAX_CONTENT_DOCUMENT_BYTES` (512 KB)
  bounds the whole site's content as a single JSON blob. Fine for a
  marketing/portfolio site's worth of copy; not the right model for
  something like a blog with hundreds of long posts.
- **No live/contextual editing.** Saving a field updates the `draft` row, not
  the currently-rendered DOM — the topbar's "Update preview" button is just
  `window.location.reload()`. This was a deliberate choice after this
  project's previous CMS (TinaCMS)'s contextual-editing support turned out to
  lag noticeably in the browser and only ever covered single-document
  collections (not list collections) — not worth the added complexity here.
- **Click-to-locate is per-section, not per-field.** See
  [step 10](#10-click-to-locate-wiring-optional-but-recommended).
- **Session-cookie auth, not stateless JWT-only.** `auth/session.ts` stores
  admin state server-side via Astro's session API (KV-backed here); the
  Cloudflare Access JWT is only checked once, at login, to populate that
  session — not re-verified on every request. This is a deliberate
  performance/complexity tradeoff, not an oversight.
