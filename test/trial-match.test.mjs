import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runInNewContext } from 'node:vm'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))

function loadTrialMatch() {
  const code = readFileSync(join(ROOT, 'prototypes/v0.1/trial-match.js'), 'utf8')
  const sandbox = { window: {} }
  runInNewContext(code, sandbox)
  return sandbox.window.TrialMatch
}

test('TrialMatch：健康志愿者硬排除 pct=0、不足2项 pct=null、三态标 ?', () => {
  const TM = loadTrialMatch()
  const hv = TM.matchTrial({
    title: 'Phase 1 PK of Antimicrobial Peptide in Healthy Volunteers',
    rawStudyType: 'INTERVENTIONAL',
    overallStatus: 'RECRUITING',
    healthyVolunteers: true,
  }, { type: 'all', region: 'all', phase: 'all' })
  assert.equal(hv.pct, 0)
  assert.equal(hv.tier, '硬性条件不满足')

  const sepStudy = TM.matchTrial({
    title: 'Multicenter Phase 3 Study of Early Bundle Resuscitation for Septic Shock',
    rawStudyType: 'INTERVENTIONAL',
    overallStatus: 'RECRUITING',
    hasChinaSite: true,
  }, { type: 'interventional', region: 'china', phase: 'resuscitation' })
  assert.equal(sepStudy.pct, 100)
  assert.equal(sepStudy.tier, '字段都对得上')

  const sparse = TM.matchTrial({
    title: 'Sepsis Biomarker Observational Registry',
  }, { type: 'interventional', region: 'all', phase: 'deescalation' })
  assert.equal(sparse.pct, null)
  assert.equal(sparse.tier, '需补充信息')
  assert.ok(sparse.unknownCount >= 2)
})
