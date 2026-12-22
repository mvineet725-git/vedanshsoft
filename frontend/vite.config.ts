import react from '@vitejs/plugin-react'
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { allPageMeta, DEFAULT_OG_IMAGE, SITE_URL } from './src/lib/pageMeta.ts'

const escapeAttr = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/**
 * Search engines other than Google, and link-preview crawlers (WhatsApp,
 * Facebook, LinkedIn, Slack), do not run JavaScript, so they only ever see the
 * static tags in index.html. This writes a copy of the built index.html for every
 * public page (dist/about/index.html, dist/articles/<slug>/index.html, ...) with
 * that page's title, description, canonical URL and preview image from
 * src/lib/pageMeta.ts, and rewrites dist/index.html with the home page's. Vercel
 * serves each copy at its page's URL. The app itself is unchanged: Seo.tsx still
 * replaces these tags once React renders.
 *
 * The build fails if public/sitemap.xml and pageMeta.ts list different pages.
 */
function pageHtml(): Plugin {
  let outDir = 'dist'
  return {
    name: 'page-html',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir
    },
    closeBundle() {
      const pages = allPageMeta()
      const sitemap = readFileSync('public/sitemap.xml', 'utf8')
      const sitemapPaths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname)
      const metaPaths = pages.map((page) => page.path)
      const missing = sitemapPaths.filter((path) => !metaPaths.includes(path))
      const extra = metaPaths.filter((path) => !sitemapPaths.includes(path))
      if (missing.length || extra.length) {
        throw new Error(
          `page-html: sitemap.xml and src/lib/pageMeta.ts disagree. Not in pageMeta: ${missing.join(', ') || '-'}; not in sitemap: ${extra.join(', ') || '-'}`,
        )
      }

      // Preload the Latin Inter font on every page so it is ready by first paint. Without it the
      // swap from the fallback font re-wraps the product hero text (CLS 0.185 on /societysphere,
      // found by scripts/site-health.mjs).
      const latinFont = readdirSync(join(outDir, 'assets')).find((file) => /^inter-latin-wght-normal-.+\.woff2$/.test(file))
      if (!latinFont) throw new Error('page-html: the Latin Inter font is missing from dist/assets')
      const fontPreload = `<link rel="preload" href="/assets/${latinFont}" as="font" type="font/woff2" crossorigin />`
      const template = readFileSync(join(outDir, 'index.html'), 'utf8').replace('</head>', `  ${fontPreload}\n  </head>`)
      for (const { path, meta } of pages) {
        const url = `${SITE_URL}${path}`
        const title = escapeAttr(meta.title)
        const description = escapeAttr(meta.description)
        const image = `${SITE_URL}${meta.ogImage ?? DEFAULT_OG_IMAGE}`
        const swaps: Array<[RegExp, string]> = [
          [/<title data-static-head>[^<]*<\/title>/, `<title data-static-head>${title}</title>`],
          [/(<meta data-static-head name="description" content=")[^"]*"/, `$1${description}"`],
          [/(<meta data-static-head property="og:title" content=")[^"]*"/, `$1${title}"`],
          [/(<meta data-static-head name="twitter:title" content=")[^"]*"/, `$1${title}"`],
          [/(<meta data-static-head property="og:description" content=")[^"]*"/, `$1${description}"`],
          [/(<meta data-static-head name="twitter:description" content=")[^"]*"/, `$1${description}"`],
          [/(<meta data-static-head property="og:url" content=")[^"]*"/, `$1${url}"`],
          [/(<link data-static-head rel="canonical" href=")[^"]*"/, `$1${url}"`],
          [/(<meta data-static-head property="og:image" content=")[^"]*"/, `$1${image}"`],
          [/(<meta data-static-head name="twitter:image" content=")[^"]*"/, `$1${image}"`],
        ]
        let html = template
        for (const [pattern, replacement] of swaps) {
          if (!pattern.test(html)) throw new Error(`page-html: ${pattern} not found in index.html`)
          html = html.replace(pattern, replacement)
        }
        const dir = join(outDir, path.replace(/^\//, ''))
        mkdirSync(dir, { recursive: true })
        writeFileSync(join(dir, 'index.html'), html)
      }
    },
  }
}

/**
 * The browser blocks calls to an API address that the content security policy in vercel.json
 * does not list, which would quietly break the form and the admin area. So the build fails when
 * either is switched on for an address that is missing there. Local addresses are not checked.
 */
function apiAddressAllowed(): Plugin {
  return {
    name: 'api-address-allowed',
    apply: 'build',
    configResolved({ mode, envDir }) {
      const env = loadEnv(mode, envDir || process.cwd())
      if (env.VITE_ENQUIRY_API !== 'true' && env.VITE_ENABLE_ADMIN !== 'true') return
      const { origin, hostname } = new URL(env.VITE_API_BASE_URL || 'http://localhost:5280')
      if (hostname === 'localhost') return
      const connect = /connect-src ([^;]+);/.exec(readFileSync('vercel.json', 'utf8'))?.[1].split(' ') ?? []
      if (!connect.includes(origin)) {
        throw new Error(`api-address-allowed: add ${origin} to connect-src in vercel.json, or the browser will block the API`)
      }
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), pageHtml(), apiAddressAllowed()],
  server: {
    port: 5275,
  },
  preview: {
    port: 5275,
  },
})
