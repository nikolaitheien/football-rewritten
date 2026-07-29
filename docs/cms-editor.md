# nikocms: auth & admin UI

nikocms's folder structure is feature-sliced, not layered (`content/`,
`media/`, `auth/`, `editor/` — not `models/`/`api/`/`admin/`) — each slice
owns whatever it needs (its own `models/`, `api.ts`, `components/`, etc.),
matching this project's preference for feature-slicing over technical-layer
folders wherever Astro's own file-based routing doesn't force otherwise:

- `content/` — the schema DSL (`models/`) plus the D1 draft/published store
  (`loadContent`/`saveContent`/`publishContent`/`hasUnpublishedContent`) —
  see [cms-content-model.md](./cms-content-model.md).
- `media/` — R2 upload (`storeMediaObject`) and serving (`serveMediaObject`,
  with byte-range/206 support for video scrubbing) under `/media/<key>`.
- `auth/` — session-cookie admin auth (`isAdminRequest`/`requireAdmin`/
  `startAdminSession`) and independent server-side Cloudflare Access JWT
  verification (`verifyAccessJwt`, defense in depth on top of Access's own
  edge challenge).
- `editor/` — the Svelte 5 admin UI: `AdminShell` (topbar + sidebar
  composition, publish/save status), `AdminSidebar` (schema-driven —
  iterates `schema.collections` and renders one accordion per collection,
  singleton fields flat or list items via drag-and-drop reordering), and
  the actual field-type registry (`FieldInput.svelte` dispatches on
  `field.fieldType` to `fields/TextField.svelte` etc. — this registry, and
  the fact that it's schema-generic rather than one hand-written form per
  field, is nikocms's main improvement over the sibling `sandra-portfolio`
  project's hand-rolled admin, which hand-writes one form component per
  field). `src/lib/admin-loader.ts` is the one file that wires this
  project's concrete `cmsSchema` into nikocms's generic `mountAdminShell` —
  nikocms itself never imports it.

## Auth flow

`src/middleware.ts` sets `Astro.locals.isAdmin` on every request.
`src/pages/admin.ts` is the login route: in dev (`import.meta.env.DEV`) it
serves a plain email-form login page (no real Access needed locally); in
production it requires a valid `Cf-Access-Jwt-Assertion` header, verified
against `ACCESS_TEAM_DOMAIN`/`POLICY_AUD`, with the email checked against
`ADMIN_EMAILS` (all three set as `vars` in `wrangler.jsonc`). Production
auth is live: a self-hosted Cloudflare Access Application (same Zero Trust
team as sibling project `sandra-portfolio` — one team per account) is
scoped to `football-rewritten.nikolaitheien.workers.dev/admin`
specifically, confirmed via the Cloudflare API to correctly gate only that
path (not the whole site) — contrary to an initial (incorrect) assumption
that `*.workers.dev` domains can't be path-scoped in Access, since
Cloudflare's own zone hosts them; sandra-portfolio's working config proved
otherwise, and football-rewritten's app mirrors it exactly (One-Time PIN +
Google IdPs, single-email allow policy).
`/api/admin/{content,publish,media,logout}` all gate on the same session
via `requireAdmin`.

## Live preview & publishing

There is no live/contextual editing of the rendered page — admin edits go
through the sidebar's debounced autosave into the `draft` D1 row, and the
actual page only reflects them after a reload (the topbar's "Update
preview" button does exactly that). Anonymous-visitor HTML stays
byte-identical to a non-admin render: `data-cms-collection` attributes
(used for click-to-locate — clicking a page section opens/scrolls the
matching sidebar accordion) are only emitted when `isAdmin` is true,
threaded as a plain `isAdmin` prop through every section component from
`index.astro`.
