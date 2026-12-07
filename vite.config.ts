import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { isPreviewPage, pageDescription, pageTitles, type PageId } from './src/routes'

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env }
  const base = env.VITE_BASE_PATH || '/marine_calculators_web/'
  if (!base.startsWith('/') || !base.endsWith('/') || base.includes('//')) throw new Error('VITE_BASE_PATH must be an absolute path ending in /')
  const siteUrl = new URL(env.VITE_SITE_URL || 'https://rippleforecast.com/calculator/')
  if (!siteUrl.pathname.endsWith('/') || siteUrl.search || siteUrl.hash) throw new Error('VITE_SITE_URL must end in / and have no query or fragment')
  return {
  base,
  plugins: [vue(), {
    name: 'calculator-static-pages',
    apply: 'build',
    closeBundle() {
      const outDir = resolve(process.cwd(), 'dist')
      const html = readFileSync(resolve(outDir, 'index.html'), 'utf8')
      const ids = Object.keys(pageTitles) as PageId[]
      const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
      for (const id of ids) {
        const url = new URL(id === 'home' ? '' : `${id}/`, siteUrl).href
        const title = id === 'home' ? pageTitles[id] : `${pageTitles[id]} | Marine Calculators`
        const description = pageDescription(id)
        let updated = html
          .replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(title)}</title>`)
          .replace(/<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${escapeHtml(description)}" />`)
          .replace(/<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${escapeHtml(title)}" />`)
          .replace(/<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${escapeHtml(description)}" />`)
          .replace(/<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${escapeHtml(url)}" />`)
          .replace(/<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${escapeHtml(url)}" />`)
          .replace('https://rippleforecast.com/calculator/images/howth-panorama.jpg', new URL('images/howth-panorama.jpg', siteUrl).href)
          .replace('"url":"https://rippleforecast.com/calculator/"', `"url":"${url}"`)
        if (isPreviewPage(id)) updated = updated.replace('content="index,follow,max-image-preview:large"', 'content="noindex,follow"')
        const dir = id === 'home' ? outDir : resolve(outDir, id)
        mkdirSync(dir, { recursive: true })
        writeFileSync(resolve(dir, 'index.html'), updated)
      }
      const entries = ids.filter(id => !isPreviewPage(id)).map(id => `  <url><loc>${new URL(id === 'home' ? '' : `${id}/`, siteUrl).href}</loc></url>`).join('\n')
      writeFileSync(resolve(outDir, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`)
      for (const name of ['robots.txt', 'llms.txt']) {
        const path = resolve(outDir, name)
        const content = readFileSync(path, 'utf8')
        writeFileSync(path, content.replaceAll('https://rippleforecast.com/calculator/', siteUrl.href))
      }
    },
  }],
  test: {
    environment: 'jsdom',
  },
}})
