// The top bar's logo as the way to Home (NavPage homePath / onHome) — drawn
// for real: NavTopSample bundled with esbuild (the CSS left out) and rendered
// with react-dom/server. Without homePath the logo is a plain picture, as
// before.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import fs from 'node:fs'

const here = path.dirname(fileURLToPath(import.meta.url))

async function topBar() {
  // Inside this package (node_modules/.cache), so the bundle finds react as the package does.
  const dir = path.join(here, '../node_modules/.cache')
  fs.mkdirSync(dir, { recursive: true })
  const out = path.join(dir, 'navhome-top-' + process.pid + '.mjs')
  await build({
    entryPoints: [path.join(here, '../src/designs/NavTopSample.jsx')], outfile: out, bundle: true, format: 'esm', platform: 'node',
    jsx: 'automatic', loader: { '.css': 'empty', '.png': 'empty' }, external: ['react', 'react-dom', 'react/jsx-runtime'], logLevel: 'silent',
    nodePaths: [path.join(here, '../node_modules')]
  })
  try { return (await import(out)).default } finally { fs.rmSync(out, { force: true }) }
}

const base = { user: { name: 'Asha', email: 'a@x' }, accountItems: [], accountOpen: false, toggleAccount() {}, closeAccount() {}, accountRef: { current: null }, logout() {} }

test('with homePath the logo is a link to Home; without, a plain picture', async () => {
  const TopBar = await topBar()
  const linked = renderToStaticMarkup(createElement(TopBar, { ...base, logo: '/logo.png', homePath: '/home', onHome() {} }))
  assert.match(linked, /<a href="\/home" class="xeplr-nav-home" aria-label="Home"><img src="\/logo\.png"/)
  const plain = renderToStaticMarkup(createElement(TopBar, { ...base, logo: '/logo.png' }))
  assert.doesNotMatch(plain, /xeplr-nav-home/)
  assert.match(plain, /<img src="\/logo\.png" alt="" class="xeplr-nav-logo"/)
})
