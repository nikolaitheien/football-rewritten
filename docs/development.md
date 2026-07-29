# Local development

The site is server-rendered on Cloudflare Workers (`output: "server"`,
`@astrojs/cloudflare` adapter). Local dev is a single process:

```
pnpm dev
```

This just runs `astro dev`.

## Content needs a seeded local D1 + real R2 media

Content lives in a Cloudflare D1 database, not the filesystem (see
[cms-content-model.md](./cms-content-model.md)), so local dev needs:

- A seeded local D1: `wrangler d1 migrations apply football-rewritten-cms --local`
  (see `migrations/0001_content.sql`). Without this, `/` 500s with
  `Content state "published" does not exist.`
- R2 remote bindings (`"remote": true` on the `MEDIA` binding in
  `wrangler.jsonc`), so `astro dev`/`wrangler dev` read the real uploaded
  media instead of an empty local emulation.

`wrangler dev --config dist/server/wrangler.json` (testing the built output
rather than `astro dev`) uses its own separate local D1/KV state under
`dist/server/.wrangler/state`, distinct from the project-root
`.wrangler/state` — re-run migrations against that specific config path too
whenever `dist/` is rebuilt from scratch.

## Windows rough edges

- `wrangler dev` spawns `workerd.exe` child processes that can survive
  normal termination (Ctrl+C, backgrounded-job kill) and hold file locks on
  `dist/`. If a rebuild fails with `EPERM`/`Device or resource busy` under
  `dist/server/.wrangler`, kill lingering `workerd.exe` processes
  (`taskkill //F //IM workerd.exe` or PowerShell
  `Get-Process workerd | Stop-Process -Force`) before retrying.
- `@astrojs/cloudflare`'s build command can crash on exit with a libuv
  assertion (`UV_HANDLE_CLOSING`) *after* printing "Complete!" — the build
  output in `dist/` is valid despite the non-zero exit code. Hasn't been
  confirmed whether this reproduces on Linux CI runners.

## Cloudflare adapter config

`@astrojs/cloudflare` auto-enables a Cloudflare Images binding unless told
otherwise — `imageService: "passthrough"` in `astro.config.mjs`'s adapter
config disables it, since no Images subscription/binding is provisioned
(uploaded media is stored/served as-is via R2, no on-the-fly transforms).
