## Development

```
pnpm dev
```

runs `astro dev`. Content lives in a Cloudflare D1 database, not the
filesystem — local dev needs a seeded local D1 and R2 remote bindings
before `/` will render. Never edit content by hand in files/markdown; it's
all in D1.

Full local setup, Windows-specific rough edges, and Cloudflare adapter
config: [docs/development.md](docs/development.md).

## Content & the CMS (nikocms)

This project's content is edited through a custom-built, Cloudflare-native
CMS called **nikocms** (`src/modules/nikocms/`), not TinaCMS or markdown
files. This project's schema lives in `src/schemas/cms.ts`.

- What's stored, how, and collection-by-collection notes:
  [docs/cms-content-model.md](docs/cms-content-model.md)
- How nikocms itself (auth, admin UI, live preview) is put together:
  [docs/cms-editor.md](docs/cms-editor.md)
- Structured data / SEO: [docs/seo.md](docs/seo.md)

Full index: [docs/README.md](docs/README.md).

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)
