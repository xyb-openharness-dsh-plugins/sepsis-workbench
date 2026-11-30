/* 脓毒症与严重感染（Sepsis · CX-003 · 小清源宝 SepsisPal）合成演示数据
 * 全部为虚构合成示例（0 患者访谈 · 0 临床审核）：
 *   - sep-a：林建国（64 岁），胆道感染诱发脓毒症（急诊 Hour-1 Bundle 复苏期）
 *   - sep-b：陈思思（49 岁），乳腺癌术后留置 PICC 并发导管相关血流感染（CRBSI 抗感染降阶梯恢复期）
 */
window.DEMO_DATA = {
  TODAY: '2026-11-27',
  METRIC_GROUPS: [
    { key: 'perfusion_infection_core', title: '1. 灌注与感染核心指标（乳酸 / PCT / MAP / CRP）' },
    { key: 'vitals_organ_reserve', title: '2. 生命体征与器官耐受（体温 / PLT / Cr / SpO₂）' },
    { key: 'discrete_episodes', title: '3. 寒战与尿量离散观测节点' }
  ],
  METRIC_DEFS: [
    {
      key: 'LACTATE',
      title: '动脉血乳酸',
      category: 'perfusion_infection_core',
      unit: 'mmol/L',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#c0392b',
      ctcaeTerm: '组织低灌注 / 乳酸升高',
      note: 'SSC Hour-1 Bundle 必测项；>2.0 mmol/L 提示需复测追踪清除率'
    },
    {
      key: 'PCT',
      title: '降钙素原 (PCT)',
      category: 'perfusion_infection_core',
      unit: 'ng/mL',
      decimals: 2,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#d97706',
      ctcaeTerm: '全身细菌感染炎症反应',
      note: '动态下降趋势常用于辅助评估抗感染降阶梯时机'
    },
    {
      key: 'MAP',
      title: '平均动脉压 (MAP)',
      category: 'perfusion_infection_core',
      unit: 'mmHg',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#1e5a8a',
      ctcaeTerm: 'Hypotension',
      note: '液体复苏与血管活性药物常见维持目标 ≥65 mmHg'
    },
    {
      key: 'CRP',
      title: 'C-反应蛋白 (CRP)',
      category: 'perfusion_infection_core',
      unit: 'mg/L',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#7c3aed',
      ctcaeTerm: '急性期炎症指标',
      note: '反映炎症负荷变化，需结合体温与血培养联合查看'
    },
    {
      key: 'TEMP_C',
      title: '体温（非肛温）',
      category: 'vitals_organ_reserve',
      unit: '°C',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#dc2626',
      ctcaeTerm: 'Fever',
      note: '高热或低体温（<36.0°C）均属于全身感染客观体征'
    },
    {
      key: 'PLT',
      title: '血小板计数 (PLT)',
      category: 'vitals_organ_reserve',
      unit: '×10⁹/L',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#0f766e',
      ctcaeTerm: 'Platelet count decreased',
      note: 'SOFA 凝血系统客观要素之一'
    },
    {
      key: 'CR',
      title: '血肌酐 (Cr)',
      category: 'vitals_organ_reserve',
      unit: 'μmol/L',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#2563eb',
      ctcaeTerm: 'Creatinine increased',
      note: 'SOFA 肾脏系统客观要素，需关注尿量与抗菌药肾功调量'
    },
    {
      key: 'SPO2',
      title: '脉搏血氧饱和度 (SpO₂)',
      category: 'vitals_organ_reserve',
      unit: '%',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#059669',
      ctcaeTerm: 'Hypoxia',
      note: '无创氧合监测，记录吸氧条件与呼吸频率'
    },
    {
      key: 'CHILL_GRADE',
      title: '寒战等级',
      category: 'discrete_episodes',
      unit: '级',
      decimals: 0,
      chartMode: 'dots',
      changeMode: 'abs',
      color: '#b45309',
      ctcaeTerm: 'Chills (CTCAE v5.0)',
      note: '离散事件散点（0=无，1=轻度畏寒，2=明显寒战，3=剧烈寒战）；导管患者寒战禁自行强行冲管'
    },
    {
      key: 'OLIGURIA_GRADE',
      title: '少尿等级',
      category: 'discrete_episodes',
      unit: '级',
      decimals: 0,
      chartMode: 'dots',
      changeMode: 'abs',
      color: '#4338ca',
      ctcaeTerm: 'Urinary output decreased',
      note: '离散事件散点（0=尿量正常，1=轻度减少，2=明显少尿 <0.5mL/kg/h）'
    }
  ],
  TRIAL_STUDIES: [
    {
      nctId: 'NCT05841290',
      title: 'Procalcitonin-Guided Antibiotic De-escalation in Adult Sepsis and Septic Shock',
      conditions: ['Sepsis', 'Septic Shock'],
      rawStudyType: 'INTERVENTIONAL',
      overallStatus: 'RECRUITING',
      phase: 'Phase 3',
      hasChinaSite: true,
      healthyVolunteers: false,
      snapshotDate: '2026-11-27',
      url: 'https://clinicaltrials.gov/study/NCT05841290'
    },
    {
      nctId: 'NCT06123456',
      title: 'Phase 1 Safety and Pharmacokinetics of Novel Antimicrobial Peptide in Healthy Volunteers',
      conditions: ['Healthy Volunteers', 'Sepsis Prevention'],
      rawStudyType: 'INTERVENTIONAL',
      overallStatus: 'RECRUITING',
      phase: 'Phase 1',
      hasChinaSite: false,
      healthyVolunteers: true,
      snapshotDate: '2026-11-27',
      url: 'https://clinicaltrials.gov/study/NCT06123456'
    }
  ],
  profiles: [
    {
      id: 'sep-a',
      name: '林建国',
      ageYears: 64,
      tag: '急诊 Hour-1 Bundle 复苏期 · 胆道感染诱发脓毒症',
      headline: '2026-11-24 突发寒战高热 39.4°C 伴低血压（MAP 58 mmHg）入急诊，T0 后 38 分钟完成首剂美罗培南静脉给药与 30 mL/kg 乳酸林格液复苏，血乳酸由 4.2 降至 1.7 mmol/L。',
      primaryTumorText: '胆总管结石术后留置 PTCD 引流管（合成示例），既往 2 型糖尿病史。',
      anchorDate: '2026-11-24',
      anchorLabel: '本次脓毒症急诊 T0 识别日',
      actionPlan: '急诊/ICU 医嘱原话摘录：继续美罗培南 1g q8h IV，维持去甲肾上腺素泵入目标 MAP ≥65 mmHg，每 4h 复测动脉血乳酸，待胆道引流通畅且血培养回报后评估降阶梯。',
      dashKeys: ['LACTATE', 'PCT', 'MAP', 'CRP'],
      isDemo: true,
      trialPrefs: { type: 'interventional', region: 'china', phase: 'resuscitation' },
      episodes: [
        {
          episodeDate: '2026-11-24',
          t0RecognizedAt: '2026-11-24 09:10',
          firstAbxAt: '2026-11-24 09:48',
          doorToAbxMin: 38,
          lactateDrawnAt: '2026-11-24 09:18',
          fluidBolusAt: '2026-11-24 09:25',
          vasopressorStartedAt: '2026-11-24 10:05',
          peakTempC: 39.4,
          minMapMmhg: 58,
          qsofaElementsVerbatim: '呼吸频率 25 次/分（≥22）、精神烦躁嗜睡（意识改变）、收缩压 86 mmHg（≤100 mmHg）',
          sofaElementsVerbatim: 'MAP 58 mmHg（使用去甲肾上腺素）、血小板 92×10⁹/L、血肌酐 156 μmol/L、总胆红素 48 μmol/L',
          bloodCultureVerbatim: '双套血培养（左肘静脉+右前臂静脉，抗菌药前 09:22 采集）：革兰阴性杆菌生长，初报大肠埃希菌（药敏待终报）',
          catheterRedlineNote: '已核对：PTCD 胆道引流管及外周留置针出现寒战高热时未自行强行冲管，由急诊护士规范采样评估。',
          org: '示范三甲医院急诊抢救室 / EICU',
          note: 'Hour-1 Bundle 4 项均在 60 分钟内启动'
        }
      ],
      treatments: [
        {
          courseKind: 'fluid_resuscitation',
          title: '30mL/kg 晶体液复苏',
          regimenText: '乳酸林格液 2000 mL 静脉快速输注（分次评估容量反应性）',
          startDate: '2026-11-24',
          endDate: '2026-11-24',
          doseCount: 1,
          cycleLabel: 'Hour-1 黄金窗',
          safetyNote: '肺底未闻及明显湿啰音，尿量逐步恢复',
          statusText: '已完成',
          org: '急诊抢救室'
        },
        {
          courseKind: 'vasopressor',
          title: '去甲肾上腺素维持 MAP',
          regimenText: '去甲肾上腺素 0.08–0.18 μg/kg/min 微量泵静脉维持目标 MAP ≥65 mmHg',
          startDate: '2026-11-24',
          endDate: '2026-11-26',
          doseCount: 3,
          cycleLabel: 'D1–D3',
          safetyNote: 'D3 上午已顺利减停，未再依赖升压药',
          statusText: '已完成',
          org: 'EICU'
        },
        {
          courseKind: 'abx_empiric',
          title: '美罗培南广谱抗感染',
          regimenText: '美罗培南 1g q8h 静脉滴注（T0 后 38 分钟首剂给药）',
          startDate: '2026-11-24',
          endDate: null,
          doseCount: 12,
          cycleLabel: 'D1–进行中',
          safetyNote: '按肌酐清除率核对剂量，待药敏终报后评估降阶梯',
          statusText: '进行中',
          org: 'EICU'
        }
      ],
      labs: [
        { metricKey: 'LACTATE', date: '2026-11-24', carePhase: '急诊Hour-1复苏窗', value: 4.2, unit: 'mmol/L', refLow: 0.5, refHigh: 2.0, method: '动脉血气', org: '急诊检验科' },
        { metricKey: 'LACTATE', date: '2026-11-25', carePhase: 'ICU或住院抗感染', value: 2.6, unit: 'mmol/L', refLow: 0.5, refHigh: 2.0, method: '动脉血气', org: 'ICU血气仪' },
        { metricKey: 'LACTATE', date: '2026-11-26', carePhase: 'ICU或住院抗感染', value: 1.9, unit: 'mmol/L', refLow: 0.5, refHigh: 2.0, method: '动脉血气', org: 'ICU血气仪' },
        { metricKey: 'LACTATE', date: '2026-11-27', carePhase: 'ICU或住院抗感染', value: 1.7, unit: 'mmol/L', refLow: 0.5, refHigh: 2.0, method: '动脉血气', org: '住院检验科' },

        { metricKey: 'PCT', date: '2026-11-24', carePhase: '急诊Hour-1复苏窗', value: 18.60, unit: 'ng/mL', refLow: 0, refHigh: 0.5, method: '化学发光法', org: '急诊检验科' },
        { metricKey: 'PCT', date: '2026-11-25', carePhase: 'ICU或住院抗感染', value: 14.20, unit: 'ng/mL', refLow: 0, refHigh: 0.5, method: '化学发光法', org: '住院检验科' },
        { metricKey: 'PCT', date: '2026-11-26', carePhase: 'ICU或住院抗感染', value: 7.45, unit: 'ng/mL', refLow: 0, refHigh: 0.5, method: '化学发光法', org: '住院检验科' },
        { metricKey: 'PCT', date: '2026-11-27', carePhase: 'ICU或住院抗感染', value: 3.80, unit: 'ng/mL', refLow: 0, refHigh: 0.5, method: '化学发光法', org: '住院检验科' },

        { metricKey: 'MAP', date: '2026-11-24', carePhase: '急诊Hour-1复苏窗', value: 58, unit: 'mmHg', refLow: 65, refHigh: 105, method: '有创动脉压', org: '急诊抢救室' },
        { metricKey: 'MAP', date: '2026-11-25', carePhase: 'ICU或住院抗感染', value: 68, unit: 'mmHg', refLow: 65, refHigh: 105, method: '有创动脉压', org: 'EICU' },
        { metricKey: 'MAP', date: '2026-11-26', carePhase: 'ICU或住院抗感染', value: 74, unit: 'mmHg', refLow: 65, refHigh: 105, method: '无创袖带', org: 'EICU' },
        { metricKey: 'MAP', date: '2026-11-27', carePhase: 'ICU或住院抗感染', value: 78, unit: 'mmHg', refLow: 65, refHigh: 105, method: '无创袖带', org: '肝胆外科病房' },

        { metricKey: 'CRP', date: '2026-11-24', carePhase: '急诊Hour-1复苏窗', value: 168.0, unit: 'mg/L', refLow: 0, refHigh: 10, method: '免疫比浊法', org: '急诊检验科' },
        { metricKey: 'CRP', date: '2026-11-26', carePhase: 'ICU或住院抗感染', value: 112.4, unit: 'mg/L', refLow: 0, refHigh: 10, method: '免疫比浊法', org: '住院检验科' },
        { metricKey: 'CRP', date: '2026-11-27', carePhase: 'ICU或住院抗感染', value: 64.5, unit: 'mg/L', refLow: 0, refHigh: 10, method: '免疫比浊法', org: '住院检验科' },

        { metricKey: 'TEMP_C', date: '2026-11-24', carePhase: '急诊Hour-1复苏窗', value: 39.4, unit: '°C', refLow: 36.0, refHigh: 37.3, method: '耳温', org: '急诊抢救室' },
        { metricKey: 'TEMP_C', date: '2026-11-25', carePhase: 'ICU或住院抗感染', value: 38.3, unit: '°C', refLow: 36.0, refHigh: 37.3, method: '耳温', org: 'EICU' },
        { metricKey: 'TEMP_C', date: '2026-11-26', carePhase: 'ICU或住院抗感染', value: 37.5, unit: '°C', refLow: 36.0, refHigh: 37.3, method: '耳温', org: 'EICU' },
        { metricKey: 'TEMP_C', date: '2026-11-27', carePhase: 'ICU或住院抗感染', value: 37.0, unit: '°C', refLow: 36.0, refHigh: 37.3, method: '耳温', org: '肝胆外科病房' },

        { metricKey: 'PLT', date: '2026-11-24', carePhase: '急诊Hour-1复苏窗', value: 92, unit: '×10⁹/L', refLow: 125, refHigh: 350, method: '血细胞分析仪', org: '急诊检验科' },
        { metricKey: 'PLT', date: '2026-11-26', carePhase: 'ICU或住院抗感染', value: 108, unit: '×10⁹/L', refLow: 125, refHigh: 350, method: '血细胞分析仪', org: '住院检验科' },
        { metricKey: 'PLT', date: '2026-11-27', carePhase: 'ICU或住院抗感染', value: 136, unit: '×10⁹/L', refLow: 125, refHigh: 350, method: '血细胞分析仪', org: '住院检验科' },

        { metricKey: 'CR', date: '2026-11-24', carePhase: '急诊Hour-1复苏窗', value: 156, unit: 'μmol/L', refLow: 57, refHigh: 111, method: '酶法', org: '急诊检验科' },
        { metricKey: 'CR', date: '2026-11-26', carePhase: 'ICU或住院抗感染', value: 124, unit: 'μmol/L', refLow: 57, refHigh: 111, method: '酶法', org: '住院检验科' },
        { metricKey: 'CR', date: '2026-11-27', carePhase: 'ICU或住院抗感染', value: 102, unit: 'μmol/L', refLow: 57, refHigh: 111, method: '酶法', org: '住院检验科' },

        { metricKey: 'SPO2', date: '2026-11-24', carePhase: '急诊Hour-1复苏窗', value: 91, unit: '%', refLow: 95, refHigh: 100, method: '指脉氧', org: '急诊抢救室' },
        { metricKey: 'SPO2', date: '2026-11-26', carePhase: 'ICU或住院抗感染', value: 96, unit: '%', refLow: 95, refHigh: 100, method: '指脉氧', org: 'EICU' },
        { metricKey: 'SPO2', date: '2026-11-27', carePhase: 'ICU或住院抗感染', value: 98, unit: '%', refLow: 95, refHigh: 100, method: '指脉氧', org: '肝胆外科病房' },

        { metricKey: 'CHILL_GRADE', date: '2026-11-24', carePhase: '急诊Hour-1复苏窗', value: 3, unit: '级', refLow: 0, refHigh: 0, method: '症状自评', org: '患者自录', note: '突发剧烈寒战 25 分钟' },
        { metricKey: 'CHILL_GRADE', date: '2026-11-25', carePhase: 'ICU或住院抗感染', value: 1, unit: '级', refLow: 0, refHigh: 0, method: '症状自评', org: '患者自录', note: '偶有轻度畏寒' },
        { metricKey: 'CHILL_GRADE', date: '2026-11-27', carePhase: 'ICU或住院抗感染', value: 0, unit: '级', refLow: 0, refHigh: 0, method: '症状自评', org: '患者自录', note: '无寒战' },

        { metricKey: 'OLIGURIA_GRADE', date: '2026-11-24', carePhase: '急诊Hour-1复苏窗', value: 2, unit: '级', refLow: 0, refHigh: 0, method: '尿量记录', org: '急诊抢救室', note: '复苏前 3 小时尿量明显减少' },
        { metricKey: 'OLIGURIA_GRADE', date: '2026-11-25', carePhase: 'ICU或住院抗感染', value: 1, unit: '级', refLow: 0, refHigh: 0, method: '尿量记录', org: 'EICU', note: '尿量逐步回升至 >0.5mL/kg/h' },
        { metricKey: 'OLIGURIA_GRADE', date: '2026-11-27', carePhase: 'ICU或住院抗感染', value: 0, unit: '级', refLow: 0, refHigh: 0, method: '尿量记录', org: '患者自录', note: '24h 尿量约 1650 mL' }
      ],
      meds: [
        { name: '美罗培南（Meropenem）', schedule: '1g q8h 静脉滴注（待药敏后评估降阶梯）', since: '2026-11-24', note: 'T0 后 38 分钟首剂静脉给药' },
        { name: '去甲肾上腺素（已停）', schedule: '0.08–0.18 μg/kg/min 静脉泵入，维持 MAP ≥65 mmHg', since: '2026-11-24', note: '2026-11-26 已减停' }
      ],
      visitPrep: [
        { kind: 'redline', content: 'PTCD 胆道引流管或静脉留置针如再次出现寒战高热，严禁自行强行冲管，应立即就医留取血培养', sourceRef: '导管安全红线', selectedForExport: true, addedOn: '2026-11-24' },
        { kind: 'question', content: '大肠埃希菌血培养药敏终报出来后，美罗培南何时可以降阶梯为窄谱或口服序贯方案？', sourceRef: '抗感染降阶梯', selectedForExport: true, addedOn: '2026-11-27' },
        { kind: 'checklist', content: '确认 PTCD 引流管通畅度与拔除/更换时间窗，以及血肌酐恢复后抗菌药剂量核对', sourceRef: '感染源控制', selectedForExport: true, addedOn: '2026-11-27' }
      ],
      feelings: [
        { kind: 'rigor_panic', notedOn: '2026-11-24', topic: '急诊寒战高热与低血压恐慌', body: '刚进急诊时全身发抖根本控制不住，监护仪一直报警血压低，家属签病重通知书时非常害怕。', author: '家属自述', private: true }
      ],
      reports: [
        { reportKey: 'RPT-SEP-A-01', title: '急诊动脉血气与乳酸报告', kind: '动脉血气乳酸', reportedOn: '2026-11-24', sourceState: '原件已登记', keyFinding: 'Lac 4.2 mmol/L，pH 7.31，BE -6.4 mmol/L' },
        { reportKey: 'RPT-SEP-A-02', title: '双套血培养初报结果', kind: '血培养与药敏', reportedOn: '2026-11-26', sourceState: '原件已登记', keyFinding: '两套需氧及厌氧瓶均报革兰阴性杆菌生长，初报大肠埃希菌' }
      ],
      docs: [
        { name: '急诊 Hour-1 Bundle 抢救时间轴记录单', docType: '急诊病历原件', docDate: '2026-11-24', state: '已核对' },
        { name: '2026-11-26 血培养初步阳性报告', docType: '微生物检验单', docDate: '2026-11-26', state: '已登记' }
      ],
      hospitals: [
        { name: '示范三甲医院', dept: '急诊医学科 / EICU / 肝胆外科', contact: '急诊抢救绿色通道' }
      ],
      emergencyHospitals: [
        {
          id: 'sep-a-h1',
          rank: 1,
          pathwayGroup: 'er_icu',
          name: '示范三甲医院 · 急诊抢救中心 / EICU',
          dept: '急诊医学科 / EICU',
          doctor: '张主任（急诊重症团队）',
          phone: '010-8000-1120',
          address: '急诊楼1层抢救区（距家约18分钟）',
          greenChannel: '24h 脓毒症 Hour-1 绿色通道（1h 内血培养+乳酸+首剂广谱抗菌药）',
          capabilities: ['24h 动脉血气乳酸即测', '去甲肾上腺素微量泵', 'EICU 床旁监测'],
          capabilityVerified: true,
          note: '既往 T0 38 分钟完成首剂美罗培南的原接诊团队'
        },
        {
          id: 'sep-a-h2',
          rank: 2,
          pathwayGroup: 'drain_source',
          name: '示范肝胆中心 · 介入放射科与肝胆外科',
          dept: '肝胆介入 / 胆道外引流组',
          doctor: '李主任（PTCD / ERCP 团队）',
          phone: '010-8000-2390',
          address: '外科楼4层介入导管室（距家约25分钟）',
          greenChannel: '6–12h 急性胆道梗阻感染源急诊引流/PTCD 复位通道',
          capabilities: ['24h 急诊 PTCD / ERCP', '胆汁培养与引流管复位', '外科急诊会诊'],
          capabilityVerified: true,
          note: 'PTCD 引流管堵塞或胆道源脓毒症优先联动'
        },
        {
          id: 'sep-a-h3',
          rank: 3,
          pathwayGroup: 'vascular_line',
          name: '示范三甲医院 · 血管通路与静疗护理中心',
          dept: '静疗专科 / 感染科',
          doctor: '王护士长（静疗导管团队）',
          phone: '010-8000-3105',
          address: '门诊综合楼3层静疗中心',
          greenChannel: '双套血培养规范采样与感染导管评估/拔管通道',
          capabilities: ['外周+导管双套血培养', 'CRBSI 拔管与尖端培养', '严禁强行冲管复核'],
          capabilityVerified: true,
          note: '寒战高热时禁止居家自行冲管，到院由专科团队评估'
        }
      ],
      savedTrials: [
        {
          nctId: 'NCT05841290',
          recordId: 'CTGOV:NCT05841290',
          tierLabel: '字段都对得上',
          matchedCount: 4,
          checkedCount: 4,
          unknownCount: 1,
          statusNote: '登记状态，未核实',
          evidence: [{ state: '✓', label: '脓毒症早期复苏或 PCT 指导疗程相关研究' }]
        }
      ]
    },
    {
      id: 'sep-b',
      name: '陈思思',
      ageYears: 49,
      tag: 'PICC CRBSI 抗感染降阶梯恢复期 · 拔管后随访',
      headline: '乳腺癌辅助化疗期间 PICC 冲管后突发寒战高热 38.9°C，急诊未自行强行冲管、采集外周+PICC 双套血培养并 45 分钟内给药，现已拔除 PICC 并降阶梯为口服左氧氟沙星恢复随访。',
      primaryTumorText: '右侧乳腺浸润性导管癌术后辅助化疗中（合成示例），曾留置左贵要静脉 PICC 导管。',
      anchorDate: '2026-11-18',
      anchorLabel: 'CRBSI 拔除 PICC 感染源控制日',
      actionPlan: '感染科随访医嘱原话摘录：PICC 已拔除且导管尖端培养与外周血一致（表皮葡萄球菌/MSSA），体温正常已满 5 天，继续口服序贯至总疗程 14 天后复查 PCT 与 CRP。',
      dashKeys: ['PCT', 'CRP', 'TEMP_C', 'LACTATE'],
      isDemo: true,
      trialPrefs: { type: 'observational', region: 'all', phase: 'deescalation' },
      episodes: [
        {
          episodeDate: '2026-11-16',
          t0RecognizedAt: '2026-11-16 14:20',
          firstAbxAt: '2026-11-16 15:05',
          doorToAbxMin: 45,
          lactateDrawnAt: '2026-11-16 14:30',
          fluidBolusAt: '2026-11-16 14:40',
          vasopressorStartedAt: null,
          peakTempC: 38.9,
          minMapMmhg: 70,
          qsofaElementsVerbatim: '呼吸频率 22 次/分、意识清楚、收缩压 98 mmHg（≤100 mmHg）',
          sofaElementsVerbatim: 'MAP 70 mmHg、血小板 142×10⁹/L、血肌酐 78 μmol/L',
          bloodCultureVerbatim: 'PICC 导管血比外周血早报阳 3.5 小时（DTP >2h），提示导管相关血流感染（CRBSI）',
          catheterRedlineNote: '已核对：发生寒战高热后立即停止居家/门诊冲管，急诊评估后于 11-18 规范拔除 PICC。',
          org: '示范三甲医院感染科 / 肿瘤日间病房',
          note: '感染源控制后 48 小时体温恢复正常'
        }
      ],
      treatments: [
        {
          courseKind: 'abx_empiric',
          title: '万古霉素+头孢吡肟',
          regimenText: '万古霉素 1g q12h IV + 头孢吡肟 2g q8h IV（经验性覆盖导管常见菌）',
          startDate: '2026-11-16',
          endDate: '2026-11-19',
          doseCount: 4,
          cycleLabel: 'D1–D4',
          safetyNote: '监测万古霉素谷浓度与血肌酐正常',
          statusText: '已降阶梯',
          org: '感染科病房'
        },
        {
          courseKind: 'source_control',
          title: '规范拔除感染 PICC',
          regimenText: '无菌拔除左贵要静脉 PICC 导管并送导管尖端半定量培养',
          startDate: '2026-11-18',
          endDate: '2026-11-18',
          doseCount: 1,
          cycleLabel: '感染源控制',
          safetyNote: '穿刺点无渗血红肿',
          statusText: '已拔管',
          org: '血管通路护理门诊'
        },
        {
          courseKind: 'abx_deescalation',
          title: '抗感染降阶梯序贯',
          regimenText: '根据药敏降阶梯为头孢唑林 IV 后转口服左氧氟沙星 0.5g qd（总疗程 14 天）',
          startDate: '2026-11-20',
          endDate: null,
          doseCount: 8,
          cycleLabel: 'D5–恢复期',
          safetyNote: '胃肠道耐受良好，无肌腱不适',
          statusText: '进行中',
          org: '感染科门诊'
        }
      ],
      labs: [
        { metricKey: 'LACTATE', date: '2026-11-16', carePhase: '急诊Hour-1复苏窗', value: 2.5, unit: 'mmol/L', refLow: 0.5, refHigh: 2.0, method: '动脉血气', org: '急诊检验科' },
        { metricKey: 'LACTATE', date: '2026-11-19', carePhase: '抗感染降阶梯', value: 1.3, unit: 'mmol/L', refLow: 0.5, refHigh: 2.0, method: '动脉血气', org: '住院检验科' },
        { metricKey: 'LACTATE', date: '2026-11-25', carePhase: '导管拔除与恢复随访', value: 1.0, unit: 'mmol/L', refLow: 0.5, refHigh: 2.0, method: '静脉血气', org: '门诊检验科' },

        { metricKey: 'PCT', date: '2026-11-16', carePhase: '急诊Hour-1复苏窗', value: 4.80, unit: 'ng/mL', refLow: 0, refHigh: 0.5, method: '化学发光法', org: '急诊检验科' },
        { metricKey: 'PCT', date: '2026-11-19', carePhase: '抗感染降阶梯', value: 1.35, unit: 'ng/mL', refLow: 0, refHigh: 0.5, method: '化学发光法', org: '住院检验科' },
        { metricKey: 'PCT', date: '2026-11-22', carePhase: '导管拔除与恢复随访', value: 0.42, unit: 'ng/mL', refLow: 0, refHigh: 0.5, method: '化学发光法', org: '门诊检验科' },
        { metricKey: 'PCT', date: '2026-11-27', carePhase: '导管拔除与恢复随访', value: 0.16, unit: 'ng/mL', refLow: 0, refHigh: 0.5, method: '化学发光法', org: '门诊检验科' },

        { metricKey: 'MAP', date: '2026-11-16', carePhase: '急诊Hour-1复苏窗', value: 70, unit: 'mmHg', refLow: 65, refHigh: 105, method: '无创袖带', org: '急诊抢救室' },
        { metricKey: 'MAP', date: '2026-11-22', carePhase: '导管拔除与恢复随访', value: 82, unit: 'mmHg', refLow: 65, refHigh: 105, method: '无创袖带', org: '感染科门诊' },
        { metricKey: 'MAP', date: '2026-11-27', carePhase: '导管拔除与恢复随访', value: 84, unit: 'mmHg', refLow: 65, refHigh: 105, method: '无创袖带', org: '患者自录' },

        { metricKey: 'CRP', date: '2026-11-16', carePhase: '急诊Hour-1复苏窗', value: 94.0, unit: 'mg/L', refLow: 0, refHigh: 10, method: '免疫比浊法', org: '急诊检验科' },
        { metricKey: 'CRP', date: '2026-11-20', carePhase: '抗感染降阶梯', value: 38.2, unit: 'mg/L', refLow: 0, refHigh: 10, method: '免疫比浊法', org: '住院检验科' },
        { metricKey: 'CRP', date: '2026-11-27', carePhase: '导管拔除与恢复随访', value: 7.4, unit: 'mg/L', refLow: 0, refHigh: 10, method: '免疫比浊法', org: '门诊检验科' },

        { metricKey: 'TEMP_C', date: '2026-11-16', carePhase: '急诊Hour-1复苏窗', value: 38.9, unit: '°C', refLow: 36.0, refHigh: 37.3, method: '耳温', org: '急诊抢救室' },
        { metricKey: 'TEMP_C', date: '2026-11-19', carePhase: '抗感染降阶梯', value: 37.3, unit: '°C', refLow: 36.0, refHigh: 37.3, method: '耳温', org: '感染科病房' },
        { metricKey: 'TEMP_C', date: '2026-11-27', carePhase: '导管拔除与恢复随访', value: 36.6, unit: '°C', refLow: 36.0, refHigh: 37.3, method: '耳温', org: '患者自录' },

        { metricKey: 'PLT', date: '2026-11-16', carePhase: '急诊Hour-1复苏窗', value: 142, unit: '×10⁹/L', refLow: 125, refHigh: 350, method: '血细胞分析仪', org: '急诊检验科' },
        { metricKey: 'PLT', date: '2026-11-27', carePhase: '导管拔除与恢复随访', value: 218, unit: '×10⁹/L', refLow: 125, refHigh: 350, method: '血细胞分析仪', org: '门诊检验科' },

        { metricKey: 'CR', date: '2026-11-16', carePhase: '急诊Hour-1复苏窗', value: 78, unit: 'μmol/L', refLow: 45, refHigh: 84, method: '酶法', org: '急诊检验科' },
        { metricKey: 'CR', date: '2026-11-27', carePhase: '导管拔除与恢复随访', value: 66, unit: 'μmol/L', refLow: 45, refHigh: 84, method: '酶法', org: '门诊检验科' },

        { metricKey: 'SPO2', date: '2026-11-16', carePhase: '急诊Hour-1复苏窗', value: 97, unit: '%', refLow: 95, refHigh: 100, method: '指脉氧', org: '急诊抢救室' },
        { metricKey: 'SPO2', date: '2026-11-27', carePhase: '导管拔除与恢复随访', value: 99, unit: '%', refLow: 95, refHigh: 100, method: '指脉氧', org: '患者自录' },

        { metricKey: 'CHILL_GRADE', date: '2026-11-16', carePhase: '急诊Hour-1复苏窗', value: 2, unit: '级', refLow: 0, refHigh: 0, method: '症状自评', org: '患者自录', note: 'PICC 冲管后 30 分钟出现明显寒战' },
        { metricKey: 'CHILL_GRADE', date: '2026-11-27', carePhase: '导管拔除与恢复随访', value: 0, unit: '级', refLow: 0, refHigh: 0, method: '症状自评', org: '患者自录', note: '已无寒战' },

        { metricKey: 'OLIGURIA_GRADE', date: '2026-11-16', carePhase: '急诊Hour-1复苏窗', value: 0, unit: '级', refLow: 0, refHigh: 0, method: '尿量记录', org: '急诊抢救室', note: '尿量正常' },
        { metricKey: 'OLIGURIA_GRADE', date: '2026-11-27', carePhase: '导管拔除与恢复随访', value: 0, unit: '级', refLow: 0, refHigh: 0, method: '尿量记录', org: '患者自录', note: '尿量正常' }
      ],
      meds: [
        { name: '左氧氟沙星片', schedule: '0.5g qd 口服（降阶梯序贯，总疗程 14 天）', since: '2026-11-20', note: 'CRBSI 拔管后口服巩固' }
      ],
      visitPrep: [
        { kind: 'question', content: '总疗程满 14 天停药后，何时适合重新评估化疗通路或恢复下一周期乳腺癌辅助化疗？', sourceRef: '恢复随访', selectedForExport: true, addedOn: '2026-11-27' },
        { kind: 'redline', content: '后续如再次置管或出现寒战高热，绝对禁止自行强行冲管，第一时间携双套血培养记录急诊', sourceRef: '导管安全红线', selectedForExport: true, addedOn: '2026-11-18' }
      ],
      feelings: [
        { kind: 'catheter_fear', notedOn: '2026-11-17', topic: '拔除 PICC 后的后续化疗通路担忧', body: '好不容易适应了 PICC 这次又因为感染拔掉了，担心后面化疗血管不好找。', author: '患者自述', private: true }
      ],
      reports: [
        { reportKey: 'RPT-SEP-B-01', title: 'PICC 与外周双套血培养 + 导管尖端培养报告', kind: '血培养与药敏', reportedOn: '2026-11-19', sourceState: '原件已登记', keyFinding: '导管血报阳时间较外周血早 3.5h，导管尖端菌落 >15 CFU，支持 CRBSI' }
      ],
      docs: [
        { name: '2026-11-18 PICC 拔管记录与尖端培养单', docType: '护理与微生物原件', docDate: '2026-11-18', state: '已核对' }
      ],
      hospitals: [
        { name: '示范三甲医院', dept: '感染科 / 乳腺肿瘤内科', contact: '血管通路护理门诊' }
      ],
      emergencyHospitals: [
        {
          id: 'sep-b-h1',
          rank: 1,
          pathwayGroup: 'vascular_line',
          name: '示范三甲医院 · 血管通路护理中心 / 感染科',
          dept: '静疗专科 / 感染科',
          doctor: '刘主任 / 赵护士长（CRBSI 团队）',
          phone: '010-8000-5188',
          address: '肿瘤与感染住院部2层（距家约20分钟）',
          greenChannel: 'PICC / 输液港寒战高热急诊双套血培养与规范拔管通道',
          capabilities: ['双套血培养 DTP 测算', '无菌拔管与尖端培养', '抗菌药降阶梯门诊'],
          capabilityVerified: true,
          note: '原 PICC 置管与 CRBSI 拔管随访原团队'
        },
        {
          id: 'sep-b-h2',
          rank: 2,
          pathwayGroup: 'er_icu',
          name: '示范三甲医院 · 急诊科抢救室',
          dept: '急诊医学科',
          doctor: '急诊值班二线团队',
          phone: '010-8000-1120',
          address: '急诊楼1层（距家约20分钟）',
          greenChannel: '24h 发热寒战伴低血压 Hour-1 复苏绿色通道',
          capabilities: ['24h 双套血培养', '1h 内首剂广谱静脉抗菌药', '血乳酸与血气即测'],
          capabilityVerified: true,
          note: '夜间或节假日突发寒战高热首选急诊'
        },
        {
          id: 'sep-b-h3',
          rank: 3,
          pathwayGroup: 'drain_source',
          name: '示范综合医院 · 普外科与介入科',
          dept: '介入放射科 / 普外科',
          doctor: '急诊外科值班组',
          phone: '010-8000-6670',
          address: '外科楼3层（距家约30分钟）',
          greenChannel: '腹腔/脓肿穿刺引流急诊备选通道',
          capabilities: ['超声引导穿刺引流', '外科感染灶清创'],
          capabilityVerified: true,
          note: '备选感染源控制中心'
        }
      ],
      savedTrials: []
    }
  ]
}
