import react from '@vitejs/plugin-react'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import { PRODUCTS } from './src/lib/products.ts'

// Keep in step with SITE_URL in src/components/Seo.tsx.
const SITE_URL = 'https://www.vedanshsoft.com'

const escapeAttr = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/**
 * Link-preview crawlers (WhatsApp, Facebook, LinkedIn, Slack) do not run
 * JavaScript, so they only ever see the static tags in index.html. This writes
 * a copy of the built index.html for each product page (dist/societysphere/
 * index.html, dist/educationsphere/index.html) with that product's title,
 * description, canonical URL and preview image in the static tags, so a shared
 * product link shows the product card. The app itself is unchanged: Seo.tsx
 * still replaces these tags once React renders.
 */
function productPageHtml(): Plugin {
  let outDir = 'dist'
  return {
    name: 'product-page-html',
    apply: 'build',
    configResolved(config) {
      outDir = config.build.outDir
    },
    closeBundle() {
      const template = readFileSync(join(outDir, 'index.html'), 'utf8')
      for (const product of Object.values(PRODUCTS)) {
        const url = `${SITE_URL}${product.path}`
        const title = escapeAttr(product.seoTitle)
        const description = escapeAttr(product.seoDescription)
        const swaps: Array<[RegExp, string]> = [
          [/<title data-static-head>[^<]*<\/title>/, `<title data-static-head>${title}</title>`],
          [/(<meta data-static-head name="description" content=")[^"]*"/, `$1${description}"`],
          [/(<meta data-static-head property="og:title" content=")[^"]*"/, `$1${title}"`],
          [/(<meta data-static-head name="twitter:title" content=")[^"]*"/, `$1${title}"`],
          [/(<meta data-static-head property="og:description" content=")[^"]*"/, `$1${description}"`],
          [/(<meta data-static-head name="twitter:description" content=")[^"]*"/, `$1${description}"`],
          [/(<meta data-static-head property="og:url" content=")[^"]*"/, `$1${url}"`],
          [/(<meta data-static-head property="og:image" content=")[^"]*"/, `$1${SITE_URL}${product.ogImage}"`],
          [/(<meta data-static-head name="twitter:image" content=")[^"]*"/, `$1${SITE_URL}${product.ogImage}"`],
        ]
        let html = template
        for (const [pattern, replacement] of swaps) {
          if (!pattern.test(html)) throw new Error(`product-page-html: ${pattern} not found in index.html`)
          html = html.replace(pattern, replacement)
        }
        const dir = join(outDir, product.path.replace(/^\//, ''))
        mkdirSync(dir, { recursive: true })
        writeFileSync(join(dir, 'index.html'), html)
      }
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), productPageHtml()],
  server: {
    port: 5275,
  },
  preview: {
    port: 5275,
  },
})
