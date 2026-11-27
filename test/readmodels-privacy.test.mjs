import { test } from 'node:test'
import assert from 'node:assert/strict'
import { openStore, closeStore, seedDemoData, addRecord, bootstrapForExit, readDerivedStatus } from '../lib/db.mjs'
import { filterPublicRecords } from '../lib/privacy.mjs'

test('三出口私密隔离：filterPublicRecords 与 bootstrapForExit 强制排除 is_private=1', () => {
  const db = openStore(':memory:')
  try {
    seedDemoData(db)
    addRecord(db, {
      kind: 'lab',
      profileKey: 'sep-a',
      payload: { metricKey: 'LACTATE', value: 4.1, date: '2026-11-27', private: true, note: '私密测试记录' },
    })
    const exported = bootstrapForExit(db, 'export')
    const sepA = exported.profiles.find((p) => p.id === 'sep-a')
    assert.equal(sepA.feelings.length, 0)
    assert.ok(sepA.privateCount >= 2)
    assert.ok(!sepA.labs.some((l) => l.private || l.note === '私密测试记录'))

    const derived = readDerivedStatus(db, 'sep-a')
    assert.ok(derived.privateCount >= 2)
    assert.equal(filterPublicRecords([{ a: 1 }, { b: 2, is_private: 1 }, { c: 3, private: true }]).length, 1)
  } finally {
    closeStore(db)
  }
})
