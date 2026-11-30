/* 小清源宝 SepsisPal · 脓毒症与严重感染风险（Sepsis · CX-003）工作台前端核心
 * 严格遵守：
 *  1. 仅使用 style.css / primer.css / page-view.css 已定义类（未定义 CSS 类 <= 2，目标 0）；
 *  2. 3 大随访指标分组 + 3D 翻转卡 + 5 刻度一图秀（padR = 176 >= 168、末端标签完整不截断、顶部错行泳道、开关泳道不改 path[d] 坐标、离散指标 chartMode:'dots' 不连折线）；
 *  3. 双红线：SSC Hour-1 Bundle 1小时黄金窗 + 静脉导管/输液港寒战高热禁自行强行冲管；
 *  4. 临床试验走 window.TrialMatch（健康志愿者/预防性疫苗硬排除 pct: 0, tier: '硬性条件不满足'）；私密记录走三出口隔离。
 */
;(function () {
  'use strict'

  var APP_INFO = { version: '__VERSION_DISPLAY__', build: '__BUILD_DATE__' }
  var THEMES = ['healing-paper', 'clinical-sage', 'dawn-clarity', 'night-paper']

  var NAV_ITEMS = [
    { key: 'dashboard', label: '看板', sub: '急诊红线与状态卡', subs: [{ key: 'overview', label: '全景总览' }, { key: 'alerts', label: '双红线与待问提醒' }] },
    { key: 'metrics', label: '指标', sub: '3大分组与3D翻转卡', subs: [{ key: 'cards', label: '3组指标卡（点击翻转）' }, { key: 'table', label: '全部测量明细' }] },
    { key: 'timeline', label: '一图秀', sub: '乳酸/PCT/MAP与离散节点', subs: [{ key: 'chart', label: '多指标一图秀' }, { key: 'discrete', label: '离散节点轨（寒战/少尿）' }] },
    { key: 'treatment', label: '发作与治疗', sub: '感染源对比 · Hour-1窗', subs: [{ key: 'modality_cards', label: '感染源与通道管理卡' }, { key: 'regimen_plan', label: '复苏与抗感染泳道' }, { key: 'episodes', label: '脓毒症发作与双红线' }] },
    { key: 'care', label: '要素与培养', sub: '同源评分 · qSOFA/SOFA · 血培养', subs: [{ key: 'scores_unified', label: '同源多评分（保存并评分）' }, { key: 'scores_verbatim', label: 'qSOFA / SOFA 客观要素' }, { key: 'microbiology', label: '双套血培养与药敏照录' }] },
    { key: 'trials', label: '临床试验', sub: 'Sepsis 复苏与降阶梯粗筛', subs: [{ key: 'match', label: '试验粗筛对照' }, { key: 'saved', label: '已收藏待问' }] },
    { key: 'records', label: '资料与报告', sub: '病历/用药/应急医院/解析', subs: [{ key: 'docs', label: '报告与原件' }, { key: 'meds', label: '在用药物' }, { key: 'hospitals', label: '应急医院和医生' }, { key: 'import', label: '本机文本抽取' }] },
    { key: 'visits', label: '急诊沟通与私密', sub: '问题清单与私密隔离区', subs: [{ key: 'prep', label: '急诊/复诊问题清单' }, { key: 'feelings', label: '私密感受（三出口隔离）' }] }
  ]

  var state = {
    profileId: 'sep-a',
    page: 'dashboard',
    sub: {
      dashboard: 'overview',
      metrics: 'cards',
      timeline: 'chart',
      treatment: 'modality_cards',
      care: 'scores_unified',
      trials: 'match',
      records: 'docs',
      visits: 'prep'
    },
    sel: ['LACTATE', 'PCT', 'MAP', 'CHILL_GRADE'],
    range: 'all',
    showEpisodes: true,
    pinnedPoint: null,
    flipped: {},
    themeIdx: 0,
    largeFont: false,
    trialPrefs: { type: 'all', region: 'all', phase: 'all', keyword: '' },
    trialRecords: null,
    trialSnapshotTotal: 63,
    lastImportCandidates: [],
    selectedModality: 'CRBSI',
    hospGroupFilter: 'all',
    erModalOpen: false,
    scoreMode: 'manual',
    scoreDraft: null,
    scoreVoiceText: '',
    dragErHospId: null
  }

  function $(sel, root) { return (root || document).querySelector(sel) }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)) }

  var PATHWAY_GROUPS = [
    { key: 'er_icu', label: '急诊复苏与 ICU 组', shortLabel: '急诊/ICU', gatePrompt: '已核实该院具备 24 小时急诊抢救室、动脉血气乳酸即测、Hour-1 广谱静脉抗菌药与 EICU 血管活性药支持能力' },
    { key: 'vascular_line', label: '血管通路与静疗导管组', shortLabel: '血管通路/静疗', gatePrompt: '已核实该院具备 PICC/输液港外周+导管双套血培养采样、报阳时间差(DTP)测算及无菌拔管处置能力' },
    { key: 'drain_source', label: '介入与外科感染源引流组', shortLabel: '介入/外科引流', gatePrompt: '已核实该院具备 6–12 小时内急诊 PTCD/ERCP/超声引导穿刺引流及外科感染源清创处置能力' }
  ]

  function groupInfoOf(key) {
    for (var i = 0; i < PATHWAY_GROUPS.length; i++) if (PATHWAY_GROUPS[i].key === key) return PATHWAY_GROUPS[i]
    return PATHWAY_GROUPS[0]
  }

  var PATHWAY_MODALITIES = [
    {
      key: 'CRBSI',
      title: '静脉导管/输液港相关感染 · 寒战高热严禁强行冲管',
      badge: 'CRBSI 导管红线',
      pathwayGroup: 'vascular_line',
      dims: {
        mechanism: 'PICC、输液港（PORT）或中心静脉导管内腔/隧道定植菌入血，冲管或输液时常诱发突发剧烈寒战与高热。',
        redline: '寒战高热或穿刺口红肿渗液时，严禁居家或门诊强行正压冲管（易致细菌团块大量入血诱发休克）。',
        specimens: '抗菌药前同时采集「外周静脉血 + 导管内抽血」双套血培养，记录报阳时间差（DTP >2h 提示导管源），拔管时送导管尖端培养。',
        risks: '菌血症扩散、感染性休克、感染性心内膜炎或导管相关血栓形成。',
        window: '立即停用该导管输液并急诊评估；确认金葡菌/念珠菌/顽固菌血症或化脓性血栓时需尽早规范拔管。',
        dept: '血管通路护理中心 / 感染科 / 急诊医学科（对应：血管通路与静疗导管组）'
      },
      reminders: [
        '出现「一冲管就打寒战」或体温骤升 ≥38.3°C 时，立即停止冲管，保留现场记录直奔急诊。',
        '就诊时主动出示留置导管类型（PICC / PORT / CVC）与置管日期，提醒护士规范留取双套血培养。'
      ],
      questions: [
        '双套血培养报阳时间差（DTP）与尖端培养结果是否支持 CRBSI？',
        '当前病原菌属于可尝试保留导管（抗菌药封管）还是必须立即拔除导管？',
        '拔管后何时适合重新评估对侧或新的化疗/营养通路？'
      ]
    },
    {
      key: 'OBSTRUCT_SOURCE',
      title: '胆道/腹腔/泌尿梗阻源控制 · 6-12h 紧急引流',
      badge: '感染源控制',
      pathwayGroup: 'drain_source',
      dims: {
        mechanism: '胆总管结石/肿瘤梗阻、腹腔脓肿或输尿管结石嵌顿导致高压感染灶，单靠静脉抗菌药难以彻底清除细菌负荷。',
        redline: 'PTCD/肾造瘘等外引流管突然无引流液、浑浊血性或脱管合并高热寒战时，严禁居家自行高压冲洗或硬塞回管。',
        specimens: '双套血培养 + 引流液（胆汁/尿液/脓液）同步送培养与药敏；急诊床旁超声或增强 CT/MRCP 定位梗阻灶。',
        risks: '急性梗阻性化脓性胆管炎（AOSC）、脓毒症休克、多器官功能障碍（MODS）。',
        window: '在液体复苏与首剂广谱抗菌药同时，于识别后 6–12 小时内完成急诊减压引流或介入复位（Source Control）。',
        dept: '肝胆外科 / 介入放射科 / 消化内镜（ERCP）/ 泌尿外科（对应：介入与外科感染源引流组）'
      },
      reminders: [
        '核对引流管体外外露刻度、24h 引流量与颜色，发现骤减或剧痛高热立即急诊。',
        '抗感染同时必须问清「感染灶是否已通畅引流」，避免仅用抗菌药延误减压。'
      ],
      questions: [
        '当前感染灶是否需要 6–12 小时内急诊 ERCP / PTCD / 穿刺引流减压？',
        '既往引流管/支架是否发生堵塞或移位，本次引流液培养是否已同步送检？',
        '引流通畅且体温稳定后，抗菌药计划总疗程及降阶梯节点如何安排？'
      ]
    },
    {
      key: 'PULMONARY_SEPSIS',
      title: '肺部重症感染与呼吸支持',
      badge: '呼吸与氧合',
      pathwayGroup: 'er_icu',
      dims: {
        mechanism: '重症肺炎或免疫抑制后肺部感染引起肺泡弥散障碍与全身炎症瀑布，呼吸频率增快常为最早期的预警信号。',
        redline: '静息状态下呼吸频率 ≥22 次/分、指脉氧 SpO₂ <93%（或较基线骤降）、口唇发绀或说话成句困难时，严禁居家硬扛。',
        specimens: '动脉血气分析（氧合指数 PaO₂/FiO₂ + 血乳酸）、双套血培养、深部痰培养/肺泡灌洗液 mNGS 或呼吸道核酸检测。',
        risks: '急性呼吸窘迫综合征（ARDS）、呼吸衰竭需高流量氧疗或机械通气、合并循环休克。',
        window: '识别低氧与呼吸窘迫后立即急诊氧疗评估；48–72 小时根据影像、PCT 下降幅度与病原学结果复评方案。',
        dept: '急诊抢救室 / 重症医学科（ICU）/ 呼吸与危重症医学科（对应：急诊复苏与 ICU 组）'
      },
      reminders: [
        '居家监测指脉氧同时务必数清 1 分钟静息呼吸次数，呼吸急促往往早于血压下降出现。',
        '带齐近期胸部 CT 片与既往抗菌药清单，避免急诊重复盲目用药。'
      ],
      questions: [
        '目前氧合情况是否需要经鼻高流量湿化氧疗（HFNC）或入住监护病房观察？',
        '痰培养或病原学结果回报后，经验性抗感染方案何时可调整或降阶梯？',
        '液体复苏时如何平衡肺水肿风险与外周灌注目标？'
      ]
    },
    {
      key: 'SSC_HOUR1',
      title: 'SSC Hour-1 Bundle 1小时复苏与广谱抗菌窗',
      badge: '1小时黄金窗',
      pathwayGroup: 'er_icu',
      dims: {
        mechanism: '脓毒症识别 T0 时刻起，每延迟 1 小时有效静脉抗菌药与早期灌注复苏，全身低灌注与器官损伤风险显著累积。',
        redline: '出现高热/低体温（<36°C）、血压偏低（SBP ≤100 或 MAP <65 mmHg）或神志淡漠嗜睡时，严禁先居家吃退烧药观望。',
        specimens: 'T0 后 1 小时内完成：动脉血乳酸测定（>2.0 mmol/L 需 2–4h 复测清除率）+ 抗菌药前双套血培养 + 首剂广谱静脉抗菌药。',
        risks: '脓毒性休克（液体复苏后仍需去甲肾上腺素维持 MAP ≥65 mmHg 且乳酸 >2 mmol/L）、急性肾损伤（少尿）。',
        window: 'T0 → 60 分钟内启动 Hour-1 Bundle 全部核心动作；休克期动态追踪乳酸清除与 24h 尿量（>0.5 mL/kg/h）。',
        dept: '急诊医学科（EICU）/ 重症医学科（ICU）（对应：急诊复苏与 ICU 组）'
      },
      reminders: [
        '到急诊第一时间报出「怀疑脓毒症/严重感染 + 既往基础病/留置导管史 + 发病 T0 时间点」。',
        '记录每次抽血乳酸与首剂静脉抗菌药输注开始时间，便于复盘 Hour-1 达标情况。'
      ],
      questions: [
        '本次识别 T0 至首剂广谱静脉抗菌药耗时多少分钟，血乳酸清除率是否达标？',
        '液体复苏后 MAP 是否稳定 ≥65 mmHg，是否需要或已可减停血管活性药？',
        '结合肾功能（Cr）与血培养药敏，当前抗菌药剂量与后续降阶梯时间窗如何设定？'
      ]
    }
  ]

  function getEmergencyHospitals(prof) {
    if (Array.isArray(prof.emergencyHospitals) && prof.emergencyHospitals.length) {
      return prof.emergencyHospitals.slice().sort(function (a, b) { return (a.rank || 99) - (b.rank || 99) })
    }
    return (prof.hospitals || []).map(function (h, i) {
      return {
        id: 'legacy-h-' + i,
        rank: i + 1,
        pathwayGroup: 'er_icu',
        name: h.name || '未命名医院',
        dept: h.dept || '',
        doctor: '',
        phone: h.contact || '',
        address: '',
        greenChannel: '',
        capabilities: [],
        capabilityVerified: true,
        note: ''
      }
    })
  }

  function persistEmergencyHospitals(prof, list) {
    var normalized = list.map(function (item, idx) {
      item.rank = idx + 1
      return item
    })
    prof.emergencyHospitals = normalized
    render()
    if (window.SEPSIS_LIVE_API) {
      fetch((window.SEPSIS_API_BASE || '') + '/api/records', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ kind: 'emergency_hospitals', profileKey: prof.id, payload: { list: normalized } })
      }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status)
        showToast('应急医院与排序已保存至本机 SQLite')
      }).catch(function () { showToast('已在当前页面更新应急医院') })
    } else {
      showToast('已更新应急医院排序（演示态）')
    }
  }

  function getLatestVal(prof, key) {
    var rows = labsFor(prof, key, 'all')
    return rows.length ? rows[rows.length - 1].value : null
  }

  function defaultScoreInputs(prof) {
    var saved = prof.scoreInputs
    if (saved) return Object.assign({}, saved)
    var today = data().TODAY || '2026-11-30'
    var ep = filterPublicRecords(prof.episodes).slice(-1)[0] || {}
    return {
      date: today,
      bodyTempC: getLatestVal(prof, 'TEMP_C') != null ? getLatestVal(prof, 'TEMP_C') : (ep.peakTempC != null ? ep.peakTempC : 37.2),
      sbpMmhg: 108,
      mapMmhg: getLatestVal(prof, 'MAP') != null ? getLatestVal(prof, 'MAP') : (ep.minMapMmhg != null ? ep.minMapMmhg : 74),
      respRate: 19,
      heartRate: 92,
      spo2Pct: getLatestVal(prof, 'SPO2') != null ? getLatestVal(prof, 'SPO2') : 97,
      lactate: getLatestVal(prof, 'LACTATE') != null ? getLatestVal(prof, 'LACTATE') : 1.6,
      pct: getLatestVal(prof, 'PCT') != null ? getLatestVal(prof, 'PCT') : 0.8,
      platelets: getLatestVal(prof, 'PLT') != null ? getLatestVal(prof, 'PLT') : 165,
      creatinineUmol: getLatestVal(prof, 'CR') != null ? getLatestVal(prof, 'CR') : 88,
      mentalChanged: false,
      sourceMode: 'manual'
    }
  }

  function parseVoiceToScoreInputs(txt, base) {
    var out = Object.assign({}, base, { sourceMode: 'voice' })
    var s = String(txt || '')
    var grab = function (re) {
      var m = s.match(re)
      return m ? Number(m[1]) : null
    }
    var temp = grab(/(?:体温|发烧|发热)[^\d]{0,6}(\d{2}(?:\.\d+)?)/i)
    var sbp = grab(/(?:收缩压|高压|sbp)[^\d]{0,6}(\d{2,3})/i)
    var map = grab(/(?:平均动脉压|map)[^\d]{0,6}(\d{2,3})/i)
    var rr = grab(/(?:呼吸频率|呼吸|rr)[^\d]{0,6}(\d{1,2})/i)
    var hr = grab(/(?:心率|脉搏|hr)[^\d]{0,6}(\d{2,3})/i)
    var spo2 = grab(/(?:血氧|指脉氧|氧饱和度|spo2)[^\d]{0,6}(\d{2,3})/i)
    var lac = grab(/(?:乳酸|lactate|lac)[^\d]{0,6}(\d+(?:\.\d+)?)/i)
    var pct = grab(/(?:降钙素原|pct)[^\d]{0,6}(\d+(?:\.\d+)?)/i)
    var plt = grab(/(?:血小板|plt)[^\d]{0,6}(\d{2,3})/i)
    var cr = grab(/(?:肌酐|cr)[^\d]{0,6}(\d{2,4}(?:\.\d+)?)/i)
    if (temp != null) out.bodyTempC = temp
    if (sbp != null) out.sbpMmhg = sbp
    if (map != null) out.mapMmhg = map
    if (rr != null) out.respRate = rr
    if (hr != null) out.heartRate = hr
    if (spo2 != null) out.spo2Pct = spo2
    if (lac != null) out.lactate = lac
    if (pct != null) out.pct = pct
    if (plt != null) out.platelets = plt
    if (cr != null) out.creatinineUmol = cr
    if (/意识模糊|嗜睡|淡漠|烦躁|神志改变|糊涂/.test(s)) out.mentalChanged = true
    if (/清醒|神志清楚/.test(s)) out.mentalChanged = false
    return out
  }

  function optNum(v) {
    if (v === '' || v == null) return null
    var n = Number(v)
    return isFinite(n) ? n : null
  }

  function computeSepsisScores(inp) {
    var temp = optNum(inp.bodyTempC)
    var sbp = optNum(inp.sbpMmhg)
    var map = optNum(inp.mapMmhg)
    var rr = optNum(inp.respRate)
    var hr = optNum(inp.heartRate)
    var spo2 = optNum(inp.spo2Pct)
    var lac = optNum(inp.lactate)
    var pct = optNum(inp.pct)
    var plt = optNum(inp.platelets)
    var cr = optNum(inp.creatinineUmol)
    var mental = (inp.mentalChanged === null || inp.mentalChanged === undefined) ? null : Boolean(inp.mentalChanged)

    /* 1. qSOFA 积分 (0-3) */
    var qRr = rr == null ? null : (rr >= 22 ? 1 : 0)
    var qSbp = sbp == null ? null : (sbp <= 100 ? 1 : 0)
    var qMental = mental == null ? null : (mental ? 1 : 0)
    var qItems = []
    if (qRr) qItems.push('呼吸频率 ' + rr + ' ≥22 次/分 (+1)')
    if (qSbp) qItems.push('收缩压 ' + sbp + ' ≤100 mmHg (+1)')
    if (qMental) qItems.push('意识状态改变 (+1)')
    var qMissing = []
    if (qRr == null) qMissing.push('呼吸频率')
    if (qSbp == null) qMissing.push('收缩压')
    if (qMental == null) qMissing.push('意识状态')
    var qsofaScore = qMissing.length ? null : (qRr + qSbp + qMental)
    var qVars = [
      ['呼吸频率 RR ≥22', rr == null ? null : rr + ' 次/分 (+' + qRr + ')'],
      ['收缩压 SBP ≤100', sbp == null ? null : sbp + ' mmHg (+' + qSbp + ')'],
      ['意识状态改变', mental == null ? null : (mental ? '改变 (+1)' : '清醒 (+0)')]
    ]

    /* 2. NEWS2 预警积分 (可用客观参数算术求和) */
    var nRr = rr == null ? null : (rr <= 8 ? 3 : (rr <= 11 ? 1 : (rr <= 20 ? 0 : (rr <= 24 ? 2 : 3))))
    var nSpo2 = spo2 == null ? null : (spo2 <= 91 ? 3 : (spo2 <= 93 ? 2 : (spo2 <= 95 ? 1 : 0)))
    var nSbp = sbp == null ? null : (sbp <= 90 ? 3 : (sbp <= 100 ? 2 : (sbp <= 110 ? 1 : (sbp <= 219 ? 0 : 3))))
    var nHr = hr == null ? null : (hr <= 40 ? 3 : (hr <= 50 ? 1 : (hr <= 90 ? 0 : (hr <= 110 ? 1 : (hr <= 130 ? 2 : 3)))))
    var nTemp = temp == null ? null : (temp <= 35.0 ? 3 : (temp <= 36.0 ? 1 : (temp <= 38.0 ? 0 : (temp <= 39.0 ? 1 : 2))))
    var nMental = mental == null ? null : (mental ? 3 : 0)
    var nMissing = []
    if (nRr == null) nMissing.push('呼吸频率')
    if (nSpo2 == null) nMissing.push('血氧 SpO₂')
    if (nSbp == null) nMissing.push('收缩压')
    if (nHr == null) nMissing.push('心率')
    if (nTemp == null) nMissing.push('体温')
    if (nMental == null) nMissing.push('意识状态')
    var news2Total = nMissing.length ? null : (nRr + nSpo2 + nSbp + nHr + nTemp + nMental)
    var nVars = [
      ['呼吸频率 RR', rr == null ? null : rr + ' 次/分 (+' + nRr + ')'],
      ['血氧 SpO₂', spo2 == null ? null : spo2 + '% (+' + nSpo2 + ')'],
      ['收缩压 SBP', sbp == null ? null : sbp + ' mmHg (+' + nSbp + ')'],
      ['心率 HR', hr == null ? null : hr + ' 次/分 (+' + nHr + ')'],
      ['体温', temp == null ? null : temp + ' °C (+' + nTemp + ')'],
      ['意识状态', mental == null ? null : (mental ? '改变 (+3)' : '清醒 (+0)')]
    ]

    /* 3. SOFA 核心器官要素对照 */
    var sofaHits = []
    if (map != null && map < 70) sofaHits.push('循环 MAP ' + map + ' <70 mmHg')
    if (plt != null && plt < 100) sofaHits.push('凝血 PLT ' + plt + ' <100×10⁹/L')
    else if (plt != null && plt < 150) sofaHits.push('凝血 PLT ' + plt + ' <150×10⁹/L')
    if (cr != null && cr >= 171) sofaHits.push('肾脏 Cr ' + cr + ' ≥171 μmol/L')
    else if (cr != null && cr >= 110) sofaHits.push('肾脏 Cr ' + cr + ' ≥110 μmol/L')
    if (spo2 != null && spo2 < 92) sofaHits.push('呼吸 SpO₂ ' + spo2 + '% <92%')
    if (mental) sofaHits.push('神经意识状态改变')
    if (lac != null && lac > 2.0) sofaHits.push('灌注乳酸 ' + lac.toFixed(1) + ' >2.0 mmol/L')
    if (pct != null && pct >= 2.0) sofaHits.push('PCT ' + pct.toFixed(2) + ' ≥2.0 ng/mL')
    var sVars = [
      ['循环 MAP <70', map == null ? null : (map < 70 ? map + ' mmHg (触发)' : map + ' mmHg (平稳)')],
      ['凝血 PLT <150/100', plt == null ? null : (plt < 100 ? plt + ' ×10⁹/L (+2)' : (plt < 150 ? plt + ' ×10⁹/L (+1)' : plt + ' ×10⁹/L (平稳)'))],
      ['肾脏 Cr ≥110/171', cr == null ? null : (cr >= 171 ? cr + ' μmol/L (+2)' : (cr >= 110 ? cr + ' μmol/L (+1)' : cr + ' μmol/L (平稳)'))],
      ['呼吸 SpO₂ <92%', spo2 == null ? null : (spo2 < 92 ? spo2 + '% (触发)' : spo2 + '% (平稳)')],
      ['神经意识状态', mental == null ? null : (mental ? '改变 (触发)' : '清醒 (平稳)')],
      ['灌注乳酸 >2.0', lac == null ? null : (lac > 2.0 ? lac.toFixed(1) + ' mmol/L (触发)' : lac.toFixed(1) + ' mmol/L (平稳)')],
      ['感染指标 PCT ≥2.0', pct == null ? null : (pct >= 2.0 ? pct.toFixed(2) + ' ng/mL (触发)' : pct.toFixed(2) + ' ng/mL (平稳)')]
    ]

    return {
      qsofaScore: qsofaScore,
      qItems: qItems,
      qMissing: qMissing,
      qVars: qVars,
      news2Total: news2Total,
      nMissing: nMissing,
      nVars: nVars,
      sofaHits: sofaHits,
      sVars: sVars
    }
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;')
  }

  function data() { return window.DEMO_DATA || { TODAY: '2026-11-27', METRIC_DEFS: [], METRIC_GROUPS: [], TRIAL_STUDIES: [], profiles: [] } }

  function currentProfile() {
    var ps = data().profiles || []
    for (var i = 0; i < ps.length; i++) if (ps[i].id === state.profileId) return ps[i]
    return ps[0] || { id: 'empty', name: '未建档', labs: [], treatments: [], episodes: [] }
  }

  function metricDefs() { return data().METRIC_DEFS || [] }
  function metricGroups() { return data().METRIC_GROUPS || [] }
  function defOf(key) {
    var ds = metricDefs()
    for (var i = 0; i < ds.length; i++) if (ds[i].key === key) return ds[i]
    return null
  }

  function filterPublicRecords(rows) {
    return (Array.isArray(rows) ? rows : []).filter(function (r) { return r && !r.private && !r.is_private })
  }

  function countPrivateRecords(prof) {
    if (!prof) return 0
    var buckets = [prof.feelings, prof.labs, prof.episodes, prof.treatments, prof.visitPrep, prof.reports, prof.docs, prof.meds]
    var n = 0
    for (var i = 0; i < buckets.length; i++) {
      var arr = buckets[i] || []
      for (var j = 0; j < arr.length; j++) if (arr[j] && (arr[j].private || arr[j].is_private)) n++
    }
    return n
  }

  function dayDiff(fromIso, toIso) {
    if (!fromIso || !toIso) return null
    var a = Date.parse(fromIso + 'T00:00:00'), b = Date.parse(toIso + 'T00:00:00')
    if (!isFinite(a) || !isFinite(b)) return null
    return Math.round((b - a) / 86400000)
  }

  function fmtNum(v, dec) {
    if (v == null || !isFinite(Number(v))) return '—'
    var n = Number(v)
    return dec != null ? n.toFixed(dec) : String(n)
  }

  function isDiscrete(def) {
    return Boolean(def && (def.discrete || def.chartMode === 'dots' || def.chartMode === 'discrete_node'))
  }

  function shortTitleOf(def) {
    if (!def) return ''
    return def.shortTitle || def.title
  }

  function rangeCutoff(rangeKey) {
    var today = data().TODAY || '2026-11-27'
    var ms = Date.parse(today + 'T00:00:00')
    if (rangeKey === '3m') return ms - 92 * 86400000
    if (rangeKey === '6m') return ms - 183 * 86400000
    if (rangeKey === '1y') return ms - 366 * 86400000
    return 0
  }

  function labsFor(prof, metricKey, rangeKey) {
    var rows = filterPublicRecords(prof.labs).filter(function (l) { return l.metricKey === metricKey && l.value != null })
    rows.sort(function (a, b) { return String(a.date || '').localeCompare(String(b.date || '')) })
    var cut = rangeKey ? rangeCutoff(rangeKey) : 0
    if (cut > 0) {
      rows = rows.filter(function (l) {
        var ms = Date.parse(String(l.date || '').slice(0, 10) + 'T00:00:00')
        return isFinite(ms) && ms >= cut
      })
    }
    return rows
  }

  function deltaText(rows, def) {
    if (!rows || rows.length < 2) return '仅 1 次记录'
    var last = Number(rows[rows.length - 1].value)
    var prev = Number(rows[rows.length - 2].value)
    var d = last - prev
    if (!isFinite(d)) return '—'
    if (def && def.changeMode === 'pct' && prev !== 0) {
      var pct = (d / Math.abs(prev)) * 100
      return (pct >= 0 ? '较上次 +' : '较上次 ') + pct.toFixed(0) + '%'
    }
    return (d >= 0 ? '较上次 +' : '较上次 ') + d.toFixed(def ? def.decimals : 1) + ' ' + (def ? def.unit : '')
  }

  function statusTag(row, def) {
    if (!row || row.value == null) return '<span class="tag">待记录</span>'
    var v = Number(row.value)
    if (def && def.key === 'LACTATE' && v > 2.0) return '<span class="tag warn">高乳酸 &gt;2.0</span>'
    if (def && def.key === 'MAP' && v < 65) return '<span class="tag warn">低 MAP &lt;65</span>'
    if (def && def.key === 'TEMP_C' && (v >= 38.3 || v < 36.0)) return '<span class="tag warn">发热/低体温阈值</span>'
    if (row.refHigh != null && v > Number(row.refHigh)) return '<span class="tag warn">高于参考</span>'
    if (row.refLow != null && v < Number(row.refLow)) return '<span class="tag warn">低于参考</span>'
    return '<span class="tag ok">参考内</span>'
  }

  function swimColor(kind) {
    var map = {
      fluid_resuscitation: '#0284c7',
      vasopressor: '#b45309',
      abx_empiric: '#dc2626',
      abx_deescalation: '#0f766e',
      source_control: '#7c3aed',
      other: '#475569'
    }
    return map[kind] || '#1e5a8a'
  }

  function courseKindLabel(kind) {
    var map = {
      fluid_resuscitation: '液体复苏',
      vasopressor: '血管活性药',
      abx_empiric: '经验性广谱抗菌',
      abx_deescalation: '降阶梯/序贯抗感染',
      source_control: '感染源控制',
      other: '其他支持'
    }
    return map[kind] || kind
  }

  function showToast(msg) {
    var t = $('#toast')
    if (!t) return
    t.textContent = msg
    t.classList.add('show')
    clearTimeout(showToast._timer)
    showToast._timer = setTimeout(function () { t.classList.remove('show') }, 2600)
  }

  function postAgentDraft(prompt) {
    var text = String(prompt || '').trim()
    if (!text) return
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({ type: 'sepsis:agent-draft', prompt: text }, window.location.origin)
      }
    } catch {}
    var inp = $('#agent-input'), pane = $('#agent-pane')
    if (inp && pane) {
      pane.classList.remove('collapsed')
      inp.value = inp.value.trim() ? inp.value + '\n\n' + text : text
      inp.focus()
    }
    showToast('已将脱敏客观草稿填入 AI 输入框（只填不自动发送）')
  }

  function buildPublicSummaryDraft(prof) {
    var eps = filterPublicRecords(prof.episodes)
    var ep = eps[0] || {}
    var labs = filterPublicRecords(prof.labs)
    var latestBy = {}
    labs.forEach(function (l) { latestBy[l.metricKey] = l })
    var prep = filterPublicRecords(prof.visitPrep).filter(function (v) { return v.selectedForExport !== false })
    var lines = [
      '【小清源宝 SepsisPal 急诊/复诊客观事实整理草稿（仅公开记录，不含私密记录）】',
      '档案：' + prof.name + (prof.ageYears ? '（' + prof.ageYears + '岁）' : '') + ' · ' + (prof.tag || ''),
      '背景：' + (prof.primaryTumorText || '未登记'),
      '发作与 Hour-1 窗：T0=' + (ep.t0RecognizedAt || '—') + '，首剂抗菌药=' + (ep.firstAbxAt || '—') +
        (ep.doorToAbxMin != null ? '（耗时 ' + ep.doorToAbxMin + ' 分钟）' : '') +
        '，峰值体温=' + fmtNum(ep.peakTempC, 1) + '°C，最低 MAP=' + fmtNum(ep.minMapMmhg, 0) + ' mmHg',
      '双套血培养原话：' + (ep.bloodCultureVerbatim || '未登记'),
      '最新关键指标：乳酸=' + fmtNum(latestBy.LACTATE && latestBy.LACTATE.value, 1) + ' mmol/L，PCT=' +
        fmtNum(latestBy.PCT && latestBy.PCT.value, 2) + ' ng/mL，MAP=' + fmtNum(latestBy.MAP && latestBy.MAP.value, 0) +
        ' mmHg，CRP=' + fmtNum(latestBy.CRP && latestBy.CRP.value, 1) + ' mg/L',
      '待问清单：' + (prep.map(function (v, idx) { return (idx + 1) + '. ' + v.content }).join('；') || '无'),
      '请帮我把上述公开客观事实整理成简洁的急诊或感染科复诊沟通提纲；不要做诊断或用药推荐。'
    ]
    return lines.join('\n')
  }

  function metricCardHtml(prof, def) {
    var rows = labsFor(prof, def.key, 'all')
    var last = rows.length ? rows[rows.length - 1] : null
    var flipped = Boolean(state.flipped[def.key])
    var valStr = last ? fmtNum(last.value, def.decimals) : '—'
    var dateStr = last ? last.date : '暂无记录'
    var refStr = last && (last.refLow != null || last.refHigh != null)
      ? ('参考 ' + (last.refLow != null ? last.refLow : '') + '–' + (last.refHigh != null ? last.refHigh : '') + ' ' + def.unit)
      : (def.note || '')

    var spark = ''
    if (rows.length >= 2) {
      var vals = rows.map(function (r) { return Number(r.value) })
      var mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals)
      var span = mx - mn || 1
      if (isDiscrete(def)) {
        var dots = rows.map(function (r, i) {
          var x = 14 + (i / (rows.length - 1)) * 152
          var y = 32 - ((Number(r.value) - mn) / span) * 22
          return '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="3.6" fill="' + esc(def.color) + '"/>'
        }).join('')
        spark = '<svg class="spark" viewBox="0 0 180 40" aria-hidden="true">' + dots + '</svg>'
      } else {
        var pts = rows.map(function (r, i) {
          var x = 8 + (i / (rows.length - 1)) * 164
          var y = 34 - ((Number(r.value) - mn) / span) * 26
          return x.toFixed(1) + ',' + y.toFixed(1)
        }).join(' ')
        spark = '<svg class="spark" viewBox="0 0 180 40" aria-hidden="true"><polyline fill="none" stroke="' + esc(def.color) + '" stroke-width="2.2" points="' + pts + '"/></svg>'
      }
    }

    var recentRows = rows.slice(-4).reverse().map(function (r) {
      return '<li><span>' + esc(r.date) + '</span><b>' + esc(fmtNum(r.value, def.decimals)) + ' ' + esc(def.unit) + '</b></li>'
    }).join('')

    return '<div class="flip-card' + (flipped ? ' flipped' : '') + '" data-flip="' + esc(def.key) + '">' +
      '<div class="flip-inner">' +
        '<div class="flip-face flip-front">' +
          '<div class="fc-head"><span class="fc-title">' + esc(def.title) + '</span>' + statusTag(last, def) + '</div>' +
          '<div class="fc-val"><strong>' + esc(valStr) + '</strong><span>' + esc(def.unit) + '</span></div>' +
          spark +
          '<div class="fc-foot"><span>' + esc(dateStr) + ' · ' + esc(deltaText(rows, def)) + '</span><em>点击翻转明细 ↻</em></div>' +
        '</div>' +
        '<div class="flip-face flip-back">' +
          '<div class="fc-head"><span class="fc-title">' + esc(def.title) + ' · 最近记录</span><em>正面 ↺</em></div>' +
          '<ul class="fc-list">' + (recentRows || '<li class="muted">暂无测量</li>') + '</ul>' +
          '<div class="fc-note">' + esc(refStr) + '</div>' +
        '</div>' +
      '</div>' +
    '</div>'
  }

  function renderDashboard(prof, sub) {
    var eps = filterPublicRecords(prof.episodes)
    var ep = eps[0] || null
    var privCount = countPrivateRecords(prof)
    var anchorDays = dayDiff(prof.anchorDate, data().TODAY || '2026-11-27')
    var doorBadge = ep && ep.doorToAbxMin != null
      ? (ep.doorToAbxMin <= 60 ? '<span class="tag ok">Hour-1 抗菌窗 ' + ep.doorToAbxMin + ' 分钟（&lt;60min 达标）</span>' : '<span class="tag warn">抗菌给药 ' + ep.doorToAbxMin + ' 分钟（超 60min 窗）</span>')
      : '<span class="tag">Hour-1 窗待补录</span>'

    if (sub === 'alerts') {
      var prep = filterPublicRecords(prof.visitPrep)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>Sepsis 双红线与急诊待问提醒</h2><p>SSC Hour-1 Bundle 1小时黄金窗 + 静脉导管/输液港寒战高热禁自行强行冲管</p></div>' +
        '<button type="button" class="btn-primary" data-action="send-ai-summary">送到 AI 整理</button></div>' +
        '<div class="redline-banner">' +
          '<div><strong>红线 1 · SSC Hour-1 Bundle 1 小时黄金窗</strong><p>识别 T0 后 1 小时内完成动脉血乳酸测定、抗菌药物前双套血培养、首剂广谱静脉抗菌药给药，以及低血压或乳酸 ≥4 mmol/L 时启动 30 mL/kg 晶体液复苏。</p></div>' +
          '<div><strong>红线 2 · 导管/输液港寒战高热禁自行强行冲管</strong><p>留置 PICC / 输液港 / 中心静脉导管或引流管出现寒战高热时，严禁居家自行强行冲管，应立即携记录急诊留取双套血培养。</p></div>' +
        '</div>' +
        '<ul class="list">' + (prep.map(function (v) {
          return '<li><div><span class="tag">' + esc(v.sourceRef || v.kind) + '</span> <strong>' + esc(v.content) + '</strong></div><small>' + esc(v.addedOn || '') + '</small></li>'
        }).join('') || '<li class="muted">暂无待问条目</li>') + '</ul>' +
      '</section>'
    }

    var dashKeys = (prof.dashKeys && prof.dashKeys.length) ? prof.dashKeys : ['LACTATE', 'PCT', 'MAP', 'CRP']
    var quickCards = dashKeys.map(function (k) {
      var d = defOf(k)
      return d ? metricCardHtml(prof, d) : ''
    }).join('')
    var erHospTop = getEmergencyHospitals(prof)[0]

    return '<div class="loop-step-bar" role="navigation" aria-label="急症五步闭环导航">' +
      '<button type="button" class="loop-step-pill active" data-action="go-sub" data-to="treatment" data-sub="modality_cards">① 感染源与通道对比卡（4类）</button>' +
      '<button type="button" class="loop-step-pill" data-action="add-episode">② 30秒 Hour-1 发作与红线核查</button>' +
      '<button type="button" class="loop-step-pill" data-action="go-sub" data-to="records" data-sub="hospitals">③ 通道关联应急医院（' + esc(erHospTop ? erHospTop.name : '待建') + '）</button>' +
      '<button type="button" class="loop-step-pill" data-action="open-er-card">④ 🚑 30秒急诊医生接手卡</button>' +
      '<button type="button" class="loop-step-pill" data-action="go-sub" data-to="care" data-sub="scores_unified">⑤ 同源多评分（保存并评分）</button>' +
    '</div>' +
    '<section class="hero-card">' +
      '<div class="hero-main">' +
        '<div class="hero-badges"><span class="tag ok">' + esc(prof.tag || 'Sepsis 随访') + '</span>' + doorBadge +
        (anchorDays != null ? '<span class="tag">距锚点第 ' + anchorDays + ' 天</span>' : '') +
        '<span class="tag">私密隔离 ' + privCount + ' 条</span></div>' +
        '<h2>' + esc(prof.name) + (prof.ageYears ? ' · ' + prof.ageYears + '岁' : '') + '</h2>' +
        '<p class="hero-headline">' + esc(prof.headline || '本机脓毒症与严重感染随访档案') + '</p>' +
        '<p class="hero-sub"><b>原发病与导管背景：</b>' + esc(prof.primaryTumorText || '未登记') + '</p>' +
        (prof.actionPlan ? '<div class="verbatim-box"><strong>医生行动计划【原话照录】：</strong>' + esc(prof.actionPlan) + '</div>' : '') +
      '</div>' +
      '<div class="hero-actions">' +
        '<button type="button" class="btn-primary" data-action="add-lab">＋ 记录化验/体征</button>' +
        '<button type="button" class="btn-ghost" data-action="send-ai-summary">送到 AI 整理</button>' +
        '<button type="button" class="btn-ghost" data-primer-open data-primer-entry="hero">? 疾病概要</button>' +
      '</div>' +
    '</section>' +
    '<section class="card">' +
      '<div class="card-head"><div><h2>关键灌注与感染指标卡（点击翻转看最近 4 次）</h2><p>所有数值按原报告单位展示，仅作事实追踪，不替代医生判断</p></div>' +
      '<button type="button" class="btn-mini" data-action="go-page" data-to="metrics">查看全部 10 项指标 →</button></div>' +
      '<div class="flip-grid">' + quickCards + '</div>' +
    '</section>' +
    '<section class="card">' +
      '<div class="card-head"><div><h2>Sepsis 安全双红线核对</h2><p>急诊时间窗与导管安全保护，任何一项触发均建议立即携本台记录就医</p></div></div>' +
      '<div class="redline-banner">' +
        '<div><strong>① Hour-1 Bundle 黄金窗</strong><p>' + (ep ? ('T0：' + esc(ep.t0RecognizedAt || '—') + ' → 首剂抗菌药：' + esc(ep.firstAbxAt || '—') + (ep.doorToAbxMin != null ? '（' + ep.doorToAbxMin + ' 分钟）' : '')) : '尚未登记发作记录') + '</p></div>' +
        '<div><strong>② 导管寒战禁冲管红线</strong><p>' + esc((ep && ep.catheterRedlineNote) || '留置静脉导管/输液港寒战高热严禁自行强行冲管。') + '</p></div>' +
      '</div>' +
    '</section>'
  }

  function renderMetrics(prof, sub) {
    var defs = metricDefs()
    if (sub === 'table') {
      var rows = filterPublicRecords(prof.labs).slice().sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')) })
      return '<section class="card">' +
        '<div class="card-head"><div><h2>全部公开化验与体征测量明细（共 ' + rows.length + ' 条）</h2><p>私密标记记录已隔离，不在此表汇总导出</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-lab">＋ 新增记录</button></div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>日期</th><th>指标</th><th>阶段</th><th>数值</th><th>参考区间</th><th>方法 / 机构</th></tr></thead><tbody>' +
        (rows.map(function (r) {
          var d = defOf(r.metricKey)
          var ref = (r.refLow != null || r.refHigh != null) ? ((r.refLow != null ? r.refLow : '') + '–' + (r.refHigh != null ? r.refHigh : '')) : '—'
          return '<tr><td>' + esc(r.date || '—') + '</td><td><b>' + esc(d ? d.title : r.metricKey) + '</b></td><td>' + esc(r.carePhase || '—') + '</td><td>' + esc(fmtNum(r.value, d ? d.decimals : 1)) + ' ' + esc(r.unit || (d ? d.unit : '')) + '</td><td>' + esc(ref) + '</td><td>' + esc((r.method || '') + (r.org ? ' · ' + r.org : '')) + '</td></tr>'
        }).join('') || '<tr><td colspan="6" class="muted">暂无测量记录</td></tr>') +
        '</tbody></table></div>' +
      '</section>'
    }

    var groups = metricGroups()
    return groups.map(function (g) {
      var gDefs = defs.filter(function (d) { return d.category === g.key })
      return '<section class="card">' +
        '<div class="card-head"><div><h2>' + esc(g.title) + '</h2><p>点击任意指标卡可 3D 翻转查看最近测量明细与参考说明</p></div>' +
        '<button type="button" class="btn-mini" data-action="add-lab">＋ 补录指标</button></div>' +
        '<div class="flip-grid">' + gDefs.map(function (d) { return metricCardHtml(prof, d) }).join('') + '</div>' +
      '</section>'
    }).join('')
  }

  function renderTimeline(prof, sub) {
    var defs = metricDefs()
    if (sub === 'discrete') {
      var discDefs = defs.filter(isDiscrete)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>离散症状与尿量节点轨（寒战等级 / 少尿等级）</h2><p>严格以离散散点（chartMode: dots）记录每次发作节点，不连折线</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-lab">＋ 记录离散节点</button></div>' +
        '<div class="flip-grid">' + discDefs.map(function (d) { return metricCardHtml(prof, d) }).join('') + '</div>' +
      '</section>'
    }

    var pickedDefs = state.sel.map(defOf).filter(Boolean)
    if (!pickedDefs.length) pickedDefs = defs.slice(0, 3)

    var seriesMap = {}
    var allDates = []
    pickedDefs.forEach(function (d) {
      var rows = labsFor(prof, d.key, state.range)
      seriesMap[d.key] = rows
      rows.forEach(function (r) { if (r.date) allDates.push(String(r.date).slice(0, 10)) })
    })
    ;(prof.treatments || []).forEach(function (t) {
      if (t.startDate) allDates.push(String(t.startDate).slice(0, 10))
      if (t.endDate) allDates.push(String(t.endDate).slice(0, 10))
    })
    allDates.sort()
    var minMs = allDates.length ? Date.parse(allDates[0] + 'T00:00:00') : Date.parse('2026-11-01T00:00:00')
    var maxMs = allDates.length ? Date.parse(allDates[allDates.length - 1] + 'T00:00:00') : Date.parse('2026-11-27T00:00:00')
    if (maxMs <= minMs) maxMs = minMs + 86400000 * 3

    var W = 900, H = 380
    var padL = 46, padR = 188, padT = 82, padB = 34
    var plotW = W - padL - padR
    var plotH = H - padT - padB

    function xFor(iso) {
      var ms = Date.parse(String(iso || '').slice(0, 10) + 'T00:00:00')
      if (!isFinite(ms)) return padL
      return padL + ((ms - minMs) / (maxMs - minMs)) * plotW
    }

    /* 顶部错行治疗泳道（在 padT 上方独立区域绘制，开关泳道绝不改曲线坐标） */
    var swimHtml = ''
    if (state.showEpisodes && (prof.treatments || []).length) {
      var trs = prof.treatments || []
      swimHtml = '<g data-swimlanes="true">' + trs.map(function (t, i) {
        var rowIdx = i % 3
        var y = 10 + rowIdx * 22
        var x1 = xFor(t.startDate)
        var x2 = t.endDate ? xFor(t.endDate) : (padL + plotW)
        var w = Math.max(22, x2 - x1)
        var col = swimColor(t.courseKind)
        return '<rect x="' + x1.toFixed(1) + '" y="' + y + '" width="' + w.toFixed(1) + '" height="17" rx="4" fill="' + col + '" opacity="0.20" stroke="' + col + '" stroke-width="1"/>' +
          '<text x="' + (x1 + 5).toFixed(1) + '" y="' + (y + 12) + '" font-size="10.5" fill="#162433">' + esc(t.title) + '</text>'
      }).join('') + '</g>'
    }

    /* 水平参考网格 */
    var gridHtml = [0, 0.25, 0.5, 0.75, 1].map(function (frac) {
      var y = padT + plotH - frac * plotH
      return '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="#cfe0ee" stroke-dasharray="2,3"/>'
    }).join('')

    /* 5 刻度 X 轴 */
    var axisHtml = [0, 0.25, 0.5, 0.75, 1].map(function (frac) {
      var ms = minMs + frac * (maxMs - minMs)
      var d = new Date(ms).toISOString().slice(5, 10)
      var x = padL + frac * plotW
      return '<line x1="' + x.toFixed(1) + '" y1="' + (padT + plotH) + '" x2="' + x.toFixed(1) + '" y2="' + (padT + plotH + 5) + '" stroke="#94aec4"/>' +
        '<text x="' + x.toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" font-size="11" fill="#50677d">' + d + '</text>'
    }).join('') + '<line x1="' + padL + '" y1="' + (padT + plotH) + '" x2="' + (W - padR) + '" y2="' + (padT + plotH) + '" stroke="#94aec4"/>'

    /* 绘制曲线与离散散点，收集末端标签坐标 */
    var endLabels = []
    var curvesBody = pickedDefs.map(function (def) {
      var rows = seriesMap[def.key] || []
      if (!rows.length) return ''
      var allRows = labsFor(prof, def.key, 'all')
      var allVals = allRows.map(function (r) { return Number(r.value) })
      var mn = Math.min.apply(null, allVals), mx = Math.max.apply(null, allVals)
      var span = mx - mn || 1

      var pts = rows.map(function (r) {
        var x = xFor(r.date)
        var y = padT + plotH - ((Number(r.value) - mn) / span) * (plotH - 12) - 6
        return { x: x, y: y, r: r }
      })

      var pathEl = ''
      if (!isDiscrete(def) && pts.length >= 2) {
        var dStr = pts.map(function (pt, idx) { return (idx === 0 ? 'M' : 'L') + pt.x.toFixed(1) + ' ' + pt.y.toFixed(1) }).join(' ')
        pathEl = '<path d="' + dStr + '" fill="none" stroke="' + esc(def.color) + '" stroke-width="2.4" stroke-linecap="round"/>'
      }

      var dotsEl = pts.map(function (pt, idx) {
        return '<circle cx="' + pt.x.toFixed(1) + '" cy="' + pt.y.toFixed(1) + '" r="' + (isDiscrete(def) ? '5' : '4') + '" fill="' + esc(def.color) + '" stroke="#fff" stroke-width="1.5" style="cursor:pointer" data-pin-metric="' + esc(def.key) + '" data-pin-idx="' + idx + '"/>'
      }).join('')

      var lastPt = pts[pts.length - 1]
      endLabels.push({
        key: def.key,
        color: def.color,
        x: W - padR + 10,
        y: lastPt.y,
        text: shortTitleOf(def) + ' ' + fmtNum(lastPt.r.value, def.decimals) + (def.unit ? ' ' + def.unit : '')
      })

      return '<g data-series="' + esc(def.key) + '">' + pathEl + dotsEl + '</g>'
    }).join('')

    /* 右侧末端标签防重叠排布（最小间距 18px，双向避让 + padR=188 确保完整不截断） */
    endLabels.sort(function (a, b) { return a.y - b.y })
    for (var li = 1; li < endLabels.length; li++) {
      if (endLabels[li].y - endLabels[li - 1].y < 18) endLabels[li].y = endLabels[li - 1].y + 18
    }
    var maxLabelY = padT + plotH - 4
    if (endLabels.length && endLabels[endLabels.length - 1].y > maxLabelY) {
      endLabels[endLabels.length - 1].y = maxLabelY
      for (var lj = endLabels.length - 2; lj >= 0; lj--) {
        if (endLabels[lj + 1].y - endLabels[lj].y < 18) endLabels[lj].y = endLabels[lj + 1].y - 18
      }
    }
    var endLabelsHtml = endLabels.map(function (lb) {
      var clampedY = Math.min(maxLabelY, Math.max(padT + 10, lb.y))
      return '<text x="' + lb.x + '" y="' + clampedY.toFixed(1) + '" font-size="11.5" font-weight="600" fill="' + esc(lb.color) + '">' + esc(lb.text) + '</text>'
    }).join('')

    var legendHtml = '<div class="chart-legend">' + pickedDefs.map(function (d) {
      var rs = seriesMap[d.key] || []
      var last = rs.length ? rs[rs.length - 1] : null
      if (!last) return '<span><i style="background:' + esc(d.color) + '"></i><b>' + esc(shortTitleOf(d)) + '</b><em>暂无</em></span>'
      var allRs = labsFor(prof, d.key, 'all')
      var vals = allRs.map(function (r) { return Number(r.value) })
      var lo = fmtNum(Math.min.apply(null, vals), d.decimals), hi = fmtNum(Math.max.apply(null, vals), d.decimals)
      return '<span><i style="background:' + esc(d.color) + '"></i><b>' + esc(shortTitleOf(d)) + ' ' + esc(fmtNum(last.value, d.decimals)) + ' ' + esc(d.unit) + '</b><em>全期 ' + esc(lo) + '–' + esc(hi) + '（' + rs.length + '点' + (isDiscrete(d) ? ' · 离散散点' : '') + '）</em></span>'
    }).join('') + '</div>'

    var swimLegendHtml = (state.showEpisodes && (prof.treatments || []).length)
      ? '<div class="swim-legend">' + (prof.treatments || []).map(function (t) {
          return '<span><i style="background:' + swimColor(t.courseKind) + '"></i>' + esc(t.title) + '（' + esc(t.startDate || '') + (t.endDate ? ' 至 ' + esc(t.endDate) : ' 至今') + '）</span>'
        }).join('') + '</div>' : ''

    var checks = defs.map(function (d) {
      var checked = state.sel.indexOf(d.key) >= 0
      return '<label class="chk-pill' + (checked ? ' on' : '') + '">' +
        '<input type="checkbox" data-pick-metric="' + esc(d.key) + '"' + (checked ? ' checked' : '') + '>' +
        '<span class="dot" style="background:' + esc(d.color) + '"></span>' +
        '<span>' + esc(shortTitleOf(d)) + (isDiscrete(d) ? '（离散）' : '') + '</span>' +
      '</label>'
    }).join('')

    var pinBox = state.pinnedPoint
      ? '<div class="pin-box"><strong>已固定点位：' + esc(state.pinnedPoint.title) + '</strong> · ' + esc(state.pinnedPoint.date) + ' · <b>' + esc(state.pinnedPoint.value) + ' ' + esc(state.pinnedPoint.unit) + '</b>（' + esc(state.pinnedPoint.org || '门诊/患者') + '）<button type="button" class="btn-mini" data-action="go-page" data-to="records">查看原件</button></div>'
      : ''

    return '<section class="card">' +
      '<div class="card-head"><div><h2>Sepsis 多指标病情一图秀</h2><p>5 刻度时间轴 + 顶部错行治疗泳道（开关泳道不改曲线坐标）；寒战等级与少尿等级严格以离散散点（dots）渲染不连折线</p></div>' +
      '<div class="toolbar">' +
        '<select id="chart-range" aria-label="时间窗">' +
          '<option value="all"' + (state.range === 'all' ? ' selected' : '') + '>全部时间</option>' +
          '<option value="1y"' + (state.range === '1y' ? ' selected' : '') + '>近 1 年</option>' +
          '<option value="6m"' + (state.range === '6m' ? ' selected' : '') + '>近 6 个月</option>' +
          '<option value="3m"' + (state.range === '3m' ? ' selected' : '') + '>近 3 个月</option>' +
        '</select>' +
        '<label class="chk-pill' + (state.showEpisodes ? ' on' : '') + '"><input type="checkbox" id="toggle-episodes"' + (state.showEpisodes ? ' checked' : '') + '><span>显示治疗泳道</span></label>' +
      '</div></div>' +
      '<div class="metric-picker">' + checks + '</div>' +
      legendHtml +
      '<div class="chart-wrap"><svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="脓毒症与严重感染多指标一图秀">' +
        swimHtml + gridHtml + curvesBody + endLabelsHtml + axisHtml +
      '</svg></div>' +
      '<p class="chart-note">↑ 连续曲线按该指标全期范围独立归一化（0–100%），右侧末端标签已完整展示且防重叠排布（padR=' + padR + '）；离散节点仅绘制圆点</p>' +
      pinBox +
      swimLegendHtml +
    '</section>'
  }

  function renderModalityCardsSection(prof) {
    var selKey = state.selectedModality || 'CRBSI'
    var selected = PATHWAY_MODALITIES[0]
    for (var i = 0; i < PATHWAY_MODALITIES.length; i++) {
      if (PATHWAY_MODALITIES[i].key === selKey) { selected = PATHWAY_MODALITIES[i]; break }
    }
    var linkedHosps = getEmergencyHospitals(prof).filter(function (h) { return h.pathwayGroup === selected.pathwayGroup })

    var cardsHtml = '<div class="modality-grid">' + PATHWAY_MODALITIES.map(function (m) {
      var isAct = m.key === selected.key
      return '<button type="button" class="modality-card' + (isAct ? ' active' : '') + '" data-action="select-modality" data-modality="' + esc(m.key) + '">' +
        '<div class="modality-head"><strong>' + esc(m.title) + '</strong><span class="modality-badge">' + esc(m.badge) + '</span></div>' +
        '<div class="modality-rows">' +
          '<div><b>机制：</b>' + esc(m.dims.mechanism) + '</div>' +
          '<div><b>红线：</b>' + esc(m.dims.redline) + '</div>' +
          '<div><b>时间窗：</b>' + esc(m.dims.window) + '</div>' +
        '</div>' +
      '</button>'
    }).join('') + '</div>'

    var detailHtml = '<div class="modality-detail-box">' +
      '<div class="card-head"><div><h3>' + esc(selected.title) + ' · 关键提醒与联动医院</h3><p>当前已选中该感染源/通道路径，可直接查看注意事项、待向医生核实的问题并一键跳转对应应急医院组</p></div>' +
      '<button type="button" class="btn-primary" data-action="jump-hosp-group" data-group="' + esc(selected.pathwayGroup) + '">查看「' + esc(groupInfoOf(selected.pathwayGroup).label) + '」应急医院 →</button></div>' +
      '<div class="kv-grid">' +
        '<div class="kv-item"><span>日常与急诊前提醒</span><ul class="list">' + selected.reminders.map(function (r) { return '<li>' + esc(r) + '</li>' }).join('') + '</ul></div>' +
        '<div class="kv-item"><span>带去问急诊/主诊医生的问题</span><ul class="list">' + selected.questions.map(function (q) { return '<li>' + esc(q) + '</li>' }).join('') + '</ul></div>' +
      '</div>' +
      '<div style="margin-top:10px;font-size:12.5px;"><b>已登记关联应急医院（' + linkedHosps.length + ' 家）：</b>' +
        (linkedHosps.length
          ? linkedHosps.map(function (h) { return '<span class="tag ok" style="margin-right:6px;">#' + h.rank + ' ' + esc(h.name) + '（' + esc(h.phone || '—') + '）</span>' }).join('')
          : '<span class="muted">当前分组暂未登记医院，可点右上角按钮新增</span>') +
      '</div>' +
    '</div>'

    var dimRows = [
      ['通道与感染源机制', 'mechanism'],
      ['居家/院前禁忌与红线', 'redline'],
      ['关键标本与检查', 'specimens'],
      ['典型风险与并发症', 'risks'],
      ['时间窗与再干预', 'window'],
      ['对应医疗资源与科室', 'dept']
    ]
    var tableHtml = '<div class="table-wrap"><table class="compare-table"><thead><tr><th>对比维度</th>' +
      PATHWAY_MODALITIES.map(function (m) { return '<th>' + esc(m.badge) + '</th>' }).join('') +
      '</tr></thead><tbody>' +
      dimRows.map(function (dr) {
        return '<tr><td><b>' + esc(dr[0]) + '</b></td>' +
          PATHWAY_MODALITIES.map(function (m) { return '<td>' + esc(m.dims[dr[1]]) + '</td>' }).join('') +
          '</tr>'
      }).join('') +
      '</tbody></table></div>'

    return '<section class="card">' +
      '<div class="card-head"><div><h2>感染源与通道管理对比卡（4 类核心路径 × 6 维对照）</h2><p>点击任意卡片查看对应红线提醒、待问医生问题，并直接联动「应急医院和医生」对应救治组</p></div></div>' +
      cardsHtml + detailHtml + tableHtml +
    '</section>'
  }

  function renderTreatment(prof, sub) {
    if (sub === 'modality_cards') return renderModalityCardsSection(prof)
    if (sub === 'episodes') {
      var eps = filterPublicRecords(prof.episodes)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>脓毒症/严重感染发作、Hour-1 窗与导管禁冲管红线</h2><p>记录识别 T0 至首剂广谱静脉抗菌药时间差、乳酸采样、晶体液复苏及导管红线，系统不作临床裁定</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-episode">＋ 记录新发作事件</button></div>' +
        '<ul class="list">' + (eps.map(function (ep) {
          var winTag = ep.doorToAbxMin != null
            ? (ep.doorToAbxMin <= 60 ? '<span class="tag ok">' + ep.doorToAbxMin + ' 分钟（&lt;60min 达标）</span>' : '<span class="tag warn">' + ep.doorToAbxMin + ' 分钟（超 60min 窗）</span>')
            : '<span class="tag">耗时待补</span>'
          return '<li><div><strong>' + esc(ep.episodeDate) + ' · 峰值体温 ' + fmtNum(ep.peakTempC, 1) + '°C · 最低 MAP ' + fmtNum(ep.minMapMmhg, 0) + ' mmHg</strong> ' + winTag +
            '<p class="item-body">识别 T0：' + esc(ep.t0RecognizedAt || '—') + ' → 首剂抗菌药：' + esc(ep.firstAbxAt || '—') + ' · 乳酸采样：' + esc(ep.lactateDrawnAt || '—') + ' · 晶体液复苏：' + esc(ep.fluidBolusAt || '—') + '</p>' +
            '<small>红线核对：' + esc(ep.catheterRedlineNote || '寒战高热禁自行强行冲管') + (ep.org ? ' · ' + ep.org : '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无脓毒症发作记录</li>') + '</ul>' +
      '</section>'
    }

    var trs = prof.treatments || []
    return '<section class="card">' +
      '<div class="card-head"><div><h2>液体复苏、血管活性药与抗感染降阶梯历程（同步展示于一图秀泳道）</h2><p>覆盖 30mL/kg 晶体液复苏、去甲肾上腺素维持 MAP、经验性广谱抗菌、感染源控制与降阶梯</p></div>' +
      '<button type="button" class="btn-primary" data-action="add-treatment">＋ 记录新治疗事件</button></div>' +
      '<ul class="list">' + (trs.map(function (t) {
        return '<li><div><strong><span class="dot" style="background:' + swimColor(t.courseKind) + ';display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px;"></span>' + esc(t.title) + '</strong> <span class="tag">' + esc(t.statusText || '记录中') + '</span>' +
          '<p class="item-body">' + esc(t.regimenText || '') + '</p>' +
          '<small>' + esc(t.startDate || '') + (t.endDate ? ' 至 ' + esc(t.endDate) : ' 至今') + ' · ' + esc(courseKindLabel(t.courseKind)) + (t.safetyNote ? ' · ' + esc(t.safetyNote) : '') + (t.org ? ' · ' + esc(t.org) : '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无治疗记录</li>') + '</ul>' +
      '<div class="card-foot-actions"><button type="button" class="btn-primary" data-action="add-treatment">＋ 记录新治疗事件</button></div>' +
    '</section>'
  }

  function renderScoreVarRows(vars) {
    return '<div class="score-vars">' + vars.map(function (v) {
      var missingOne = v[1] == null
      return '<div class="score-var' + (missingOne ? ' missing' : '') + '"><span>' + esc(v[0]) + '</span><b>' + (missingOne ? '待补' : esc(v[1])) + '</b></div>'
    }).join('') + '</div>'
  }

  function renderScoreLiveArea(draft) {
    var sc = computeSepsisScores(draft)
    var tVal = optNum(draft.bodyTempC), sbpVal = optNum(draft.sbpMmhg), mapVal = optNum(draft.mapMmhg)
    var rrVal = optNum(draft.respRate), hrVal = optNum(draft.heartRate), spo2Val = optNum(draft.spo2Pct)
    var lacVal = optNum(draft.lactate), pctVal = optNum(draft.pct), pltVal = optNum(draft.platelets), crVal = optNum(draft.creatinineUmol)
    var mentalVal = (draft.mentalChanged === null || draft.mentalChanged === undefined) ? null : Boolean(draft.mentalChanged)

    var qTag = sc.qsofaScore == null
      ? '<span class="tag warn">待补字段</span>'
      : '<span class="tag ' + (sc.qsofaScore >= 2 ? 'danger' : (sc.qsofaScore === 1 ? 'warn' : 'ok')) + '">' + (sc.qsofaScore >= 2 ? '命中 ≥2 项' : (sc.qsofaScore === 1 ? '命中 1 项' : '0 项命中')) + '</span>'
    var qValue = sc.qsofaScore == null
      ? '<div class="score-big-num" style="font-size:16px;color:var(--amber)">暂不合计</div><small>待补：' + esc(sc.qMissing.join(' / ')) + '</small>'
      : '<div class="score-big-num">' + sc.qsofaScore + ' <small>/ 3 分</small></div>'

    var nTag = sc.news2Total == null
      ? '<span class="tag warn">待补字段</span>'
      : '<span class="tag ' + (sc.news2Total >= 7 ? 'danger' : (sc.news2Total >= 5 ? 'warn' : 'ok')) + '">' + sc.news2Total + ' 分</span>'
    var nValue = sc.news2Total == null
      ? '<div class="score-big-num" style="font-size:16px;color:var(--amber)">暂不合计</div><small>待补：' + esc(sc.nMissing.join(' / ')) + '</small>'
      : '<div class="score-big-num">' + sc.news2Total + ' <small>分</small></div>'

    var cardsHtml = '<div class="score-cards-grid">' +
      '<div class="score-result-card">' +
        '<div class="fc-head"><strong>qSOFA 快速序贯评分</strong>' + qTag + '</div>' +
        qValue +
        renderScoreVarRows(sc.qVars) +
        '<small>仅作已录客观数值算术对照，供急诊/重症医生参考</small>' +
      '</div>' +
      '<div class="score-result-card">' +
        '<div class="fc-head"><strong>NEWS2 早期预警评分</strong>' + nTag + '</div>' +
        nValue +
        renderScoreVarRows(sc.nVars) +
        '<small>按标准生理参数表实时累加，与上表同源同步</small>' +
      '</div>' +
      '<div class="score-result-card">' +
        '<div class="fc-head"><strong>SOFA 核心器官要素对照</strong><span class="tag ' + (sc.sofaHits.length >= 2 ? 'danger' : (sc.sofaHits.length === 1 ? 'warn' : 'ok')) + '">' + sc.sofaHits.length + ' 项触发</span></div>' +
        '<div class="score-big-num">' + sc.sofaHits.length + ' <small>项要素</small></div>' +
        renderScoreVarRows(sc.sVars) +
        '<small>完整 SOFA 需结合氧合指数 PaO₂/FiO₂、胆红素及升压药剂量由医生核定</small>' +
      '</div>' +
    '</div>'

    var sharedRows = [
      ['呼吸频率 RR', '≥22 次/分 (+1)', '≤8/+3 · 9-11/+1 · 21-24/+2 · ≥25/+3', '—', rrVal != null ? rrVal + ' 次/分' : '未登记'],
      ['收缩压 SBP / MAP', 'SBP ≤100 (+1)', 'SBP ≤90/+3 · 91-100/+2 · 101-110/+1', 'MAP <70 mmHg (循环)', (sbpVal != null ? 'SBP ' + sbpVal : '—') + ' / ' + (mapVal != null ? 'MAP ' + mapVal + ' mmHg' : '—')],
      ['意识状态', '意识改变 (+1)', '新发意识改变 (+3)', '意识改变 (神经)', mentalVal === true ? '嗜睡/模糊/淡漠' : (mentalVal === false ? '清醒' : '未登记')],
      ['血氧 SpO₂ / 体温 / 心率', '—', 'SpO₂≤95 · 体温 · 心率分档', 'SpO₂ <92% (呼吸)', (spo2Val != null ? spo2Val + '%' : '—') + ' / ' + (tVal != null ? tVal + '°C' : '—') + ' / ' + (hrVal != null ? hrVal + ' 次/分' : '—')],
      ['血小板 PLT / 血肌酐 Cr', '—', '—', 'PLT <150/<100 · Cr ≥110/171', (pltVal != null ? pltVal + ' ×10⁹/L' : '—') + ' / ' + (crVal != null ? crVal + ' μmol/L' : '—')],
      ['动脉乳酸 / 降钙素原 PCT', '—', '—', '乳酸 >2.0 · PCT ≥2.0 (灌注/感染)', (lacVal != null ? lacVal.toFixed(1) + ' mmol/L' : '—') + ' / ' + (pctVal != null ? pctVal.toFixed(2) + ' ng/mL' : '—')]
    ]

    var tableHtml = '<div class="section-title"><div><h2>三套评分共享变量实时对照表</h2><p>同一份记录同步驱动 qSOFA · NEWS2 · SOFA 核心器官要素。</p></div></div>' +
      '<div class="card"><table class="data-table"><thead><tr><th>变量</th><th>qSOFA</th><th>NEWS2</th><th>SOFA 核心要素</th><th>当前输入值</th></tr></thead><tbody>' +
      sharedRows.map(function (r) {
        return '<tr><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td><td>' + esc(r[2]) + '</td><td>' + esc(r[3]) + '</td><td>' + esc(r[4]) + '</td></tr>'
      }).join('') +
      '</tbody></table><p class="small-note">「未登记」不是「正常」；本台不会把没记录的字段当作 0 分。</p></div>'

    return cardsHtml + tableHtml
  }

  function renderScoresUnified(prof) {
    var draft = state.scoreDraft || defaultScoreInputs(prof)
    var badgeText = state.scoreDraft ? '⚡ 实时试算中（未保存）' : '✓ 已同步本机档案/SQLite'
    var modeTabs = '<div class="score-mode-tabs">' +
      '<button type="button" class="score-mode-btn' + (state.scoreMode === 'manual' ? ' active' : '') + '" data-action="set-score-mode" data-mode="manual">⌨️ 手工快速输入（实时算分）</button>' +
      '<button type="button" class="score-mode-btn' + (state.scoreMode === 'voice' ? ' active' : '') + '" data-action="set-score-mode" data-mode="voice">🎙️ 语音/一句话急诊后录入（写库）</button>' +
      '<span id="score-live-badge" class="score-live-badge">' + badgeText + '</span>' +
    '</div>'

    var voiceHtml = '<div class="score-voice-box">' +
      '<textarea id="unified-voice-input" rows="3" placeholder="直接说或粘贴急诊化验/体征，例如：今天体温 38.9 度，呼吸 24 次，收缩压 92，MAP 62，心率 114，血氧 93，乳酸 3.6，PCT 12.4，血小板 98，肌酐 148，意识模糊">' + esc(state.scoreVoiceText || '') + '</textarea>' +
      '<div class="toolbar">' +
        '<button type="button" class="btn-primary" data-action="save-voice-score">保存并评分</button>' +
        '<button type="button" class="btn-ghost" data-action="fill-voice-sample">填入急诊口述示例</button>' +
        '<small>解析后自动生成化验/体征记录写入本机 SQLite，并同步更新 qSOFA、NEWS2、SOFA 与看板 3D 指标卡</small>' +
      '</div>' +
    '</div>'

    var formHtml = '<form id="unified-score-form">' +
      '<div class="score-form-grid">' +
        '<label class="fld"><span>日期</span><input name="date" type="date" value="' + esc(draft.date || '') + '"></label>' +
        '<label class="fld"><span>体温 (°C)</span><input name="bodyTempC" type="number" step="0.1" value="' + (draft.bodyTempC == null ? '' : esc(draft.bodyTempC)) + '"></label>' +
        '<label class="fld"><span>收缩压 SBP (mmHg)</span><input name="sbpMmhg" type="number" step="1" value="' + (draft.sbpMmhg == null ? '' : esc(draft.sbpMmhg)) + '"></label>' +
        '<label class="fld"><span>平均动脉压 MAP (mmHg)</span><input name="mapMmhg" type="number" step="1" value="' + (draft.mapMmhg == null ? '' : esc(draft.mapMmhg)) + '"></label>' +
        '<label class="fld"><span>呼吸频率 RR (次/分)</span><input name="respRate" type="number" step="1" value="' + (draft.respRate == null ? '' : esc(draft.respRate)) + '"></label>' +
        '<label class="fld"><span>心率 HR (次/分)</span><input name="heartRate" type="number" step="1" value="' + (draft.heartRate == null ? '' : esc(draft.heartRate)) + '"></label>' +
        '<label class="fld"><span>血氧 SpO₂ (%)</span><input name="spo2Pct" type="number" step="1" value="' + (draft.spo2Pct == null ? '' : esc(draft.spo2Pct)) + '"></label>' +
        '<label class="fld"><span>动脉血乳酸 (mmol/L)</span><input name="lactate" type="number" step="0.1" value="' + (draft.lactate == null ? '' : esc(draft.lactate)) + '"></label>' +
        '<label class="fld"><span>降钙素原 PCT (ng/mL)</span><input name="pct" type="number" step="0.01" value="' + (draft.pct == null ? '' : esc(draft.pct)) + '"></label>' +
        '<label class="fld"><span>血小板 PLT (×10⁹/L)</span><input name="platelets" type="number" step="1" value="' + (draft.platelets == null ? '' : esc(draft.platelets)) + '"></label>' +
        '<label class="fld"><span>血肌酐 Cr (μmol/L)</span><input name="creatinineUmol" type="number" step="1" value="' + (draft.creatinineUmol == null ? '' : esc(draft.creatinineUmol)) + '"></label>' +
        '<label class="fld"><span>意识状态</span><select name="mentalChanged"><option value="0"' + (!draft.mentalChanged ? ' selected' : '') + '>清醒</option><option value="1"' + (draft.mentalChanged ? ' selected' : '') + '>嗜睡/模糊/淡漠</option></select></label>' +
      '</div>' +
      '<div class="toolbar">' +
        '<button type="button" class="btn-primary" data-action="save-unified-score">保存并评分</button>' +
        '<button type="button" class="btn-ghost" data-action="reset-unified-score">恢复档案已存值</button>' +
        '<small>修改上方任意字段，下方三套评分即时重算；点击保存后写入 SQLite</small>' +
      '</div>' +
    '</form>'

    return '<section class="card">' +
      '<div class="card-head"><div><h2>同源多评分统一工作台（qSOFA + NEWS2 + SOFA 核心要素）</h2><p>急诊后通过语音或手工快速录入同一组化验与体征，点击「保存并评分」写入本机 SQLite 并同步更新全部评分与指标卡</p></div></div>' +
      '<div class="score-unified-box">' + modeTabs + (state.scoreMode === 'voice' ? voiceHtml : formHtml) + '</div>' +
      '<div id="score-live-area">' + renderScoreLiveArea(draft) + '</div>' +
    '</section>'
  }

  function renderCare(prof, sub) {
    if (sub === 'scores_unified') return renderScoresUnified(prof)
    var eps = filterPublicRecords(prof.episodes)
    if (sub === 'microbiology') {
      return '<section class="card">' +
        '<div class="card-head"><div><h2>双套血培养（外周 + 导管）与感染源控制照录</h2><p>严格原话照录微生物学报告与报阳时间差（DTP），工作台不作致病菌归属裁定</p></div></div>' +
        '<ul class="list">' + (eps.map(function (ep) {
          return '<li><div><strong>' + esc(ep.episodeDate) + ' · ' + esc(ep.org || '急诊/住院检验') + '</strong>' +
            '<p class="item-body">' + esc(ep.bloodCultureVerbatim || '未登记血培养原话') + '</p>' +
            '<small>' + esc(ep.note || '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无血培养记录</li>') + '</ul>' +
      '</section>'
    }

    return '<section class="card">' +
      '<div class="card-head"><div><h2>qSOFA 与 SOFA 客观要素原话照录（仅展示事实，不作医疗裁定）</h2><p>工作台不计算风险分层或器官衰竭结论，仅完整保存呼吸频率、意识、血压、氧合、血小板、胆红素与肌酐等客观要素</p></div></div>' +
      '<ul class="list">' + (eps.map(function (ep) {
        return '<li><div><strong>' + esc(ep.episodeDate) + ' · 背景：' + esc(prof.primaryTumorText || '—') + '</strong>' +
          '<p class="item-body"><b>qSOFA 客观要素：</b>' + esc(ep.qsofaElementsVerbatim || '待补充') + '</p>' +
          '<p class="item-body"><b>SOFA 客观要素：</b>' + esc(ep.sofaElementsVerbatim || '待补充') + '</p>' +
          '<small>' + esc(ep.org || '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无 qSOFA/SOFA 客观要素记录</li>') + '</ul>' +
    '</section>'
  }

  function renderTrials(prof, sub) {
    if (sub === 'saved') {
      var saved = prof.savedTrials || []
      return '<section class="card">' +
        '<div class="card-head"><div><h2>已收藏待问临床试验（' + saved.length + ' 项）</h2><p>登记状态一律未核实，仅供复诊与主诊医生讨论</p></div></div>' +
        '<ul class="list">' + (saved.map(function (s) {
          return '<li><div><strong>' + esc(s.nctId) + '</strong> <span class="tag ok">' + esc(s.tierLabel) + '</span><small>' + esc(s.statusNote || '登记状态，未核实') + ' · 命中 ' + esc(s.matchedCount) + '/' + esc(s.checkedCount) + '（待确认 ' + esc(s.unknownCount) + '）</small></div></li>'
        }).join('') || '<li class="muted">暂无已收藏试验</li>') + '</ul>' +
      '</section>'
    }

    var TM = window.TrialMatch
    var records = state.trialRecords || data().TRIAL_STUDIES || []
    var kw = (state.trialPrefs.keyword || '').trim().toLowerCase()
    var filtered = records.filter(function (r) {
      if (!kw) return true
      return JSON.stringify(r).toLowerCase().indexOf(kw) >= 0
    })

    var cardsHtml = filtered.map(function (r) {
      var sc = TM ? TM.matchTrial(r, state.trialPrefs) : { pct: null, tier: '需补充信息', evidence: [], matchedCount: 0, checkedCount: 0, honestyNote: '' }
      var scoreText = sc.pct == null ? '待补' : (sc.pct + '%')
      var tierCls = sc.pct >= 75 ? 'ok' : (sc.pct === 0 ? 'warn' : '')
      var evHtml = (sc.evidence || []).map(function (it) {
        return '<li><b>' + esc(it.state) + '</b> <span>' + esc(it.label) + '</span><small>' + esc(it.got) + '</small></li>'
      }).join('')
      return '<div class="trial-card">' +
        '<div class="tc-main">' +
          '<div class="tc-head"><h3>' + esc(r.title || r.fullTitle) + '</h3><span class="tag">' + esc(r.nctId) + '</span>' + (r.hasChinaSite ? '<span class="tag ok">含中国/港澳台中心</span>' : '') + '</div>' +
          '<p class="tc-meta">' + esc(r.phase || '未注明分期') + ' · ' + esc(r.rawStudyType || '') + ' · 登记状态未核实（快照 ' + esc(r.snapshotDate || '2026-11-27') + '）</p>' +
          '<p class="tc-sub">适应症：' + esc((r.conditions || []).join(' / ') || '—') + '</p>' +
          '<ul class="tc-ev">' + evHtml + '</ul>' +
          '<div class="tc-foot"><span>' + esc(sc.honestyNote) + '</span><a class="btn-mini" href="' + esc(r.url || '#') + '" target="_blank" rel="noopener noreferrer">官方登记页 ↗</a></div>' +
        '</div>' +
        '<div class="tc-score ' + tierCls + '"><small>登记字段符合度</small><strong>' + esc(scoreText) + '</strong><span>' + esc(sc.tier) + '</span><em>' + esc(sc.matchedCount) + ' / ' + esc(sc.checkedCount) + ' 项对得上</em></div>' +
      '</div>'
    }).join('')

    return '<section class="card">' +
      '<div class="card-head"><div><h2>Sepsis 临床试验粗筛对照（快照共 ' + (state.trialSnapshotTotal || records.length) + ' 项）</h2><p>仅对照客观快照字段；健康志愿者/预防性疫苗试验一律硬排除（pct: 0, 硬性条件不满足）；所有登记状态标注「未核实」</p></div></div>' +
      '<div class="toolbar wrap">' +
        '<select id="trial-type" aria-label="研究类型">' +
          '<option value="all"' + (state.trialPrefs.type === 'all' ? ' selected' : '') + '>全部类型</option>' +
          '<option value="interventional"' + (state.trialPrefs.type === 'interventional' ? ' selected' : '') + '>干预性研究</option>' +
          '<option value="observational"' + (state.trialPrefs.type === 'observational' ? ' selected' : '') + '>观察性研究</option>' +
        '</select>' +
        '<select id="trial-region" aria-label="地区偏好">' +
          '<option value="all"' + (state.trialPrefs.region === 'all' ? ' selected' : '') + '>全部地区</option>' +
          '<option value="china"' + (state.trialPrefs.region === 'china' ? ' selected' : '') + '>优先中国/港澳台中心</option>' +
        '</select>' +
        '<select id="trial-phase" aria-label="临床阶段">' +
          '<option value="all"' + (state.trialPrefs.phase === 'all' ? ' selected' : '') + '>全部阶段</option>' +
          '<option value="resuscitation"' + (state.trialPrefs.phase === 'resuscitation' ? ' selected' : '') + '>早期复苏与乳酸/休克管理</option>' +
          '<option value="deescalation"' + (state.trialPrefs.phase === 'deescalation' ? ' selected' : '') + '>抗感染降阶梯/PCT疗程/PICS</option>' +
        '</select>' +
        '<input type="search" id="trial-kw" placeholder="筛选词（如 sepsis / lactate / PCT / CRBSI）" value="' + esc(state.trialPrefs.keyword) + '">' +
      '</div>' +
      '<div class="trial-list">' + (cardsHtml || '<p class="muted">未检索到匹配快照，或正在从本机快照加载…</p>') + '</div>' +
    '</section>'
  }

  function renderRecords(prof, sub) {
    if (sub === 'meds') {
      var meds = filterPublicRecords(prof.meds)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>在用与近期抗菌/支持药物（原医嘱照录）</h2><p>记录起始日期、频次与耐受备注</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-med">＋ 记录用药</button></div>' +
        '<ul class="list">' + (meds.map(function (m) {
          return '<li><div><strong>' + esc(m.name) + '</strong><p class="item-body">' + esc(m.schedule || '') + '</p><small>起始 ' + esc(m.since || '—') + (m.note ? ' · ' + esc(m.note) : '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无用药记录</li>') + '</ul>' +
      '</section>'
    }

    if (sub === 'hospitals') {
      var allHosps = getEmergencyHospitals(prof)
      var fKey = state.hospGroupFilter || 'all'
      var shownHosps = fKey === 'all' ? allHosps : allHosps.filter(function (h) { return h.pathwayGroup === fKey })
      var filterPills = '<div class="loop-step-bar">' +
        '<button type="button" class="loop-step-pill' + (fKey === 'all' ? ' active' : '') + '" data-action="filter-hosp-group" data-group="all">全部救治组（' + allHosps.length + '）</button>' +
        PATHWAY_GROUPS.map(function (g) {
          var cnt = allHosps.filter(function (h) { return h.pathwayGroup === g.key }).length
          return '<button type="button" class="loop-step-pill' + (fKey === g.key ? ' active' : '') + '" data-action="filter-hosp-group" data-group="' + esc(g.key) + '">' + esc(g.label) + '（' + cnt + '）</button>'
        }).join('') +
      '</div>'

      var hospCards = shownHosps.map(function (h, idx) {
        var isTop = h.rank === 1 || (fKey === 'all' && idx === 0)
        var gInfo = groupInfoOf(h.pathwayGroup)
        return '<div class="er-hosp-card' + (isTop ? ' top-choice' : '') + '" draggable="true" data-er-hosp-id="' + esc(h.id) + '">' +
          (isTop ? '<span class="er-heart-badge">🏠❤️ 首选送医</span>' : '') +
          '<div><span class="tag">' + esc(gInfo.shortLabel) + ' · 第 ' + esc(h.rank || (idx + 1)) + ' 顺位</span></div>' +
          '<strong>' + esc(h.name) + '</strong>' +
          '<div class="er-hosp-meta">' +
            '<div>科室：' + esc(h.dept || '—') + '</div>' +
            '<div>团队/医生：' + esc(h.doctor || '值班团队') + '</div>' +
            '<div>24h 电话：<b>' + esc(h.phone || '—') + '</b></div>' +
            (h.address ? '<div>位置：' + esc(h.address) + '</div>' : '') +
            (h.greenChannel ? '<div>绿色通道：' + esc(h.greenChannel) + '</div>' : '') +
          '</div>' +
          '<div class="er-cap-list">' +
            (h.capabilityVerified ? '<span class="tag ok">✅ 已通过救治能力核查门禁</span>' : '<span class="tag danger">⚠️ 未完成救治能力核查</span>') +
            (h.capabilities || []).map(function (cap) { return '<span class="tag">' + esc(cap) + '</span>' }).join('') +
          '</div>' +
          (h.note ? '<small>' + esc(h.note) + '</small>' : '') +
          '<div class="er-hosp-actions">' +
            (!isTop ? '<button type="button" class="btn-mini" data-action="set-top-er-hosp" data-id="' + esc(h.id) + '">❤️ 设为首选</button>' : '') +
            '<button type="button" class="btn-mini" data-action="move-er-hosp" data-dir="up" data-id="' + esc(h.id) + '">↑</button>' +
            '<button type="button" class="btn-mini" data-action="move-er-hosp" data-dir="down" data-id="' + esc(h.id) + '">↓</button>' +
            '<button type="button" class="btn-mini" data-action="edit-er-hosp" data-id="' + esc(h.id) + '">编辑</button>' +
            '<button type="button" class="btn-mini" data-action="del-er-hosp" data-id="' + esc(h.id) + '">删除</button>' +
          '</div>' +
        '</div>'
      }).join('')

      return '<section class="card">' +
        '<div class="card-head"><div><h2>应急医院和医生（TOP 1–3 通道关联资源 · 可拖拽调序 · CRUD 存 SQLite）</h2><p>不同感染源与通道（急诊复苏与 ICU / 血管通路与静疗导管 / 介入与外科感染源引流）对应不同救治团队；支持拖拽或按钮调序，排第 1 位亮起 🏠❤️ 首选送医</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-er-hosp">＋ 新增应急医院和医生</button></div>' +
        filterPills +
        '<div class="er-hosp-grid">' + (hospCards || '<p class="muted">当前分组暂无医院记录，请点击右上角「＋ 新增应急医院和医生」添加</p>') + '</div>' +
      '</section>'
    }

    if (sub === 'import') {
      var candHtml = (state.lastImportCandidates || []).map(function (c) {
        return '<li><div><strong>' + esc(c.sourceText || c.metricCode) + '</strong><small>日期：' + esc(c.occurredAt || '未识别') + ' · 通道：' + esc(c.channel || 'local') + '</small></div>' +
          '<button type="button" class="btn-mini" data-action="verify-candidate" data-cid="' + esc(c.candidateId) + '">核对入库</button></li>'
      }).join('')
      return '<section class="card">' +
        '<div class="card-head"><div><h2>本机检验单文本抽取（MinerU 候选队列）</h2><p>支持粘贴血气乳酸、PCT、MAP、CRP、体温等文本，抽取后进入待核对队列（in_use=0），人工确认后再入库</p></div></div>' +
        '<textarea id="local-extract-text" rows="5" placeholder="示例：\n2026-11-27\n血乳酸: 2.1 mmol/L\nPCT: 4.5 ng/mL\nMAP: 72 mmHg\nCRP: 68.0 mg/L"></textarea>' +
        '<div class="toolbar"><button type="button" class="btn-primary" data-action="run-local-extract">执行本机抽取</button></div>' +
        '<ul class="list">' + (candHtml || '<li class="muted">尚未产生待核对候选</li>') + '</ul>' +
      '</section>'
    }

    var reports = filterPublicRecords(prof.reports)
    var docs = filterPublicRecords(prof.docs)
    return '<section class="card">' +
      '<div class="card-head"><div><h2>化验报告与原始档案登记</h2><p>原始文件与核对事实分表存放，避免信息混淆</p></div>' +
      '<button type="button" class="btn-primary" data-action="add-doc">＋ 登记原件</button></div>' +
      '<ul class="list">' + (reports.map(function (r) {
        return '<li><div><strong>' + esc(r.title) + '</strong> <span class="tag">' + esc(r.sourceState || '原件已登记') + '</span><p class="item-body">' + esc(r.keyFinding || '') + '</p><small>' + esc(r.reportedOn || '') + ' · ' + esc(r.kind || '') + '</small></div></li>'
      }).join('') || '') +
      (docs.map(function (d) {
        return '<li><div><strong>' + esc(d.name) + '</strong> <span class="tag ok">' + esc(d.state || '已登记') + '</span><small>' + esc(d.docDate || '') + ' · ' + esc(d.docType || '') + '</small></div></li>'
      }).join('') || '') + '</ul>' +
    '</section>'
  }

  function renderVisits(prof, sub) {
    if (sub === 'feelings') {
      var feels = prof.feelings || []
      return '<section class="card">' +
        '<div class="card-head"><div><h2>私密感受记录（三出口严格隔离）</h2><p>默认 is_private=1：绝不进入看板公开摘要、急诊复诊导出与 AI 对话上下文</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-feeling">＋ 记一条私密感受</button></div>' +
        '<ul class="list">' + (feels.map(function (f) {
          return '<li><div><strong>' + esc(f.topic || '私密自述') + '</strong> <span class="tag warn">私密隔离</span><p class="item-body">' + esc(f.body) + '</p><small>' + esc(f.notedOn || '') + ' · ' + esc(f.author || '患者') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无私密感受记录</li>') + '</ul>' +
      '</section>'
    }

    var prep = filterPublicRecords(prof.visitPrep)
    return '<section class="card">' +
      '<div class="card-head"><div><h2>急诊/重症复诊问题清单（可一键送到 AI 整理）</h2><p>仅包含公开记录与勾选导出条目，绝不含私密感受</p></div>' +
      '<div class="toolbar"><button type="button" class="btn-ghost" data-action="send-ai-summary">送到 AI 整理</button><button type="button" class="btn-primary" data-action="add-visit-prep">＋ 新增待问问题</button></div></div>' +
      '<ul class="list">' + (prep.map(function (v) {
        return '<li><div><span class="tag">' + esc(v.sourceRef || v.kind) + '</span> <strong>' + esc(v.content) + '</strong><small>' + esc(v.addedOn || '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无待问问题</li>') + '</ul>' +
    '</section>'
  }

  function renderErHandoffModal(prof) {
    if (!state.erModalOpen) return ''
    var eps = filterPublicRecords(prof.episodes)
    var ep = eps[0] || {}
    var scores = computeSepsisScores(defaultScoreInputs(prof))
    var topHosp = getEmergencyHospitals(prof)[0]
    var lac = getLatestVal(prof, 'LACTATE')
    var pct = getLatestVal(prof, 'PCT')
    var map = getLatestVal(prof, 'MAP')
    var plt = getLatestVal(prof, 'PLT')
    var cr = getLatestVal(prof, 'CR')

    return '<div class="er-modal-mask" id="er-modal-mask">' +
      '<div class="er-modal" role="dialog" aria-modal="true" aria-label="急诊医生 30 秒接手卡">' +
        '<div class="er-modal-head">' +
          '<h2>🚑 急诊医生 30 秒接手卡（脓毒症 / 严重感染）</h2>' +
          '<button type="button" class="icon-btn" data-action="close-er-card" aria-label="关闭">✕</button>' +
        '</div>' +
        '<div class="er-modal-body">' +
          '<div class="er-modal-box"><strong>1. 患者与感染源/导管背景：</strong>' + esc(prof.name) + (prof.ageYears ? '（' + prof.ageYears + '岁）' : '') + ' · ' + esc(prof.primaryTumorText || prof.tag || '未登记') + '<br><b>导管红线：</b>' + esc(ep.catheterRedlineNote || '静脉导管/输液港寒战高热严禁自行强行冲管，需规范留取双套血培养') + '</div>' +
          '<div class="er-modal-grid">' +
            '<div class="er-modal-box"><strong>2. SSC Hour-1 窗与双套血培养：</strong><br>T0：' + esc(ep.t0RecognizedAt || '—') + ' → 首剂抗菌药：' + esc(ep.firstAbxAt || '—') + (ep.doorToAbxMin != null ? '（<b>' + ep.doorToAbxMin + ' 分钟</b>）' : '') + '<br>血培养原话：' + esc(ep.bloodCultureVerbatim || '待补充') + '</div>' +
            '<div class="er-modal-box"><strong>3. 关键灌注与器官指标：</strong><br>血乳酸：<b>' + (lac != null ? lac + ' mmol/L' : '—') + '</b> · PCT：<b>' + (pct != null ? pct + ' ng/mL' : '—') + '</b><br>MAP：<b>' + (map != null ? map + ' mmHg' : '—') + '</b> · PLT：<b>' + (plt != null ? plt : '—') + '</b> · Cr：<b>' + (cr != null ? cr : '—') + '</b></div>' +
            '<div class="er-modal-box"><strong>4. 同源评分算术对照：</strong><br>qSOFA：<b>' + scores.qsofaScore + ' / 3 分</b> · NEWS2：<b>' + scores.news2Total + ' 分</b><br>SOFA 核心要素命中：<b>' + scores.sofaHits.length + ' 项</b>（' + esc(scores.sofaHits.slice(0, 3).join('、') || '平稳') + '）</div>' +
            '<div class="er-modal-box"><strong>5. 🏠❤️ 首选接手医院与医生：</strong><br>' + (topHosp ? (esc(topHosp.name) + '（' + esc(topHosp.dept) + '）<br>团队：' + esc(topHosp.doctor || '值班团队') + ' · 电话：<b>' + esc(topHosp.phone) + '</b><br>通道：' + esc(topHosp.greenChannel || '急诊绿色通道')) : '未设置应急医院') + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="er-modal-foot">' +
          '<button type="button" class="btn-ghost" data-action="go-sub" data-to="records" data-sub="hospitals">切换/管理应急医院</button>' +
          '<button type="button" class="btn-primary" data-action="close-er-card">已了解，关闭</button>' +
        '</div>' +
      '</div>' +
    '</div>'
  }

  function openErHospitalDialog(prof, existing) {
    var curGroup = (existing && existing.pathwayGroup) || (state.hospGroupFilter !== 'all' ? state.hospGroupFilter : 'er_icu')
    var gOptions = PATHWAY_GROUPS.map(function (g) {
      return '<option value="' + esc(g.key) + '"' + (g.key === curGroup ? ' selected' : '') + '>' + esc(g.label) + '</option>'
    }).join('')
    var gPrompt = groupInfoOf(curGroup).gatePrompt

    openFormDialog(existing ? '编辑应急医院和医生' : '新增应急医院和医生（TOP 1-3 送医卡）',
      '<label class="fld"><span>关联感染源/救治组 *</span><select name="pathwayGroup" id="er-hosp-group-sel">' + gOptions + '</select></label>' +
      '<label class="fld"><span>医院名称 *</span><input name="name" required value="' + esc(existing ? existing.name : '') + '" placeholder="如：示范三甲医院 · 急诊抢救中心"></label>' +
      '<label class="fld"><span>接诊科室 *</span><input name="dept" required value="' + esc(existing ? existing.dept : '') + '" placeholder="如：急诊医学科 / EICU / 血管通路中心"></label>' +
      '<label class="fld"><span>主诊/值班医生团队</span><input name="doctor" value="' + esc(existing ? existing.doctor : '') + '" placeholder="如：张主任（急诊重症团队）"></label>' +
      '<label class="fld"><span>24小时急诊/科室电话 *</span><input name="phone" required value="' + esc(existing ? existing.phone : '') + '" placeholder="如：010-8000-1120"></label>' +
      '<label class="fld"><span>位置与车程</span><input name="address" value="' + esc(existing ? existing.address : '') + '" placeholder="如：急诊楼1层（距家18分钟）"></label>' +
      '<label class="fld"><span>绿色通道说明</span><input name="greenChannel" value="' + esc(existing ? existing.greenChannel : '') + '" placeholder="如：24h Hour-1 脓毒症绿色通道"></label>' +
      '<label class="fld"><span>备忘说明</span><input name="note" value="' + esc(existing ? existing.note : '') + '" placeholder="如：既往首诊接诊团队"></label>' +
      '<div class="er-cap-gate">' +
        '<strong>🔒 防送错医院救治能力强制打勾门禁</strong>' +
        '<label class="er-cap-check"><input type="checkbox" name="capabilityVerified" value="1"' + (existing && existing.capabilityVerified ? ' checked' : '') + '><span id="er-gate-prompt-text">' + esc(gPrompt) + '</span></label>' +
      '</div>',
      function (fd) {
        if (fd.get('capabilityVerified') !== '1') {
          showToast('🔒 未通过防送错门禁：请先勾选确认该院具备对应救治能力！')
          return false
        }
        var list = getEmergencyHospitals(prof).slice()
        var grp = fd.get('pathwayGroup') || 'er_icu'
        var rec = {
          id: existing ? existing.id : ('hosp-' + Date.now().toString(36)),
          rank: existing ? existing.rank : (list.length + 1),
          pathwayGroup: grp,
          name: String(fd.get('name') || '').trim(),
          dept: String(fd.get('dept') || '').trim(),
          doctor: String(fd.get('doctor') || '').trim(),
          phone: String(fd.get('phone') || '').trim(),
          address: String(fd.get('address') || '').trim(),
          greenChannel: String(fd.get('greenChannel') || '').trim(),
          capabilities: existing && Array.isArray(existing.capabilities) ? existing.capabilities : [groupInfoOf(grp).shortLabel + ' 救治能力已核'],
          capabilityVerified: true,
          note: String(fd.get('note') || '').trim()
        }
        if (existing) {
          list = list.map(function (x) { return x.id === existing.id ? rec : x })
        } else {
          list.push(rec)
        }
        persistEmergencyHospitals(prof, list)
        return true
      })
  }

  function openFormDialog(title, fieldsHtml, onSubmit) {
    var dlg = $('#dialog'), body = $('#dialog-body'), titleEl = $('#dialog-title'), form = $('#dialog-form')
    if (!dlg || !body || !titleEl || !form) return
    titleEl.textContent = title
    body.innerHTML = fieldsHtml
    form.onsubmit = function (ev) {
      ev.preventDefault()
      var res = onSubmit(new FormData(form))
      if (res === false) return
      dlg.close()
    }
    dlg.showModal()
  }

  function apiPost(path, payload) {
    var base = window.SEPSIS_API_BASE || ''
    return fetch(base + path, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (r) { return r.json() })
  }

  function refreshFromServer(fallbackFn) {
    if (!window.SEPSIS_LIVE_API) { fallbackFn(); render(); return }
    var base = window.SEPSIS_API_BASE || ''
    fetch(base + '/api/bootstrap').then(function (r) { return r.json() }).then(function (b) {
      if (b && Array.isArray(b.profiles)) {
        window.DEMO_DATA.profiles = b.profiles
        render()
      }
    }).catch(function () { fallbackFn(); render() })
  }

  function handleAction(action, el) {
    var prof = currentProfile()
    var today = data().TODAY || '2026-11-30'
    if (action === 'go-page') {
      state.page = el.getAttribute('data-to') || 'dashboard'
      render()
    } else if (action === 'go-sub') {
      var toPage = el.getAttribute('data-to'), subKey = el.getAttribute('data-sub')
      if (toPage) state.page = toPage
      if (subKey && toPage) state.sub[toPage] = subKey
      state.erModalOpen = false
      render()
    } else if (action === 'open-er-card') {
      state.erModalOpen = true
      render()
    } else if (action === 'close-er-card') {
      state.erModalOpen = false
      render()
    } else if (action === 'select-modality') {
      state.selectedModality = el.getAttribute('data-modality') || 'CRBSI'
      render()
    } else if (action === 'jump-hosp-group') {
      state.hospGroupFilter = el.getAttribute('data-group') || 'all'
      state.page = 'records'
      state.sub.records = 'hospitals'
      render()
    } else if (action === 'filter-hosp-group') {
      state.hospGroupFilter = el.getAttribute('data-group') || 'all'
      render()
    } else if (action === 'add-er-hosp') {
      openErHospitalDialog(prof, null)
    } else if (action === 'edit-er-hosp') {
      var eid = el.getAttribute('data-id')
      var foundH = getEmergencyHospitals(prof).filter(function (x) { return x.id === eid })[0] || null
      if (foundH) openErHospitalDialog(prof, foundH)
    } else if (action === 'del-er-hosp') {
      var did = el.getAttribute('data-id')
      persistEmergencyHospitals(prof, getEmergencyHospitals(prof).filter(function (x) { return x.id !== did }))
    } else if (action === 'set-top-er-hosp') {
      var tid = el.getAttribute('data-id')
      var curList = getEmergencyHospitals(prof).slice()
      var idxT = -1
      for (var ti = 0; ti < curList.length; ti++) if (curList[ti].id === tid) idxT = ti
      if (idxT > 0) {
        var picked = curList.splice(idxT, 1)[0]
        curList.unshift(picked)
        persistEmergencyHospitals(prof, curList)
      }
    } else if (action === 'move-er-hosp') {
      var mid = el.getAttribute('data-id'), dir = el.getAttribute('data-dir')
      var mList = getEmergencyHospitals(prof).slice()
      var mIdx = -1
      for (var mi = 0; mi < mList.length; mi++) if (mList[mi].id === mid) mIdx = mi
      if (mIdx >= 0) {
        var targetIdx = dir === 'up' ? mIdx - 1 : mIdx + 1
        if (targetIdx >= 0 && targetIdx < mList.length) {
          var tmp = mList[mIdx]
          mList[mIdx] = mList[targetIdx]
          mList[targetIdx] = tmp
          persistEmergencyHospitals(prof, mList)
        }
      }
    } else if (action === 'set-score-mode') {
      state.scoreMode = el.getAttribute('data-mode') || 'manual'
      render()
    } else if (action === 'fill-voice-sample') {
      state.scoreVoiceText = '今天体温 38.9 度，呼吸 24 次，收缩压 92，MAP 62，心率 114，血氧 93，乳酸 3.6，PCT 12.4，血小板 98，肌酐 148，意识模糊'
      if ($('#unified-voice-input')) $('#unified-voice-input').value = state.scoreVoiceText
      showToast('已填入急诊口述示例')
    } else if (action === 'save-voice-score') {
      var vtxt = ($('#unified-voice-input') && $('#unified-voice-input').value) || state.scoreVoiceText || ''
      if (!vtxt.trim()) { showToast('请先输入或粘贴语音识别文本'); return }
      var parsed = parseVoiceToScoreInputs(vtxt, state.scoreDraft || defaultScoreInputs(prof))
      persistUnifiedScore(prof, parsed, '已解析并完成 3 项同源评分')
    } else if (action === 'reset-unified-score') {
      state.scoreDraft = null
      render()
      showToast('已恢复档案已存值')
    } else if (action === 'save-unified-score') {
      var formEl = $('#unified-score-form')
      if (!formEl) return
      var fd = new FormData(formEl)
      var inp = {
        date: fd.get('date') || today,
        bodyTempC: optNum(fd.get('bodyTempC')),
        sbpMmhg: optNum(fd.get('sbpMmhg')),
        mapMmhg: optNum(fd.get('mapMmhg')),
        respRate: optNum(fd.get('respRate')),
        heartRate: optNum(fd.get('heartRate')),
        spo2Pct: optNum(fd.get('spo2Pct')),
        lactate: optNum(fd.get('lactate')),
        pct: optNum(fd.get('pct')),
        platelets: optNum(fd.get('platelets')),
        creatinineUmol: optNum(fd.get('creatinineUmol')),
        mentalChanged: fd.get('mentalChanged') === '1',
        sourceMode: state.scoreMode
      }
      persistUnifiedScore(prof, inp, '已保存并完成 3 项同源评分')
    } else if (action === 'send-ai-summary') {
      postAgentDraft(buildPublicSummaryDraft(prof))
    } else if (action === 'create-subject') {
      openFormDialog('新建脓毒症随访档案',
        '<label>姓名/称呼<input name="name" required placeholder="例如：张先生"></label>' +
        '<label>年龄（岁）<input name="ageYears" type="number" min="0" max="120"></label>' +
        '<label>档案标签<input name="tag" placeholder="例如：急诊 Hour-1 复苏随访"></label>' +
        '<label>原发病与导管背景<input name="primaryTumorText" placeholder="例如：胆道感染 / 留置 PICC"></label>',
        function (fd) {
          var payload = {
            name: fd.get('name'),
            ageYears: fd.get('ageYears') ? Number(fd.get('ageYears')) : null,
            tag: fd.get('tag') || '新建脓毒症随访档案',
            primaryTumorText: fd.get('primaryTumorText') || ''
          }
          if (window.SEPSIS_LIVE_API) {
            apiPost('/api/subjects', payload).then(function (res) {
              if (res && res.ok) { state.profileId = res.profileKey; refreshFromServer(function () {}) ; showToast('档案已创建') }
            })
          } else {
            var k = 'sep-' + Date.now().toString(36)
            data().profiles.push({
              id: k, name: payload.name, ageYears: payload.ageYears, tag: payload.tag,
              headline: payload.name + ' 的本机脓毒症随访档案', primaryTumorText: payload.primaryTumorText,
              anchorDate: data().TODAY, dashKeys: ['LACTATE', 'PCT', 'MAP', 'CRP'],
              episodes: [], treatments: [], labs: [], meds: [], visitPrep: [], feelings: [], reports: [], docs: [], hospitals: [], savedTrials: []
            })
            state.profileId = k
            render()
            showToast('档案已创建（演示态）')
          }
        })
    } else if (action === 'add-lab') {
      var opts = metricDefs().map(function (d) { return '<option value="' + esc(d.key) + '">' + esc(d.title) + ' (' + esc(d.unit) + ')</option>' }).join('')
      openFormDialog('记录化验与体征指标',
        '<label>指标<select name="metricKey">' + opts + '</select></label>' +
        '<label>数值<input name="value" type="number" step="0.01" required></label>' +
        '<label>日期<input name="date" type="date" value="' + esc(data().TODAY) + '"></label>' +
        '<label>机构/来源<input name="org" value="患者自录"></label>',
        function (fd) {
          var rec = { metricKey: fd.get('metricKey'), value: Number(fd.get('value')), date: fd.get('date'), org: fd.get('org') }
          if (window.SEPSIS_LIVE_API) {
            apiPost('/api/records', { kind: 'lab', profileKey: prof.id, payload: rec }).then(function () { refreshFromServer(function () {}); showToast('指标已保存') })
          } else {
            prof.labs = prof.labs || []; prof.labs.push(rec); render(); showToast('指标已保存')
          }
        })
    } else if (action === 'add-episode') {
      openFormDialog('记录脓毒症/严重感染发作',
        '<label>发作日期<input name="episodeDate" type="date" value="' + esc(data().TODAY) + '"></label>' +
        '<label>T0 至首剂抗菌药耗时（分钟）<input name="doorToAbxMin" type="number" placeholder="例如：40"></label>' +
        '<label>峰值体温 (°C)<input name="peakTempC" type="number" step="0.1" placeholder="例如：38.8"></label>' +
        '<label>最低 MAP (mmHg)<input name="minMapMmhg" type="number" placeholder="例如：62"></label>' +
        '<label>双套血培养原话<input name="bloodCultureVerbatim" placeholder="外周+导管血培养结果"></label>',
        function (fd) {
          var rec = {
            episodeDate: fd.get('episodeDate'),
            doorToAbxMin: fd.get('doorToAbxMin') ? Number(fd.get('doorToAbxMin')) : null,
            peakTempC: fd.get('peakTempC') ? Number(fd.get('peakTempC')) : null,
            minMapMmhg: fd.get('minMapMmhg') ? Number(fd.get('minMapMmhg')) : null,
            bloodCultureVerbatim: fd.get('bloodCultureVerbatim') || '',
            catheterRedlineNote: '已核对：静脉导管/输液港寒战高热禁自行强行冲管'
          }
          if (window.SEPSIS_LIVE_API) {
            apiPost('/api/records', { kind: 'episode', profileKey: prof.id, payload: rec }).then(function () { refreshFromServer(function () {}); showToast('发作记录已保存') })
          } else {
            prof.episodes = prof.episodes || []; prof.episodes.push(rec); render(); showToast('发作记录已保存')
          }
        })
    } else if (action === 'add-treatment') {
      openFormDialog('记录复苏或抗感染治疗事件',
        '<label>类型<select name="courseKind"><option value="fluid_resuscitation">液体复苏</option><option value="vasopressor">血管活性药</option><option value="abx_empiric">经验性广谱抗菌</option><option value="abx_deescalation">降阶梯抗感染</option><option value="source_control">感染源控制</option></select></label>' +
        '<label>简短标签（用于泳道）<input name="title" required placeholder="例如：美罗培南 IV"></label>' +
        '<label>完整方案原话<input name="regimenText" placeholder="剂量与频次"></label>' +
        '<label>开始日期<input name="startDate" type="date" value="' + esc(data().TODAY) + '"></label>',
        function (fd) {
          var rec = { courseKind: fd.get('courseKind'), title: fd.get('title'), regimenText: fd.get('regimenText'), startDate: fd.get('startDate'), statusText: '进行中' }
          if (window.SEPSIS_LIVE_API) {
            apiPost('/api/records', { kind: 'treatment', profileKey: prof.id, payload: rec }).then(function () { refreshFromServer(function () {}); showToast('治疗事件已保存') })
          } else {
            prof.treatments = prof.treatments || []; prof.treatments.push(rec); render(); showToast('治疗事件已保存')
          }
        })
    } else if (action === 'add-med') {
      openFormDialog('记录在用药物',
        '<label>药物名称<input name="name" required></label><label>医嘱用法<input name="schedule"></label>',
        function (fd) {
          var rec = { name: fd.get('name'), schedule: fd.get('schedule'), since: data().TODAY }
          if (window.SEPSIS_LIVE_API) {
            apiPost('/api/records', { kind: 'med', profileKey: prof.id, payload: rec }).then(function () { refreshFromServer(function () {}); showToast('用药已保存') })
          } else { prof.meds = prof.meds || []; prof.meds.push(rec); render() }
        })
    } else if (action === 'add-hospital') {
      openFormDialog('登记就诊医院',
        '<label>医院名称<input name="name" required></label><label>科室<input name="dept"></label><label>联系方式<input name="contact"></label>',
        function (fd) {
          var rec = { name: fd.get('name'), dept: fd.get('dept'), contact: fd.get('contact') }
          if (window.SEPSIS_LIVE_API) {
            apiPost('/api/hospitals', { profileKey: prof.id, name: rec.name, dept: rec.dept, contact: rec.contact }).then(function () { refreshFromServer(function () {}); showToast('医院已保存') })
          } else { prof.hospitals = prof.hospitals || []; prof.hospitals.push(rec); render() }
        })
    } else if (action === 'add-doc') {
      openFormDialog('登记报告原件',
        '<label>资料名称<input name="name" required></label><label>类型<input name="docType" value="急诊/检验原件"></label>',
        function (fd) {
          var rec = { name: fd.get('name'), docType: fd.get('docType'), docDate: data().TODAY, state: '已登记' }
          if (window.SEPSIS_LIVE_API) {
            apiPost('/api/records', { kind: 'doc', profileKey: prof.id, payload: rec }).then(function () { refreshFromServer(function () {}); showToast('原件已登记') })
          } else { prof.docs = prof.docs || []; prof.docs.push(rec); render() }
        })
    } else if (action === 'add-visit-prep') {
      openFormDialog('新增急诊/复诊待问问题',
        '<label>问题内容<textarea name="content" rows="3" required></textarea></label><label>来源标签<input name="sourceRef" value="复诊沟通"></label>',
        function (fd) {
          var rec = { kind: 'question', content: fd.get('content'), sourceRef: fd.get('sourceRef'), addedOn: data().TODAY, selectedForExport: true }
          if (window.SEPSIS_LIVE_API) {
            apiPost('/api/records', { kind: 'visit_prep', profileKey: prof.id, payload: rec }).then(function () { refreshFromServer(function () {}); showToast('问题已保存') })
          } else { prof.visitPrep = prof.visitPrep || []; prof.visitPrep.push(rec); render() }
        })
    } else if (action === 'add-feeling') {
      openFormDialog('记一条私密感受（三出口隔离）',
        '<label>主题<input name="topic" placeholder="例如：夜间寒战担忧"></label><label>内容<textarea name="body" rows="3" required></textarea></label>',
        function (fd) {
          var rec = { kind: 'feel', topic: fd.get('topic'), body: fd.get('body'), notedOn: data().TODAY, author: '患者自述', private: true }
          if (window.SEPSIS_LIVE_API) {
            apiPost('/api/records', { kind: 'feeling', profileKey: prof.id, payload: rec }).then(function () { refreshFromServer(function () {}); showToast('私密感受已保存') })
          } else { prof.feelings = prof.feelings || []; prof.feelings.push(rec); render() }
        })
    } else if (action === 'run-local-extract') {
      var ta = $('#local-extract-text')
      var txt = ta ? ta.value : ''
      if (!txt.trim()) { showToast('请先粘贴化验单文本'); return }
      if (window.SEPSIS_LIVE_API) {
        apiPost('/api/mineru/import', { profileKey: prof.id, files: [{ name: 'paste.txt', size: txt.length }] })
          .then(function (imp) {
            return apiPost('/api/mineru/extract-local', { batchRowId: imp.batchRowId, name: 'paste.txt', text: txt })
          }).then(function (ext) {
            state.lastImportCandidates = ext.candidates || []
            render()
            showToast(ext.note || '抽取完成')
          })
      } else {
        showToast('原型演示态未连接本机 SQLite，请启动服务端后执行抽取入库')
      }
    } else if (action === 'verify-candidate') {
      var cid = Number(el.getAttribute('data-cid'))
      if (window.SEPSIS_LIVE_API && cid) {
        apiPost('/api/mineru/verify', { profileKey: prof.id, acceptIds: [cid] }).then(function (res) {
          state.lastImportCandidates = state.lastImportCandidates.filter(function (c) { return c.candidateId !== cid })
          refreshFromServer(function () {})
          showToast(res.note || '已核对入库')
        })
      }
    }
  }

  function render() {
    var ps = data().profiles || []
    var prof = currentProfile()
    var sel = $('#profile-select')
    if (sel) {
      sel.innerHTML = ps.map(function (p) {
        return '<option value="' + esc(p.id) + '"' + (p.id === prof.id ? ' selected' : '') + '>' + esc(p.name) + (p.ageYears ? '（' + p.ageYears + '岁）' : '') + '</option>'
      }).join('')
    }
    var meta = $('#profile-meta')
    if (meta) meta.textContent = prof.tag || ''

    var verEl = $('#app-version'), buildEl = $('#app-build'), chipEl = $('#ver-chip')
    if (verEl) verEl.textContent = APP_INFO.version
    if (buildEl) buildEl.textContent = APP_INFO.build
    if (chipEl) chipEl.textContent = APP_INFO.version

    var nav = $('#nav')
    if (nav) {
      nav.innerHTML = NAV_ITEMS.map(function (it) {
        return '<button type="button" class="nav-item' + (state.page === it.key ? ' active' : '') + '" data-nav="' + it.key + '">' +
          '<strong>' + esc(it.label) + '</strong><span>' + esc(it.sub) + '</span></button>'
      }).join('')
    }

    var curNav = NAV_ITEMS.filter(function (n) { return n.key === state.page })[0] || NAV_ITEMS[0]
    var pt = $('#page-title'), psEl = $('#page-sub')
    if (pt) pt.textContent = curNav.label
    if (psEl) psEl.textContent = curNav.sub

    var curSub = state.sub[curNav.key] || curNav.subs[0].key
    var subtabs = $('#subtabs')
    if (subtabs) {
      subtabs.innerHTML = curNav.subs.map(function (s) {
        return '<button type="button" role="tab" class="subtab' + (curSub === s.key ? ' active' : '') + '" aria-selected="' + (curSub === s.key ? 'true' : 'false') + '" data-sub="' + s.key + '">' + esc(s.label) + '</button>'
      }).join('')
    }

    var main = $('#main')
    if (main) {
      var html = ''
      if (state.page === 'dashboard') html = renderDashboard(prof, curSub)
      else if (state.page === 'metrics') html = renderMetrics(prof, curSub)
      else if (state.page === 'timeline') html = renderTimeline(prof, curSub)
      else if (state.page === 'treatment') html = renderTreatment(prof, curSub)
      else if (state.page === 'care') html = renderCare(prof, curSub)
      else if (state.page === 'trials') html = renderTrials(prof, curSub)
      else if (state.page === 'records') html = renderRecords(prof, curSub)
      else if (state.page === 'visits') html = renderVisits(prof, curSub)
      main.innerHTML = html + renderErHandoffModal(prof)
    }
  }

  function persistUnifiedScore(prof, inp, okMsg) {
    prof.scoreInputs = inp
    state.scoreDraft = null
    var labsToSave = [
      { metricKey: 'LACTATE', value: inp.lactate, unit: 'mmol/L' },
      { metricKey: 'PCT', value: inp.pct, unit: 'ng/mL' },
      { metricKey: 'MAP', value: inp.mapMmhg, unit: 'mmHg' },
      { metricKey: 'TEMP_C', value: inp.bodyTempC, unit: '°C' },
      { metricKey: 'PLT', value: inp.platelets, unit: '×10⁹/L' },
      { metricKey: 'CR', value: inp.creatinineUmol, unit: 'μmol/L' },
      { metricKey: 'SPO2', value: inp.spo2Pct, unit: '%' }
    ]
    labsToSave.forEach(function (item) {
      if (item.value == null || !isFinite(item.value)) return
      prof.labs = (prof.labs || []).concat([{ metricKey: item.metricKey, date: inp.date, value: item.value, unit: item.unit, carePhase: '急诊/快速评分录入', method: inp.sourceMode === 'voice' ? '语音/一句话录入' : '手工快速录入', org: '患者自录' }])
    })
    render()
    if (window.SEPSIS_LIVE_API) {
      apiPost('/api/records', { kind: 'unified_score', profileKey: prof.id, payload: { inputs: inp, labsToSave: labsToSave } })
        .then(function () { showToast((okMsg || '已保存并完成 3 项同源评分') + '（写入 SQLite）') })
        .catch(function () { showToast((okMsg || '已保存并更新评分') + '（当前演示态）') })
    } else {
      showToast(okMsg || '已保存并完成 3 项同源评分')
    }
  }

  function bindEvents() {
    function syncUnifiedScoreDraft(ev) {
      var t = ev.target
      var form = t && t.closest && t.closest('#unified-score-form')
      if (!form) return
      var prof = currentProfile()
      if (!state.scoreDraft) state.scoreDraft = Object.assign({}, defaultScoreInputs(prof))
      var name = t.getAttribute('name')
      if (!name) return
      if (name === 'date') {
        state.scoreDraft.date = t.value || (data().TODAY || '2026-11-30')
      } else if (name === 'mentalChanged') {
        state.scoreDraft.mentalChanged = t.value === '1'
      } else {
        state.scoreDraft[name] = optNum(t.value)
      }
      state.scoreDraft.sourceMode = state.scoreMode || 'manual'
      var area = $('#score-live-area')
      if (area) area.innerHTML = renderScoreLiveArea(state.scoreDraft)
      var badge = $('#score-live-badge')
      if (badge) badge.textContent = '⚡ 实时试算中（未保存）'
    }

    document.addEventListener('input', function (ev) {
      if (ev.target && ev.target.id === 'unified-voice-input') {
        state.scoreVoiceText = ev.target.value
        return
      }
      syncUnifiedScoreDraft(ev)
    })
    document.addEventListener('click', function (ev) {
      var navBtn = ev.target.closest('[data-nav]')
      if (navBtn) { state.page = navBtn.getAttribute('data-nav'); render(); return }

      var subBtn = ev.target.closest('[data-sub]')
      if (subBtn) { state.sub[state.page] = subBtn.getAttribute('data-sub'); render(); return }

      var flipCard = ev.target.closest('[data-flip]')
      if (flipCard) {
        var k = flipCard.getAttribute('data-flip')
        state.flipped[k] = !state.flipped[k]
        flipCard.classList.toggle('flipped', state.flipped[k])
        return
      }

      var dot = ev.target.closest('[data-pin-metric]')
      if (dot) {
        var mk = dot.getAttribute('data-pin-metric'), idx = Number(dot.getAttribute('data-pin-idx'))
        var def = defOf(mk), rows = labsFor(currentProfile(), mk, state.range)
        if (def && rows[idx]) {
          state.pinnedPoint = { title: shortTitleOf(def), date: rows[idx].date, value: fmtNum(rows[idx].value, def.decimals), unit: def.unit, org: rows[idx].org }
          render()
        }
        return
      }

      var actBtn = ev.target.closest('[data-action]')
      if (actBtn) { handleAction(actBtn.getAttribute('data-action'), actBtn); return }
    })

    document.addEventListener('change', function (ev) {
      var t = ev.target
      if (t.id === 'profile-select') {
        state.profileId = t.value
        var prof = currentProfile()
        state.sel = (prof.dashKeys && prof.dashKeys.length) ? prof.dashKeys.slice() : ['LACTATE', 'PCT', 'MAP', 'CHILL_GRADE']
        state.pinnedPoint = null
        state.scoreDraft = null
        render()
      } else if (t.closest && t.closest('#unified-score-form')) {
        syncUnifiedScoreDraft(ev)
      } else if (t.id === 'chart-range') {
        state.range = t.value; render()
      } else if (t.id === 'toggle-episodes') {
        state.showEpisodes = t.checked; render()
      } else if (t.hasAttribute('data-pick-metric')) {
        var k = t.getAttribute('data-pick-metric')
        var idx = state.sel.indexOf(k)
        if (t.checked && idx < 0) state.sel.push(k)
        if (!t.checked && idx >= 0) state.sel.splice(idx, 1)
        render()
      } else if (t.id === 'trial-type') { state.trialPrefs.type = t.value; render()
      } else if (t.id === 'trial-region') { state.trialPrefs.region = t.value; render()
      } else if (t.id === 'trial-phase') { state.trialPrefs.phase = t.value; render()
      } else if (t.id === 'er-hosp-group-sel') {
        var gp = $('#er-gate-prompt-text')
        if (gp) gp.textContent = groupInfoOf(t.value).gatePrompt
      }
    })

    document.addEventListener('dragstart', function (ev) {
      var card = ev.target.closest && ev.target.closest('.er-hosp-card[data-er-hosp-id]')
      if (!card) return
      state.dragErHospId = card.getAttribute('data-er-hosp-id')
      if (ev.dataTransfer) ev.dataTransfer.effectAllowed = 'move'
    })
    document.addEventListener('dragover', function (ev) {
      var card = ev.target.closest && ev.target.closest('.er-hosp-card[data-er-hosp-id]')
      if (card && state.dragErHospId) ev.preventDefault()
    })
    document.addEventListener('drop', function (ev) {
      var card = ev.target.closest && ev.target.closest('.er-hosp-card[data-er-hosp-id]')
      if (!card || !state.dragErHospId) return
      ev.preventDefault()
      var targetId = card.getAttribute('data-er-hosp-id')
      var fromId = state.dragErHospId
      state.dragErHospId = null
      if (!targetId || targetId === fromId) return
      var prof = currentProfile()
      var list = getEmergencyHospitals(prof).slice()
      var fromIdx = -1, toIdx = -1
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === fromId) fromIdx = i
        if (list[i].id === targetId) toIdx = i
      }
      if (fromIdx >= 0 && toIdx >= 0) {
        var moved = list.splice(fromIdx, 1)[0]
        list.splice(toIdx, 0, moved)
        persistEmergencyHospitals(prof, list)
      }
    })
    document.addEventListener('dragend', function () { state.dragErHospId = null })

    document.addEventListener('input', function (ev) {
      if (ev.target.id === 'trial-kw') { state.trialPrefs.keyword = ev.target.value; render() }
    })

    if ($('#btn-theme')) $('#btn-theme').onclick = function () {
      state.themeIdx = (state.themeIdx + 1) % THEMES.length
      document.documentElement.setAttribute('data-theme', THEMES[state.themeIdx])
    }
    if ($('#btn-font')) $('#btn-font').onclick = function () {
      state.largeFont = !state.largeFont
      document.body.classList.toggle('large', state.largeFont)
    }
    if ($('#btn-menu')) $('#btn-menu').onclick = function () {
      var sb = $('#sidebar'); if (sb) sb.classList.toggle('open')
    }
    if ($('#agent-toggle')) $('#agent-toggle').onclick = function () {
      var p = $('#agent-pane'); if (p) p.classList.toggle('collapsed')
    }
    if ($('#btn-agent-close')) $('#btn-agent-close').onclick = function () {
      var p = $('#agent-pane'); if (p) p.classList.add('collapsed')
    }
    if ($('#btn-agent-send')) $('#btn-agent-send').onclick = function () {
      var inp = $('#agent-input'), body = $('#agent-body')
      if (!inp || !body || !inp.value.trim()) return
      var txt = inp.value.trim()
      body.innerHTML += '<div class="agent-msg user">' + esc(txt) + '</div>' +
        '<div class="agent-msg bot">（演示模式）已收到脱敏复诊草稿；在 DSH Desktop 宿主态中，右侧将直接承接原生 AI 对话引擎。</div>'
      inp.value = ''
      body.scrollTop = body.scrollHeight
    }
    if ($('#dialog-close')) $('#dialog-close').onclick = function () { $('#dialog').close() }
    if ($('#dialog-cancel')) $('#dialog-cancel').onclick = function () { $('#dialog').close() }
  }

  window.SEPSIS_APP = {
    info: APP_INFO,
    state: state,
    render: render
  }

  document.addEventListener('DOMContentLoaded', function () {
    bindEvents()
    render()
  })
})()


/* ── 开发版/宿主态数据源（scripts/migrate-public.mjs 注入点；原型无此块）── */
;(function () {
  var apiBase = "__API_BASE__"
  if (location.protocol === 'file:') return
  if (window.parent !== window) {
    var dieIds = ['agent-pane', 'agent-splitter', 'agent-toggle']
    for (var i = 0; i < dieIds.length; i++) {
      var dead = document.getElementById(dieIds[i])
      if (dead && dead.parentNode) dead.parentNode.removeChild(dead)
    }
  }
  window.SEPSIS_API_BASE = apiBase
  fetch(apiBase + '/api/bootstrap').then(function (r) {
    if (!r.ok) throw new Error('HTTP ' + r.status)
    return r.json()
  }).then(function (b) {
    if (!b || !Array.isArray(b.profiles) || !b.profiles.length || b.TODAY == null) throw new Error('bootstrap 形状不符')
    window.SEPSIS_LIVE_API = true
    window.DEMO_DATA.TODAY = b.TODAY
    window.DEMO_DATA.profiles = b.profiles
    if (Array.isArray(b.METRIC_DEFS) && b.METRIC_DEFS.length) window.DEMO_DATA.METRIC_DEFS = b.METRIC_DEFS
    if (Array.isArray(b.METRIC_GROUPS) && b.METRIC_GROUPS.length) window.DEMO_DATA.METRIC_GROUPS = b.METRIC_GROUPS
    var app = window.SEPSIS_APP
    if (app && app.render) {
      app.state.profileId = b.profiles[0].id
      app.render()
    }
  }).catch(function (e) {
    console.warn('[sepsispal] bootstrap 不可用，继续使用演示数据：', String((e && e.message) || e))
  })
  fetch(apiBase + '/api/trials').then(function (r) {
    return r.ok ? r.json() : null
  }).then(function (t) {
    if (t && Array.isArray(t.records) && t.records.length && window.SEPSIS_APP) {
      window.SEPSIS_APP.state.trialRecords = t.records
      if (t.total) window.SEPSIS_APP.state.trialSnapshotTotal = t.total
      if (window.SEPSIS_APP.state.page === 'trials') window.SEPSIS_APP.render()
    }
  }).catch(function () {})
})()
