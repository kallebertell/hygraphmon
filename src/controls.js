const controller = new window.AbortController()
const $ = (selector) => document.querySelector(selector)
const key = 'kanto'
const saved = new Set()
function load() {
  try {
    const values = JSON.parse(localStorage.getItem(key) || '[]')
    if (Array.isArray(values)) {
      saved.clear()
      values.forEach((v) => saved.add(v))
    }
  } catch {}
}
const input = $('input'),
  type = $('select'),
  only = $('#only')
const portable =
  location.protocol === 'file:' || document.body.hasAttribute('data-portable')
const url = portable
  ? new URL(location.hash.slice(1) || '/', 'https://preview.local')
  : new URL(location.href)
const buttons = document.querySelectorAll('[data-fav]')
function render() {
  $('.saved output').textContent = String(saved.size)
  for (const button of buttons) {
    const on = saved.has(button.dataset.fav)
    button.setAttribute('aria-pressed', String(on))
    button.setAttribute(
      'aria-label',
      (on ? 'Unsave ' : 'Save ') + button.dataset.fav
    )
  }
  if (!only) return
  const restricted = url.searchParams.has('favorites')
  only.setAttribute('aria-pressed', String(restricted))
  let count = 0
  for (const card of document.querySelectorAll('.card')) {
    card.hidden =
      !card.dataset.name
        .toLowerCase()
        .includes(input.value.toLowerCase().trim()) ||
      (type.value !== '' &&
        !card.dataset.types.split(' ').includes(type.value)) ||
      (restricted && !saved.has(card.querySelector('button').dataset.fav))
    if (!card.hidden) count++
  }
  $('#count').textContent = count + (count === 1 ? ' entry' : ' entries')
  $('#empty').hidden = count > 0
}
for (const button of buttons)
  button.onclick = () => {
    const slug = button.dataset.fav
    if (saved.has(slug)) saved.delete(slug)
    else saved.add(slug)
    try {
      localStorage.setItem(key, JSON.stringify([...saved]))
    } catch {}
    render()
  }
if (only) {
  function update() {
    try {
      history.replaceState(
        null,
        '',
        portable ? '#' + url.pathname + url.search : url
      )
    } catch {}
    render()
  }
  only.onclick = () => {
    if (url.searchParams.has('favorites')) url.searchParams.delete('favorites')
    else url.searchParams.set('favorites', '1')
    update()
  }
  input.oninput = type.onchange = render
  $('#reset').onclick = () => {
    input.value = type.value = ''
    url.searchParams.delete('favorites')
    update()
  }
}
function refresh() {
  load()
  render()
}
window.addEventListener('pageshow', refresh, { signal: controller.signal })
window.addEventListener('storage', refresh, { signal: controller.signal })
refresh()
