/* CX-003 · 脓毒症与严重感染（Sepsis）临床试验粗筛纯函数（小清源宝 SepsisPal · 仅展示层计算）
 * 红线约束：
 *   1. 判据只来自快照真实字段（title/conditions/studyType/overallStatus/hasChinaSite/healthyVolunteers）；未结构化项标 '?' 不进已对照分母；
 *   2. 可对照项不足 2 条不出百分数（pct = null，归入「需补充信息」）；
 *   3. 待确认（'?'）按 0 符合计，不进已对照分母；
 *   4. 受试人群红线：健康人群 / 预防性疫苗试验一律判「硬性条件不满足」（pct: 0, tier: '硬性条件不满足'）；
 *   5. 符合度 pct 只在展示层计算，不称"入选资格"或"疗效预测"；
 *   6. 登记状态一律标注「未核实，以官方登记页与主诊医生为准 · 快照 2026-11-27」。
 */
;(function (global) {
  'use strict'

  var RELEVANT = /sepsis|septic\s+shock|bacteremi|bloodstream\s+infection|crbsi|endotox|procalcitonin|lactate|脓毒症|败血症|感染性休克|血流感染/i

  function items(facts, prefs) {
    var out = []
    var title = String((facts && (facts.fullTitle || facts.title)) || '')
    var conds = Array.isArray(facts && facts.conditions) ? facts.conditions.join(' / ') : String((facts && facts.conditions) || '')
    var haystack = title + ' ' + conds
    var rawType = String((facts && (facts.rawStudyType || facts.studyType)) || '')
    var status = String((facts && (facts.overallStatus || facts.status)) || '')
    var hasChina = Boolean(facts && facts.hasChinaSite)
    var prefType = prefs && prefs.type ? String(prefs.type) : 'all'
    var prefRegion = prefs && prefs.region ? String(prefs.region) : 'all'
    var prefPhase = prefs && prefs.phase ? String(prefs.phase) : 'all'

    /* ① 疾病相关性（硬性条件） */
    var relOk = Boolean(facts && facts.isSepsisSpecific) || RELEVANT.test(haystack)
    out.push({
      state: relOk ? '✓' : '✕',
      label: '与本台疾病相关（脓毒症 Sepsis / 感染性休克 / 严重血流感染）',
      hard: true,
      got: '题目「' + (title.length > 48 ? title.slice(0, 48) + '…' : title) + '」',
      req: '登记题目或适应症字段包含 Sepsis / Septic Shock / Bloodstream Infection 相关词条'
    })

    /* ①b 受试人群红线：健康人群 / 预防性疫苗试验不是脓毒症患者研究 */
    var healthyPop = Boolean(facts && facts.healthyVolunteers) ||
      /healthy\s+(volunteer|participant|female|male|adult|child|subject|women|men)s?|健康(人群|志愿者|受试者)/i.test(haystack + ' ' + title)
    var prophVaccine = /vaccin|疫苗/i.test(haystack + ' ' + title) &&
      /immunogenicity|prophylactic|preventive|phase\s*1\s*healthy|免疫原性|预防性/i.test(haystack + ' ' + title) &&
      !/sepsis|septic\s+shock/i.test(title)
    if (healthyPop || prophVaccine) {
      out.push({
        state: '✕',
        label: '受试人群为脓毒症/严重感染患者（非健康人群 / 预防性疫苗试验）',
        hard: true,
        got: '题目/入排字段提示：接受健康志愿者或属于预防性疫苗研究',
        req: '本台只对照脓毒症/严重感染治疗或随访研究；健康志愿者或预防性疫苗试验不适用急重症患者'
      })
    }

    /* ② 研究类型偏好 */
    if (prefType !== 'all') {
      var wantInterv = prefType === 'interventional'
      var isInterv = /INTERVENTIONAL|干预|介入/i.test(rawType)
      var isObs = /OBSERVATIONAL|观察/i.test(rawType)
      var typeKnown = isInterv || isObs
      out.push({
        state: !typeKnown ? '?' : ((wantInterv && isInterv) || (!wantInterv && isObs) ? '✓' : '✕'),
        label: '研究类型与偏好一致',
        hard: false,
        got: rawType ? '快照字段 studyType：「' + rawType + '」' : '快照未填 studyType（待核原登记页）',
        req: '建档偏好：' + (wantInterv ? '干预性研究（INTERVENTIONAL）' : '观察性研究（OBSERVATIONAL）')
      })
    } else if (rawType) {
      out.push({
        state: /INTERVENTIONAL|OBSERVATIONAL|干预|观察/i.test(rawType) ? '✓' : '?',
        label: '已登记明确研究类型',
        hard: false,
        got: '快照字段 studyType：「' + rawType + '」',
        req: '登记库具备明确研究类型字段'
      })
    }

    /* ③ 地区/中国中心偏好 */
    if (prefRegion === 'china') {
      out.push({
        state: hasChina ? '✓' : '✕',
        label: '登记信息含中国/港澳台研究中心',
        hard: false,
        got: hasChina ? '快照地区字段含中国/港澳台中心（待核实地开组状态）' : '快照地区字段未见中国中心',
        req: '建档偏好：优先查看含中国/港澳台中心的登记研究'
      })
    }

    /* ④ 临床阶段偏好（急诊复苏期 vs 抗感染降阶梯/恢复期） */
    if (prefPhase === 'resuscitation') {
      var mResus = /bundle|resuscitation|lactate|norepinephrine|vasopressor|fluid|shock|hour-1|复苏|休克|乳酸/i.test(haystack)
      out.push({
        state: mResus ? '✓' : '?',
        label: '登记词条涉及早期复苏、乳酸或血管活性药物管理',
        hard: false,
        got: mResus ? '标题/适应症含复苏、休克、乳酸或集束化治疗词条' : '快照摘要未结构化标注早期复苏阶段，标为待确认',
        req: '档案关注脓毒症急性期 Hour-1 复苏与灌注维持，以方案原文为准'
      })
    } else if (prefPhase === 'deescalation') {
      var mDeesc = /de-?escalation|procalcitonin|pct|stewardship|duration|catheter|crbsi|pics|recovery|降阶梯|降钙素原|疗程|导管/i.test(haystack)
      out.push({
        state: mDeesc ? '✓' : '?',
        label: '登记词条涉及抗感染降阶梯、PCT 指导疗程或导管/恢复随访',
        hard: false,
        got: mDeesc ? '标题/适应症含降阶梯、PCT 疗程或感染源控制词条' : '快照摘要未结构化标注降阶梯阶段，标为待确认',
        req: '档案关注抗感染降阶梯、导管感染控制或 PICS 恢复期，以方案原文为准'
      })
    }

    /* ⑤ 招募状态 */
    if (status) {
      var activeSt = /RECRUITING|ENROLLING|NOT_YET_RECRUITING|招募中/i.test(status)
      var closedSt = /COMPLETED|TERMINATED|WITHDRAWN|SUSPENDED|已完成|已终止/i.test(status)
      out.push({
        state: activeSt ? '✓' : (closedSt ? '✕' : '?'),
        label: '登记状态为正在招募或即将招募',
        hard: false,
        got: '快照字段 overallStatus：「' + status + '」（登记状态，未实地核实）',
        req: '优先对照 RECRUITING / NOT_YET_RECRUITING 状态研究'
      })
    } else {
      out.push({
        state: '?',
        label: '登记状态为正在招募或即将招募',
        hard: false,
        got: '快照未附招募状态字段',
        req: '需赴官方登记页确认当前招募状态'
      })
    }

    return out
  }

  function matchTrial(facts, prefs) {
    var ev = items(facts, prefs)
    var hardFail = ev.some(function (x) { return x.hard && x.state === '✕' })
    var checked = ev.filter(function (x) { return x.state !== '?' })
    var matched = checked.filter(function (x) { return x.state === '✓' })
    var unknown = ev.filter(function (x) { return x.state === '?' })
    var pct = null
    var tier = '需补充信息'

    if (hardFail) {
      pct = 0
      tier = '硬性条件不满足'
    } else if (checked.length < 2) {
      pct = null
      tier = '需补充信息'
    } else {
      pct = Math.round((matched.length / checked.length) * 100)
      if (pct >= 80 && !ev.some(function (x) { return x.state === '✕' })) tier = '字段都对得上'
      else if (pct >= 50) tier = '部分对得上'
      else tier = '需补充信息'
    }

    return {
      pct: pct,
      tier: tier,
      matchedCount: matched.length,
      checkedCount: checked.length,
      unknownCount: unknown.length,
      evidence: ev,
      honestyNote: '登记字段符合度不是入组资格；登记状态未核实，以官方登记页与主诊医生为准 · 快照 2026-11-27'
    }
  }

  global.TrialMatch = {
    matchTrial: matchTrial,
    items: items
  }
})(window)
