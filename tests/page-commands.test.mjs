// apps/ui/src/lib/page-commands.ts under node (type stripping): the app's page-bar actions as page commands.
//     node --test tests/*.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { barCommands } from '../apps/ui/src/lib/page-commands.ts'

const LABEL = { open: 'Open', sent: 'Sent', done: 'Done', archived: 'Archived' }

function actions(over = {}) {
  const log = []
  let size = 1
  const a = {
    back: () => log.push('back'),
    copy: () => log.push('copy'),
    scale: { now: () => size, step: 0.05, min: 0.8, max: 1.5, set: (f) => { size = f; log.push(`scale ${f.toFixed(2)}`) } },
    later: { title: 'Lesson 3', go: () => log.push('later') },
    download: () => log.push('download'),
    alone: () => log.push('alone'),
    status: { now: 'done', settable: ['open', 'done', 'archived'], label: LABEL, set: (s) => log.push(`status ${s}`) },
    ...over,
  }
  return { a, log, setSize: (v) => { size = v } }
}

const byId = (list) => Object.fromEntries(list.map((c) => [c.id, c]))

test('every bar action is a command, and a lesson step only where there is one', () => {
  const { a } = actions()
  assert.deepEqual(barCommands(a).map((c) => c.name), [
    'Back to the list', 'Copy link', 'Larger text', 'Smaller text', 'Later lesson', 'Download for offline',
    'Open the page alone', 'Status: Open', 'Status: Done', 'Status: Archived',
  ])
  assert.equal(byId(barCommands(a))['app.later'].help, 'Lesson 3', 'the lesson title is searchable')
})

test('a status command sets that status and is not offered for the status the page has', () => {
  const { a, log } = actions()
  const c = byId(barCommands(a))
  assert.equal(c['app.status.done'].when(), false)
  assert.equal(c['app.status.archived'].when(), true)
  c['app.status.archived'].run()
  assert.deepEqual(log, ['status archived'])
  const sent = byId(barCommands({ ...a, status: { ...a.status, now: 'sent' } }))
  assert.deepEqual(['open', 'done', 'archived'].map((s) => sent[`app.status.${s}`].when()), [true, true, true], 'a sent page can take any')
  assert.equal(sent['app.status.sent'], undefined, 'Sent is not set by hand')
})

test('text size steps from the size now and stops at the bounds', () => {
  const { a, log, setSize } = actions()
  const c = byId(barCommands(a))
  c['app.text.larger'].run()
  c['app.text.larger'].run()
  assert.deepEqual(log, ['scale 1.05', 'scale 1.10'], 'each step starts from the size the previous one set')
  setSize(1.5)
  assert.equal(c['app.text.larger'].when(), false)
  assert.equal(c['app.text.smaller'].when(), true)
  setSize(0.8)
  assert.equal(c['app.text.smaller'].when(), false)
})

test('a page without a list entry has no status commands', () => {
  const { a } = actions({ status: undefined, later: undefined })
  const ids = barCommands(a).map((c) => c.id)
  assert.ok(!ids.some((i) => i.startsWith('app.status.')))
  assert.ok(!ids.includes('app.later'))
})

test('the bar commands carry the leader keys of the key map', () => {
  const { a } = actions()
  const leader = Object.fromEntries(barCommands(a).filter((c) => c.leader).map((c) => [c.id, c.leader]))
  assert.deepEqual(leader, {
    'app.back': 'b', 'app.copy': 'l', 'app.text.larger': '+', 'app.text.smaller': '-',
    'app.status.open': 'mo', 'app.status.done': 'md', 'app.status.archived': 'ma',
  })
})
