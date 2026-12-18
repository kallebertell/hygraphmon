# Kanto Atlas

Kanto Atlas is an unofficial Pokémon field guide built with Astro 6, Hygraph and [PokéAPI](https://pokeapi.co/). Browse the Pokédex, filter by type, save favorites in the browser, and follow a Pokémon from its profile into field reports and curated collections.

The demo shows how editors can write about a Pokémon without maintaining its game data. For example, an editor links a journal article to Gengar in Hygraph. The next build lists the article on Gengar’s profile and links the article back to Gengar. PokéAPI supplies the types, measurements and six base stats.

## Run locally

Use Node.js 24 and npm. From the project root, run these commands. Skip `nvm use` if Node 24 is already active.

```sh
nvm use
npm ci
npm run dev
```

Open [localhost:4321](http://localhost:4321/) or the URL Astro prints. A fresh checkout runs with sample data and needs no credentials. To try that mode in an already configured workspace, run `HYGRAPH_ENABLED=false npm run dev`. Artwork still loads from the [PokéAPI sprites repository](https://github.com/PokeAPI/sprites).

## Build and test

```sh
npm run build
npm test
npm run preview
```

Build first because the tests inspect generated HTML in `dist/`. They check internal links, content relationships, filters, favorites and the query used in each API mode.

- Deploy `dist/` to a static host. Rebuild and redeploy after publishing changes in Hygraph.
- For a single-file demo, run `npm run portable` instead of `npm run build` and open `dist/preview.html`. This file still needs internet access for artwork.

## Choose a data source

The default development and build commands select **Hygraphmon Enterprise** via the local `.env.enterprise` file. The base `.env` retains the separate Hobby settings. Use `npm run dev:hobby` or `npm run build:hobby` to switch back. With no environment files, the site uses sample content.

All editorial content is published in Hygraphmon Enterprise. The local Enterprise configuration sets `ATLAS_SAMPLE_EDITORIAL=false`.

The Enterprise project resolves the profile’s `pokemon` field through a REST Remote Source. If a response exceeds Hygraph’s 500,000-byte limit (currently Mew and Mewtwo), Astro fetches only the affected entries from PokéAPI and logs their slugs. Other GraphQL errors fail the build.

| Mode | HYGRAPH_ENABLED | HYGRAPH_FEDERATED | ATLAS_SAMPLE_EDITORIAL |
| --- | --- | --- | --- |
| Local samples | false | false | false |
| Hobby demo | true | false | true |
| Enterprise with local editorial fallback | true | true | true |
| All editorial content in Hygraph, direct PokéAPI requests | true | false | false |
| Hygraph Content Federation | true | true | false |

For CMS modes, copy [.env.example](.env.example) to `.env.enterprise` (Enterprise) or `.env` (Hobby) if the file does not exist. Set `HYGRAPH_ENDPOINT` to the High Performance Content API URL and `HYGRAPH_READ_TOKEN` to a published-only reader. Restart the dev server after changing environment variables.

The editorial fallback applies separately to authors, articles, collections and homepage selections. It replaces an **empty list** only. Publishing one article replaces the entire list of sample articles. Turn the fallback off once the editorial content is ready. CMS mode requires at least one published Pokémon profile.

## Edit the guide in Hygraph

| Model | What editors control |
| --- | --- |
| Pokémon profile | Title, URL slug, National Pokédex number, introduction and field notes |
| Journal article | Title, introduction, cover image, body, author, category and featured Pokémon |
| Author | Name, slug and biography |
| Category | Journal classification and introduction |
| Collection | Introduction and ordered Pokémon selection |
| Homepage | Pokémon of the week, featured stories and collections |

To add a profile, create a **Pokémon profile** with a unique lowercase, hyphenated slug and a valid `dexNumber`. For example, use `gengar` and `94`. Publish it, then select it under **Featured Pokémon** on a journal article. Publish the article and any linked entries. Rebuild to see the result at `/pokedex/gengar/`.

The homepage looks for the slug `kanto`. Without a matching spotlight, it features the first profile in Pokédex order. The current query reads up to 100 entries per list. Add pagination before expanding to all 151 Kanto Pokémon.

### Try the Field quiz component

In Enterprise, open **Pokémon profile → Blastoise** or **Journal article → How tall is a rumour?**. Under **Field quiz**, add a **Field question**, enter a question and answer, then drag it into position. Save and publish the parent entry and rebuild the site.

Both models share the `FieldQuestion` schema. The questions belong to each entry, so editing one quiz leaves the other unchanged. Astro renders the list below the stats or article body using native expandable answers. An empty list hides the section. The Hobby schema omits this field.

## Manage the schema and demo content

The unsuffixed CMS commands target Hobby master. Enterprise commands have the suffix `:enterprise`. Normal development and builds only need the reader. Keep all tokens in ignored environment files and out of client code.

| File | Variable | Purpose |
| --- | --- | --- |
| `.env` | `HYGRAPH_READ_TOKEN` | Read published content during builds |
| `.env.setup` | `HYGRAPH_TOKEN` | Manage schema with a Hygraph CLI token |
| `.env.seed` | `HYGRAPH_SEED_TOKEN` | Temporarily read drafts, create and publish demo entries |

### Schema changes

Review [hygraph.config.ts](hygraph.config.ts), then run `npm run cms:plan`. Verify the target and proposed changes before running `npm run cms:apply`. The CLI project ID differs from the identifier in the Content API URL.

Direct responses are cached for 24 hours in `.astro/pokeapi/`. Enterprise already has the remote source. To compare it to the schema in code, place a dedicated Enterprise CLI token in `.env.enterprise-setup` as `HYGRAPH_TOKEN` and run `npm run cms:plan:enterprise`. The Enterprise target includes the remote source automatically. Never reuse the Hobby token for Enterprise.

### Seed content

For Enterprise, use `npm run cms:seed:enterprise` with `.env.enterprise` and a temporary `.env.enterprise-seed` file. Linking articles and collections to Pokémon requires draft read and update permissions for Pokémon profiles because these relations are bidirectional. The seed checkpoints are isolated by project.

`npm run cms:seed` **creates and publishes entries** using [src/sample.js](src/sample.js). To limit a run to one model, use a command such as `npm run cms:seed -- articles`. Seed dependencies first, in this order.

1. `pokemonProfiles`, `authors`, `categories`
2. `articles`, `collections`
3. `homepages`

The [seed script](scripts/seed.js) checks both draft and published entries, skips existing matches and records newly created IDs in `.env.seed-pending` for retries. It stops at 100 entries to avoid missing duplicates. Revoke the temporary token after seeding. The script checks the project endpoint before writing.

## Code map

- [src/guide.js](src/guide.js) queries Hygraph, resolves Pokémon data and joins editorial relationships.
- [src/pages/[...path].astro](src/pages/%5B...path%5D.astro) generates the homepage, directories and detail pages.
- [src/controls.js](src/controls.js) handles search, type filtering and saved favorites.
- [src/style.css](src/style.css) defines the responsive layout and type colors.
- [tests/atlas.test.js](tests/atlas.test.js) covers the data model and generated site.
