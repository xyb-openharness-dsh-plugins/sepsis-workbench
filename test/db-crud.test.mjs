import { test } from 'node:test'
import assert from 'node:assert/strict'
import { openStore, closeStore, seedDemoData, readBootstrap, createSubject, deleteSubject, addRecord, listSubjects } from '../lib/db.mjs'

test('SQLite 演示种子播种 + 3 组 10 指标 + 新建/写入/删除闭环', () => {
  const db = openStore(':memory:')
  try {
    const res = seedDemoData(db)
    assert.equal(res.skipped, false)
    assert.equal(res.profiles, 2)

    const boot = readBootstrap(db)
    assert.equal(boot.METRIC_GROUPS.length, 3)
    assert.equal(boot.METRIC_DEFS.length, 10)
    assert.equal(boot.profiles[0].episodes[0].doorToAbxMin, 38)

    const created = createSubject(db, { name: '周磊', ageYears: 58, tag: '胆道感染脓毒症随访', peakTempC: 39.1, minMapMmhg: 61, doorToAbxMin: 44 })
    assert.equal(created.ok, true)
    assert.equal(listSubjects(db).length, 3)

    const labRes = addRecord(db, { kind: 'lab', profileKey: created.profileKey, payload: { metricKey: 'LACTATE', value: 3.4, unit: 'mmol/L', date: '2026-11-27' } })
    assert.equal(labRes.ok, true)
    const epRes = addRecord(db, { kind: 'episode', profileKey: created.profileKey, payload: { peakTempC: 39.1, minMapMmhg: 61, doorToAbxMin: 44 } })
    assert.equal(epRes.ok, true)
    const trRes = addRecord(db, { kind: 'treatment', profileKey: created.profileKey, payload: { courseKind: 'abx_empiric', title: '美罗培南 1g q8h IV', startDate: '2026-11-27' } })
    assert.equal(trRes.ok, true)

    const hospRes = addRecord(db, {
      kind: 'emergency_hospitals',
      profileKey: created.profileKey,
      payload: { list: [{ id: 'h1', rank: 1, pathwayGroup: 'er_icu', name: '示范急诊复苏中心', dept: '急诊抢救室 / EICU', doctor: '张主任', phone: '010-8000-1120', capabilityVerified: true }] },
    })
    assert.equal(hospRes.ok, true)

    const scoreRes = addRecord(db, {
      kind: 'unified_score',
      profileKey: created.profileKey,
      payload: {
        inputs: { date: '2026-11-30', bodyTempC: 38.9, sbpMmhg: 92, mapMmhg: 61, respRate: 24, heartRate: 112, spo2Pct: 93, lactate: 3.6, pct: 12.4, platelets: 98, creatinineUmol: 148, mentalChanged: true },
        labsToSave: [{ metricKey: 'LACTATE', value: 3.6, unit: 'mmol/L' }, { metricKey: 'PCT', value: 12.4, unit: 'ng/mL' }, { metricKey: 'MAP', value: 61, unit: 'mmHg' }],
      },
    })
    assert.equal(scoreRes.ok, true)

    const afterBoot = readBootstrap(db)
    const createdProf = afterBoot.profiles.find((p) => p.id === created.profileKey)
    assert.equal(createdProf.emergencyHospitals.length, 1)
    assert.equal(createdProf.emergencyHospitals[0].pathwayGroup, 'er_icu')
    assert.equal(createdProf.scoreInputs.lactate, 3.6)
    assert.ok(createdProf.labs.some((l) => l.metricKey === 'PCT' && l.value === 12.4))

    const del = deleteSubject(db, created.profileKey)
    assert.equal(del.ok, true)
    assert.equal(listSubjects(db).length, 2)
  } finally {
    closeStore(db)
  }
})
