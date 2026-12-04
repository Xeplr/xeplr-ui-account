import { test } from 'node:test'
import assert from 'node:assert/strict'
import { promptFor, promptDismissedAt, dismissPrompt, PROMPT_AGAIN_DAYS } from '../src/pushPrompt.js'

const DAY = 24 * 3600 * 1000
const NOW = Date.UTC(2026, 11, 5)

test('asks on a device that can be switched on and is not; explains the Home Screen on an iPhone tab', () => {
  assert.equal(promptFor('off', null, NOW), 'enable')
  assert.equal(promptFor('install', null, NOW), 'install')
  for (const s of ['on', 'blocked', 'unsupported', 'unavailable', 'loading']) assert.equal(promptFor(s, null, NOW), null, s)
})

test('"Not now" holds for 30 days on this device, or as long as the app says', () => {
  assert.equal(PROMPT_AGAIN_DAYS, 30)
  assert.equal(promptFor('off', NOW - 29 * DAY, NOW), null)
  assert.equal(promptFor('off', NOW - 31 * DAY, NOW), 'enable')
  assert.equal(promptFor('off', NOW - 8 * DAY, NOW, 7), 'enable')
  assert.equal(promptFor('install', NOW - DAY, NOW, 7), null)
})

test('the dismissal is remembered on the device; storage that fails never throws', () => {
  const store = new Map()
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }
  assert.equal(promptDismissedAt(storage), null)
  dismissPrompt(NOW, storage)
  assert.equal(promptDismissedAt(storage), NOW)
  const broken = { getItem: () => { throw new Error('blocked') }, setItem: () => { throw new Error('blocked') } }
  assert.equal(promptDismissedAt(broken), null)
  assert.doesNotThrow(() => dismissPrompt(NOW, broken))
})
