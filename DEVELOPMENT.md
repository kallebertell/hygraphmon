# Kanto Atlas

Astro 6 static site for Hygraphmon Enterprise, master environment. Use Node 24 and npm ci. Run npm run dev for development or npm run portable followed by npm test and npm run preview for a production preview. The portable build also writes dist/preview.html. Artwork loads from the PokéAPI sprites repository.

## Data

- HYGRAPH_ENABLED=true loads published entries with the local HYGRAPH_READ_TOKEN. Leave the token server-side. The default build reads .env.enterprise. Use npm run dev:hobby or npm run build:hobby for the original .env project. With the flag off, the site uses sample content.
- On Hobby, Astro looks up each profile by dexNumber using PokéAPI. Responses are cached for a day under .astro/pokeapi. The published profile title, slug and introduction come from Hygraph.
- ATLAS_SAMPLE_EDITORIAL=true supplies local demo stories, authors, collections and homepage selections when the respective published list is empty. Enterprise uses ATLAS_SAMPLE_EDITORIAL=false because all editorial content is published.
- The homepage uses the slug kanto. Use lowercase hyphenated slugs. The guide currently supports 100 entries per model. Publishing requires a fresh build.
- Enterprise uses HYGRAPH_FEDERATED=true and the pokemon REST field. Mew and Mewtwo exceed the remote response limit of 500,000 bytes, so Astro fetches their stats directly from PokéAPI.

## Schema and setup

Use npm run cms:plan:enterprise with a dedicated HYGRAPH_TOKEN in .env.enterprise-setup. For Enterprise seeding, use npm run cms:seed:enterprise with a temporary HYGRAPH_SEED_TOKEN in .env.enterprise-seed. Bidirectional links require draft read and update access to Pokémon profiles. Revoke the token after use.

### Hobby only

Run npm run cms:plan with HYGRAPH_TOKEN in .env.setup. Check the target and proposed changes before npm run cms:apply. The schema matches the existing six editorial models. The CLI project ID differs from the content API URL identifier.

npm run cms:seed uses a separate temporary HYGRAPH_SEED_TOKEN in .env.seed. It checks draft and published entries, preserves existing records and only publishes IDs it created. Pass a model list name such as pokemonProfiles after -- to limit a run. Revoke the temporary token after seeding. No credentials belong in source control.
