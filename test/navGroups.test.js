import { test } from 'node:test'
import assert from 'node:assert/strict'
import { labelMenuItems } from '../src/menuLabels.js'
import {
  layoutDrawer, filterDrawerItems, isSectionOpen, toggleSection,
  readSectionsOpen, writeSectionsOpen, initialDrawerOpen, writeDrawerOpen,
  GROUPS_OPEN_KEY, DRAWER_OPEN_KEY
} from '../src/navGroups.js'

// A real Storage-shaped object (getItem/setItem with strings), and one that
// throws the way Safari private mode does.
function memoryStorage(seed) {
  const data = Object.assign({}, seed)
  return {
    getItem: (k) => (Object.prototype.hasOwnProperty.call(data, k) ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v) },
    data
  }
}
const throwingStorage = {
  getItem: () => { throw new Error('SecurityError') },
  setItem: () => { throw new Error('SecurityError') }
}

const shape = (layout) => layout.sections.map((s) => [s.key, s.items.map((i) => i.key)])

test('flat drawer (no groups): ungrouped first, then plain sections in first-seen order — as before', () => {
  const items = [
    { key: 'Home' },
    { key: 'Reports', group: 'Build' },
    { key: 'Jobs', group: 'Automation' },
    { key: 'Datasets', group: 'Build' },
    { key: 'Switch' }
  ]
  const layout = layoutDrawer(items)
  assert.deepEqual(shape(layout), [[null, ['Home', 'Switch']], ['Build', ['Reports', 'Datasets']], ['Automation', ['Jobs']]])
  assert.ok(layout.sections.every((s) => !s.collapsible && !s.declared), 'nothing folds in a flat drawer')
  assert.deepEqual(layout.bottom, [])
})

test('flat drawer with no group at all is one unheaded run, in the given order', () => {
  const layout = layoutDrawer([{ key: 'Tasks' }, { key: 'Orders' }])
  assert.deepEqual(shape(layout), [[null, ['Tasks', 'Orders']]])
})

test('flat drawer start state is the closed rail, whatever the browser remembered', () => {
  const s = memoryStorage({ [DRAWER_OPEN_KEY]: 'true' })
  assert.equal(initialDrawerOpen(false, false, s), false)
})

test('grouped: sections in the DECLARED order, not item order; labels and icons from the declaration', () => {
  const groups = [
    { key: 'Workspace', collapsible: false },
    { key: 'Data', label: 'Data', icon: 'db' },
    { key: 'Build' }
  ]
  const items = [
    { key: 'Reports', group: 'Build' },
    { key: 'Connections', group: 'Data' },
    { key: 'Home', group: 'Workspace' }
  ]
  const layout = layoutDrawer(items, groups)
  assert.deepEqual(shape(layout), [['Workspace', ['Home']], ['Data', ['Connections']], ['Build', ['Reports']]])
  assert.equal(layout.sections[1].icon, 'db')
  assert.equal(layout.sections[2].label, 'Build', 'label defaults to the key')
  assert.equal(layout.sections[0].collapsible, false)
  assert.equal(layout.sections[1].collapsible, true)
})

test('grouped: a section whose items were all filtered out by access is not drawn', () => {
  const groups = [{ key: 'Data' }, { key: 'Warehouse' }]
  const catalog = [{ key: 'Connections', group: 'Data' }, { key: 'Data Warehouse', group: 'Warehouse' }]
  const visible = labelMenuItems(catalog, { menus: ['Connections'] })
  assert.deepEqual(shape(layoutDrawer(visible, groups)), [['Data', ['Connections']]])
})

test('grouped: an item naming an undeclared section still shows, under a plain heading after the declared ones', () => {
  const layout = layoutDrawer([{ key: 'Problems', group: 'Monitoring' }, { key: 'Home', group: 'Workspace' }], [{ key: 'Workspace' }])
  assert.deepEqual(shape(layout), [['Workspace', ['Home']], ['Monitoring', ['Problems']]])
  assert.equal(layout.sections[1].declared, false)
  assert.equal(layout.sections[1].collapsible, false)
})

test('pin: bottom items leave the sections and go to the bottom slot, in both shapes', () => {
  const items = [{ key: 'Home' }, { key: 'Help', pin: 'bottom', group: 'Workspace' }, { key: 'Reports', group: 'Build' }]
  for (const groups of [undefined, [{ key: 'Build' }]]) {
    const layout = layoutDrawer(items, groups)
    assert.deepEqual(layout.bottom.map((i) => i.key), ['Help'])
    assert.ok(!layout.sections.some((s) => s.items.some((i) => i.key === 'Help')))
  }
})

test('keys still decide visibility: an unknown key is dropped before layout, sections do not bring it back', () => {
  const catalog = [{ key: 'Help', pin: 'bottom' }, { key: 'Typo', group: 'Data' }]
  const visible = labelMenuItems(catalog, { menus: ['Help'] })
  const layout = layoutDrawer(visible, [{ key: 'Data' }])
  assert.deepEqual(layout.sections, [])
  assert.deepEqual(layout.bottom.map((i) => i.key), ['Help'])
})

test('fold state: default open, defaultOpen:false starts folded, toggle flips and does not mutate', () => {
  const data = { key: 'Data', collapsible: true, defaultOpen: true }
  const build = { key: 'Build', collapsible: true, defaultOpen: false }
  const fixed = { key: 'Workspace', collapsible: false, defaultOpen: false }
  assert.equal(isSectionOpen(data, {}, false), true)
  assert.equal(isSectionOpen(build, {}, false), false)
  assert.equal(isSectionOpen(fixed, { Workspace: false }, false), true, 'a section that cannot fold is always open')
  const state = {}
  const next = toggleSection(state, data)
  assert.deepEqual(next, { Data: false })
  assert.deepEqual(state, {}, 'old state untouched')
  assert.deepEqual(toggleSection(next, data), { Data: true })
  assert.equal(isSectionOpen(data, { Data: false }, true), true, 'searching opens every section')
})

test('fold state is remembered per browser and survives a bad or blocked store', () => {
  const s = memoryStorage()
  assert.deepEqual(readSectionsOpen(s), {})
  writeSectionsOpen({ Data: false, Build: true }, s)
  assert.equal(s.data[GROUPS_OPEN_KEY], '{"Data":false,"Build":true}')
  assert.deepEqual(readSectionsOpen(s), { Data: false, Build: true })
  assert.deepEqual(readSectionsOpen(memoryStorage({ [GROUPS_OPEN_KEY]: '{not json' })), {})
  assert.deepEqual(readSectionsOpen(memoryStorage({ [GROUPS_OPEN_KEY]: '[1,2]' })), {})
  assert.deepEqual(readSectionsOpen(throwingStorage), {})
  assert.doesNotThrow(() => writeSectionsOpen({ Data: true }, throwingStorage))
})

test('grouped drawer: opens docked by default, remembers the rail choice, always closed on a phone', () => {
  const s = memoryStorage()
  assert.equal(initialDrawerOpen(true, false, s), true)
  writeDrawerOpen(false, s)
  assert.equal(initialDrawerOpen(true, false, s), false)
  writeDrawerOpen(true, s)
  assert.equal(initialDrawerOpen(true, false, s), true)
  assert.equal(initialDrawerOpen(true, true, s), false, 'phone')
  assert.equal(initialDrawerOpen(true, false, throwingStorage), true)
})

test('search matches label or key, case-insensitive; empty query keeps everything', () => {
  const items = [{ key: 'Datasets', label: 'Datasets' }, { key: 'sql', label: 'SQL editor' }, { key: 'Jobs' }]
  assert.deepEqual(filterDrawerItems(items, 'SQL').map((i) => i.key), ['sql'])
  assert.deepEqual(filterDrawerItems(items, 'job').map((i) => i.key), ['Jobs'])
  assert.equal(filterDrawerItems(items, '  ').length, 3)
})
