import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync, globSync } from 'node:fs'
import { Window } from 'happy-dom'
import { sampleData } from '../src/sample.js'
import { normalize } from '../src/guide.js'
test('editor order and links survive normalization', () => {
  const data = sampleData()
  data.homepages[0].stories.reverse()
  const atlas = normalize(data)
  assert.equal(atlas.stories[0].slug, 'scale')
  assert.equal(atlas.featured.slug, 'gengar')
  for (const p of atlas.profiles) {
    assert.ok(atlas.journal.some((a) => a.entries.includes(p)))
    assert.ok(atlas.sets.some((c) => c.entries.includes(p)))
  }
  data.pokemonProfiles[0].pokemon = null
  assert.throws(() => normalize(data), /Federation/)
})
test('all generated internal links resolve', () => {
  const pages = Array.from(globSync('dist/**/index.html'))
  assert.ok(pages.length >= 5)
  for (const path of pages) {
    const html = readFileSync(path, 'utf8')
    for (const [, route] of html.matchAll(/href="(\/[^"?]*)/g)) {
      assert.ok(
        existsSync('dist' + route + (route.endsWith('/') ? 'index.html' : '')),
        path + ' ' + route
      )
    }
  }
})
test('search, type filter, saved-only, reset and persisted favorites', () => {
  const w = new Window({
    url: 'https://test.local/pokedex/',
    settings: {
      disableJavaScriptFileLoading: true,
      disableCSSFileLoading: true,
      disableIframePageLoading: true,
      disableJavaScriptEvaluation: true,
    },
  })
  try {
    const doc = w.document
    doc.body.innerHTML = readFileSync('dist/pokedex/index.html', 'utf8')
      .split('<body>')[1]
      .split('<script')[0]
    const run = () =>
      new Function(
        'window',
        'document',
        'localStorage',
        'location',
        'history',
        readFileSync('src/controls.js', 'utf8')
      )(w, doc, w.localStorage, w.location, w.history)
    const $ = (s) => doc.querySelector(s)
    run()
    const total = doc.querySelectorAll('.card').length
    assert.ok(total > 0)
    const card = $('.card')
    $('input').value = card.querySelector('small').textContent
    $('input').oninput()
    assert.equal($('#count').textContent, '1 entry')
    $('select').value = card.dataset.type
    $('select').onchange()
    assert.equal($('#count').textContent, '1 entry')
    card.querySelector('button').click()
    $('#only').click()
    assert.equal(w.location.search, '?favorites=1')
    run()
    assert.equal($('.saved output').textContent, '1')
    card.querySelector('button').click()
    assert.equal($('#empty').hidden, false)
    $('#reset').click()
    assert.equal(doc.querySelectorAll('.card:not([hidden])').length, total)
  } finally {
    w.close()
  }
})
test('Hobby mode uses PokéAPI while federation resolves data in one query', async (t) => {
  const { fetchGuide } = await import('../src/guide.js')
  const requests = []
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    requests.push(JSON.parse(options.body).query)
    return Response.json({ data: { pokemonProfiles: [] } })
  })
  await fetchGuide('https://example.invalid', 'test', false)
  await fetchGuide('https://example.invalid', 'test', true)
  assert.doesNotMatch(requests[0], /pokemon\s*\{/)
  assert.doesNotMatch(requests[0], /fieldQuiz/)
  assert.equal(requests[1].match(/fieldQuiz/g)?.length, 2)
  assert.match(requests[1], /pokemon\s*\{/)
})
test('only oversized remote responses use direct lookups', async () => {
  const { oversizedProfiles } = await import('../src/guide.js')
  const row = { slug: 'mew', dexNumber: 151, pokemon: null }
  const data = { pokemonProfiles: [{slug:'gengar',pokemon:{id:94}},row] }
  const error = {
    message: "error fetching remote field 'pokemon': response exceeds max payload size of 500000 bytes",
    path: ['pokemonProfiles', 1, 'pokemon']
  }
  assert.deepEqual(oversizedProfiles(data,[error],true), [row])
  assert.throws(()=>oversizedProfiles(data,[error],false))
  assert.throws(()=>oversizedProfiles(data,[{...error,message:'not allowed'}],true))
  assert.throws(()=>oversizedProfiles(data,[{...error,path:['articles',1,'pokemon']}],true))
})
test('field quizzes preserve editorial order on profiles and articles', () => {
  const data = sampleData()
  const quiz = [
    { question: 'Second?', answer: 'Two' },
    { question: 'First?', answer: 'One' },
  ]
  data.pokemonProfiles[0].fieldQuiz = quiz
  data.articles[0].fieldQuiz = [...quiz].reverse()
  const atlas = normalize(data)
  assert.deepEqual(atlas.profiles[0].fieldQuiz, quiz)
  assert.deepEqual(atlas.journal[0].fieldQuiz, [...quiz].reverse())
})
