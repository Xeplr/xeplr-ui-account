// The Tasks button beside the bell (TasksButton, NavPage `tasks`) — drawn for
// real: NavTopSample bundled with esbuild and rendered with react-dom/server.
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
  const dir = path.join(here, '../node_modules/.cache')
  fs.mkdirSync(dir, { recursive: true })
  const out = path.join(dir, 'tasks-top-' + process.pid + '.mjs')
  await build({
    entryPoints: [path.join(here, '../src/designs/NavTopSample.jsx')], outfile: out, bundle: true, format: 'esm', platform: 'node',
    jsx: 'automatic', loader: { '.css': 'empty', '.png': 'empty' }, external: ['react', 'react-dom', 'react/jsx-runtime'], logLevel: 'silent',
    nodePaths: [path.join(here, '../node_modules')]
  })
  try { return (await import(out)).default } finally { fs.rmSync(out, { force: true }) }
}

const base = { user: { name: 'Asha', email: 'a@x' }, accountItems: [], accountOpen: false, toggleAccount() {}, closeAccount() {}, accountRef: { current: null }, logout() {} }

test('the Tasks button: beside the bell, its count, red when one is urgent, hidden without tasks', async () => {
  const Nav = await topBar()
  const draw = (extra) => renderToStaticMarkup(createElement(Nav, { ...base, notifications: { count: 2, onClick() {} }, ...extra }))
  const none = draw({})
  assert.ok(!none.includes('xeplr-nav-tasks'), 'no tasks given: no button')
  const three = draw({ tasks: { count: 3, onClick() {} } })
  assert.match(three, /xeplr-nav-tasks[\s\S]*>3<\/span>/, 'the number waiting')
  assert.ok(three.indexOf('xeplr-nav-tasks') < three.indexOf('unread notifications'), 'before the bell')
  assert.ok(!three.includes('is-urgent'))
  const urgent = draw({ tasks: { count: 12, urgent: true, onClick() {} } })
  assert.match(urgent, /class="xeplr-nav-badge is-urgent">9\+</, 'urgent: a red badge, 9+ past nine')
  assert.match(urgent, /aria-label="12 tasks waiting for you, some urgent"/)
  const empty = draw({ tasks: { count: 0, urgent: true, onClick() {} } })
  assert.ok(empty.includes('aria-label="Tasks"') && !empty.includes('xeplr-nav-badge is-urgent'), 'nothing waiting: the button, no badge')
})
