// Bundle static routes into one local file. Keep normal Astro URLs in the deployed site.
import { readFileSync as read, writeFileSync, globSync } from 'node:fs'
const pages = {}
for (const path of globSync('**/index.html', { cwd: 'dist' })) {
  const html = read('dist/' + path, 'utf8')
  pages['/' + path.slice(0, -10)] = {
    title: html.match(/<title>(.*?)<\/title>/)[1],
    body: html
      .split('<body>')[1]
      .split('<script')[0]
      .split('</body>')[0]
      .replaceAll('href="/', 'href="#/'),
  }
}
const controls = read('src/controls.js', 'utf8')
const head = read('dist/index.html', 'utf8')
  .split('<body>')[0]
  .replace(
    /<link rel="stylesheet" href="([^"]+)">/g,
    (_, p) => '<style>' + read('dist' + p, 'utf8') + '</style>'
  )
writeFileSync(
  'dist/preview.html',
  head +
    `<body><script>
const pages=${JSON.stringify(pages).replaceAll('<', '\\u003c')}
let previous
function navigate(){
 previous?.abort()
 document.body.setAttribute("data-portable","")
 const page=pages[location.hash.slice(1).split('?')[0]]||pages['/']
 document.title=page.title
 document.body.innerHTML=page.body
 window.scrollTo(0,0)
 ${controls}
 previous=controller
}
window.addEventListener('hashchange',navigate)
navigate()
</script></body></html>`
)
