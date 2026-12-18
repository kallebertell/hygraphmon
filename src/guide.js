import { sampleData, statNames } from './sample.js'

const quizFields = 'fieldQuiz(first:100) { question answer }'
const remoteFields = `pokemon {
      id name height weight types { type { name } }
      stats { base_stat stat { name } }
    }`
export const query = `query Guide {
  pokemonProfiles(stage:PUBLISHED, first:100, orderBy:dexNumber_ASC) {
    title slug intro dexNumber notes { text }
    ${quizFields}
    ${remoteFields}
  }
  authors(stage:PUBLISHED,first:100) { title slug bio { text } }
  articles(stage:PUBLISHED,first:100) {
    title slug intro cover { url } body { text }
    ${quizFields}
    author { slug } category { title } subjects(first:100) { dexNumber }
  }
  collections(stage:PUBLISHED,first:100) { title slug intro members(first:100) { dexNumber } }
  homepages(stage:PUBLISHED,first:1,where:{slug:"kanto"}) {
    slug title intro spotlight { dexNumber } stories { slug } picks { slug }
  }
}`
export async function fetchGuide(endpoint, token, federated = false) {
  if (!endpoint) throw Error('HYGRAPH_ENDPOINT is required in CMS mode')
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: 'Bearer ' + token }),
    },
    body: JSON.stringify({
      query: federated ? query : query.replace(remoteFields, '').replaceAll(quizFields, ''),
    }),
    signal: AbortSignal.timeout(30000),
  })
  if (!response.ok) throw Error('Hygraph HTTP ' + response.status)
  const { data, errors } = await response.json()
  if (errors?.length) {
    const oversized = oversizedProfiles(data, errors, federated)
    console.warn('Hygraph payload limit. Fetching directly from PokéAPI:', oversized.map(p=>p.slug).join(', '))
    await enrich(oversized)
  }
  if (!federated) await enrich(data.pokemonProfiles)
  return data
}

// Hygraph can return valid editorial data alongside per-profile REST errors.
// Only recover known payload-limit errors. Fail on permissions or schema drift.
export function oversizedProfiles(data, errors, federated) {
  return errors.map(({message, path}) => {
    const [root, index, field] = path ?? []
    const profile = data?.pokemonProfiles?.[index]
    if (!federated || root !== 'pokemonProfiles' || !Number.isInteger(index) ||
        field !== 'pokemon' || path.length !== 3 || !profile || profile.pokemon != null ||
        !message.includes('response exceeds max payload size')) {
      throw Error(message)
    }
    return profile
  })
}

// Hobby projects resolve the REST data in Astro. Cache only the fields we use.
export async function enrich(profiles) {
  const { mkdir, readFile, writeFile } = await import('node:fs/promises')
  const dir = '.astro/pokeapi'
  await mkdir(dir, { recursive: true })
  const pending = [...profiles]
  async function worker() {
    while (pending.length) {
      const row = pending.shift()
      const id = row.dexNumber
      if (!Number.isSafeInteger(id) || id < 1) throw Error('Invalid dex number')
      const file = dir + '/' + id + '.json'
      try {
        const cached = JSON.parse(await readFile(file, 'utf8'))
        if (cached.data.id === id && Date.now() - cached.time < 86400000) {
          row.pokemon = cached.data
          continue
        }
      } catch (e) {
        if (e.code !== 'ENOENT' && !(e instanceof SyntaxError)) throw e
      }
      const res = await fetch('https://pokeapi.co/api/v2/pokemon/' + id + '/', {
        signal: AbortSignal.timeout(30000),
      })
      if (!res.ok) throw Error('PokéAPI ' + id + ' HTTP ' + res.status)
      const {
        id: actual,
        name,
        height,
        weight,
        types,
        stats,
      } = await res.json()
      if (id !== actual) throw Error('Unexpected PokéAPI result for ' + id)
      row.pokemon = { id, name, height, weight, types, stats }
      await writeFile(
        file,
        JSON.stringify({ time: Date.now(), data: row.pokemon })
      )
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker))
}
export function normalize(data) {
  const { authors, articles, collections, homepages, pokemonProfiles } = data
  if (!pokemonProfiles?.length) throw Error('No published Pokémon profiles')
  for (const rows of [authors, articles, collections, pokemonProfiles])
    for (const { slug } of rows) {
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug))
        throw Error('Invalid URL slug ' + slug)
    }
  const profiles = pokemonProfiles.map(({ pokemon: p, ...profile }) => {
    if (p?.id !== profile.dexNumber)
      throw Error('Federation failed for ' + profile.slug)
    const stats = statNames.map(
      (name) => p.stats.find((s) => s.stat.name === name)?.base_stat
    )
    if (!stats.every(Number.isFinite))
      throw Error('Incomplete stats for ' + profile.slug)
    return {
      ...profile,
      stats,
      types: p.types.map((t) => t.type.name),
      height: p.height / 10,
      weight: p.weight / 10,
    }
  })
  const find = (list, refs, key = 'slug') =>
    refs?.map((ref) => list.find((x) => x[key] === ref[key])).filter(Boolean) ??
    []
  const journal = articles.map((a) => ({
    ...a,
    writer: authors.find((w) => w.slug === a.author?.slug),
    entries: find(profiles, a.subjects, 'dexNumber'),
  }))
  const sets = collections.map((c) => ({
    ...c,
    entries: find(profiles, c.members, 'dexNumber'),
  }))
  const home = homepages[0]
  const featured =
    profiles.find((p) => p.dexNumber === home?.spotlight?.dexNumber) ??
    profiles[0]
  return {
    profiles,
    authors,
    journal,
    sets,
    featured,
    home,
    stories: home ? find(journal, home.stories) : journal,
    picks: home ? find(sets, home.picks) : sets,
  }
}
export async function guide(env) {
  if (env.HYGRAPH_ENABLED !== 'true') {
    console.info('Kanto Atlas · local samples')
    return normalize(sampleData())
  }
  console.info('Kanto Atlas · Hygraph', env.HYGRAPH_FEDERATED === 'true' ? 'federated' : 'direct')
  const data = await fetchGuide(
    env.HYGRAPH_ENDPOINT,
    env.HYGRAPH_READ_TOKEN,
    env.HYGRAPH_FEDERATED === 'true'
  )
  if (env.ATLAS_SAMPLE_EDITORIAL === 'true') {
    const samples = sampleData()
    for (const key of ['articles', 'authors', 'collections', 'homepages']) {
      if (!data[key].length) data[key] = samples[key]
    }
  }
  return normalize(data)
}
