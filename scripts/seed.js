import { sampleData } from '../src/sample.js'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
const endpoint = process.env.HYGRAPH_ENDPOINT
const token = process.env.HYGRAPH_SEED_TOKEN
const reader = process.env.HYGRAPH_READ_TOKEN
const enterprise = process.env.ATLAS_TARGET === 'enterprise'
const expected = enterprise
  ? 'https://eu-west-2.cdn.hygraph.com/content/cmxc0x2lu0g0t06utfk2mybic/master'
  : 'https://eu-west-2.cdn.hygraph.com/content/cmxb2k05s0d5706utihco0ann/master'
if (
  !token ||
  !reader ||
  endpoint !== expected
)
  throw Error('Check Hygraphmon endpoint and temporary token')
async function request(query, variables = {}, auth = token, attempt = 0) {
  await new Promise((resolve) => setTimeout(resolve, 350))
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + auth,
    },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(60000),
  })
  if (response.status === 429 && attempt < 5) {
    const delay = Math.max(
      Number(response.headers.get('retry-after')) || 0,
      2 ** attempt
    )
    await new Promise((resolve) => setTimeout(resolve, delay * 1000))
    return request(query, variables, auth, attempt + 1)
  }
  if (!response.ok) {
    const error = await response.json().catch(() => ({}))
    const reason = JSON.stringify(error.errors ?? error.message ?? {})
    throw Error('HTTP ' + response.status + ' ' + reason.slice(0,400))
  }
  const { data, errors } = await response.json()
  if (errors?.length) throw Error(errors.map((e) => e.message).join('\n'))
  return data
}
const data = sampleData()
const pendingFile = enterprise ? '.env.enterprise-pending' : '.env.seed-pending'
const pending = existsSync(pendingFile)
  ? JSON.parse(readFileSync(pendingFile, 'utf8'))
  : {}
function checkpoint() {
  writeFileSync(pendingFile, JSON.stringify(pending), { mode: 0o600 })
}
const models = {
  pokemonProfiles: 'PokemonProfile',
  authors: 'Author',
  categories: 'Category',
  articles: 'Article',
  collections: 'Collection',
  homepages: 'Homepage',
}
function input(row) {
  const { pokemon, ...fields } = row
  for (const key of ['bio', 'body'])
    if (fields[key])
      fields[key] = {
        children: fields[key].text
          .split('\n\n')
          .map((text) => ({ type: 'paragraph', children: [{ text }] })),
      }
  for (const key of [
    'author',
    'category',
    'subjects',
    'members',
    'spotlight',
    'stories',
    'picks',
  ])
    if (fields[key]) {
      const { slug } = fields[key]
      fields[key] = { connect: slug ? { slug } : fields[key] }
    }
  return fields
}
for (const [list, model] of Object.entries(models)) {
  if (process.argv[2] && list !== process.argv[2]) continue
  const fields = list === 'pokemonProfiles' ? 'id slug dexNumber' : 'id slug'
  const entries = async (stage, auth) => {
    const rows = (
      await request(
        '{' + list + '(stage:' + stage + ',first:100){' + fields + '}}',
        {},
        auth
      )
    )[list]
    if (rows.length >= 100) throw Error('Check pagination before seeding')
    return rows
  }
  const published = await entries('PUBLISHED', reader)
  const existing = await entries('DRAFT', token)
  for (const row of data[list]) {
    if (process.argv[3] && process.argv[3] !== row.slug) continue
    const key = model + '/' + row.slug
    const matches = (x) =>
      x.slug === row.slug ||
      (list === 'pokemonProfiles' && x.dexNumber === row.dexNumber)
    if (published.some(matches)) {
      console.log('Already published', key)
      continue
    }
    const previous = existing.find(matches)
    if (previous && previous.id !== pending[key]) {
      console.log('Preserved', key)
      continue
    }
    if (!pending[key]) {
      const result = await request(
        'mutation Create($data:' +
          model +
          'CreateInput!){entry:create' +
          model +
          '(data:$data){id}}',
        { data: input(row) }
      )
      pending[key] = result.entry.id
      checkpoint()
    }
    const pub = await request(
      'mutation Publish($id:ID!){entry:publish' +
        model +
        '(where:{id:$id},to:[PUBLISHED]){id}}',
      { id: pending[key] }
    )
    if (pub.entry.id !== pending[key]) throw Error('Publish failed ' + key)
    delete pending[key]
    checkpoint()
    console.log('Published', key)
  }
}
