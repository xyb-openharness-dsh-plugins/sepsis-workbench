/* 疾病概要（脓毒症与严重感染 Sepsis · 小清源宝 SepsisPal · CX-003）
 * 四段固定顺序：definition → evidence → landscape → trend
 * 仅陈述公开指南与实采事实，不作诊断或个体推荐。 */
window.DISEASE_PRIMER = {
  disease: '脓毒症与严重感染（Sepsis & Septic Shock）',
  brand: '小清源宝 SepsisPal',
  updated: '2026-11-27',
  disclaimer: '本概要基于 SSC 2021 / Sepsis-3 (ESICM & SCCM) / IDSA 导管感染指南与 PubMed 公开文献撰写（当前 0 患者访谈 · 0 临床审核），仅供患者及照护者急诊识别与复诊沟通准备，不构成诊断、风险分层裁定或个体化用药推荐。',
  sections: [
    {
      id: 'definition',
      title: '1. 定义',
      intro: '根据 Sepsis-3 国际共识（SCCM / ESICM），脓毒症（Sepsis）是指宿主对感染的反应失调而导致的危及生命的器官功能障碍；脓毒性休克（Septic Shock）则是脓毒症伴严重循环与细胞代谢异常，表现为充分液体复苏后仍需血管活性药物维持 MAP ≥65 mmHg 且血乳酸 >2 mmol/L。',
      points: [
        '客观筛查要素（不作自动裁定）：床旁常记录 qSOFA 三要素（呼吸频率 ≥22 次/分、意识状态改变、收缩压 ≤100 mmHg）与 SOFA 六系统客观指标（氧合指数、血小板、胆红素、平均动脉压 MAP、GCS 评分、肌酐/尿量）。本工作台仅照录客观事实。',
        '双红线安全警示：① SSC Hour-1 Bundle 1小时黄金窗：识别 T0 起 1 小时内需完成血乳酸测定、抗菌药物前双套血培养、首剂广谱静脉抗菌药给药，以及低血压或乳酸 ≥4 mmol/L 时启动 30 mL/kg 晶体液复苏；② 留置静脉导管（PICC/输液港/CVC）患者出现寒战高热时，严禁居家或院外自行强行冲管，避免细菌生物膜或感染栓子冲入血循环引发急性脓毒症休克。',
        '高危人群警示：接受抗肿瘤化疗、免疫抑制治疗、高龄、胆道/泌尿系梗阻或长期留置中心静脉导管者，感染进展常极快，需尽早携时间线就医。'
      ],
      sources: [
        {
          org: 'JAMA / Sepsis-3',
          doc: 'The Third International Consensus Definitions for Sepsis and Septic Shock (Sepsis-3)',
          version: 'JAMA 2016',
          original: true,
          kind: 'fulltext',
          url: 'https://pubmed.ncbi.nlm.nih.gov/26903338/',
          note: 'Sepsis-3 国际共识定义官方 PubMed 索引与全文入口'
        },
        {
          org: 'SSC / ESICM & SCCM',
          doc: 'Surviving Sepsis Campaign: International Guidelines for Management of Sepsis and Septic Shock 2021',
          version: 'ICM / CCM 2021',
          original: true,
          kind: 'fulltext',
          url: 'https://pubmed.ncbi.nlm.nih.gov/34599691/',
          note: '拯救脓毒症运动 SSC 2021 国际指南官方 PubMed 索引'
        }
      ]
    },
    {
      id: 'evidence',
      title: '2. 医学资料规范和指南情况',
      intro: '本工作台对照国际权威学会公开指南规范设计字段结构，明确标注原件与入口状态，所有诊断、升压药滴定与抗感染降阶梯决策均归急诊与重症/感染科主诊医生。',
      table: {
        head: ['机构', '文件', '版本 / 年份', '原件状态', '本台的用途'],
        rows: [
          ['SSC / ESICM', 'Surviving Sepsis Campaign 成人脓毒症与脓毒性休克国际指南', '2021', { url: 'https://pubmed.ncbi.nlm.nih.gov/34599691/', kind: 'fulltext', text: 'PubMed 官方入口 ↗' }, '对齐 Hour-1 Bundle 1小时黄金窗、血乳酸/MAP 追踪与降阶梯字段'],
          ['SCCM / ESICM', 'Sepsis-3 第三版脓毒症与脓毒性休克国际共识定义', '2016', { url: 'https://pubmed.ncbi.nlm.nih.gov/26903338/', kind: 'fulltext', text: 'PubMed 官方入口 ↗' }, '规范 qSOFA/SOFA 客观器官指标原话照录结构（不自动裁定）'],
          ['IDSA', '血管内导管相关感染（CRBSI）诊断与管理临床实践指南', 'IDSA Guideline', { url: 'https://academic.oup.com/cid/article/49/1/1/361957', kind: 'fulltext', text: '官方全文 ↗' }, '对齐双套血培养（外周+导管）、导管寒战禁冲管红线与拔管时机记录'],
          ['NCI CTCAE', 'Common Terminology Criteria for Adverse Events', 'v5.0', { url: 'https://ctep.cancer.gov/protocoldevelopment/electronic_applications/docs/CTCAE_v5_Quick_Reference_5x7.pdf', kind: 'pdf', text: '官方 PDF 原件 ↗' }, '寒战（Chills）、低血压、急性肾损伤与血小板减少等客观事件对照']
        ]
      },
      sources: [
        {
          org: 'IDSA',
          doc: 'Clinical Practice Guidelines for the Diagnosis and Management of Intravascular Catheter-Related Infection',
          version: 'CID 2009',
          original: true,
          kind: 'fulltext',
          url: 'https://academic.oup.com/cid/article/49/1/1/361957',
          note: 'IDSA 导管相关血流感染（CRBSI）官方全文'
        },
        {
          org: 'SSC',
          doc: 'Surviving Sepsis Campaign Official Portal',
          version: '2021-2026',
          entry: true,
          url: 'https://www.sccm.org/SurvivingSepsisCampaign/Guidelines/Adult-Patients',
          note: 'SSC 成人脓毒症指南官方门户入口'
        }
      ]
    },
    {
      id: 'landscape',
      title: '3. 目前治疗全景概要',
      ordering: {
        mode: 'source-order',
        sourceUrl: 'https://pubmed.ncbi.nlm.nih.gov/34599691/',
        rationale: '严格按照 SSC 2021 指南急性复苏与后续降阶梯时间轴呈现：Hour-1 Bundle 急救窗、液体复苏与血管活性药维持灌注、感染源控制、以及基于培养与 PCT 的抗感染降阶梯，不作个体排序推荐。'
      },
      intro: '脓毒症的临床管理遵循「早期集束化复苏 → 感染源控制 → 精准降阶梯与器官保护」的连续路径，时间窗与动态再评估是核心。',
      points: [
        'Hour-1 Bundle 1小时黄金窗：识别脓毒症 T0 后 1 小时内完成动脉血乳酸测定（若 >2 mmol/L 需 2–4 小时复测）、抗菌药物给药前留取至少 2 套血培养（含需氧与厌氧瓶，留置导管者同步留取导管与外周血培养）、立即静脉给予经验性广谱抗菌药物，并在低血压或乳酸 ≥4 mmol/L 时启动 30 mL/kg 晶体液快速复苏。',
        '血管活性药物与灌注目标：若充分液体复苏后仍存在低血压，临床通常首选去甲肾上腺素静脉泵入以维持目标平均动脉压 MAP ≥65 mmHg，并动态监测尿量与乳酸清除率。',
        '感染源控制（Source Control）与抗感染降阶梯：在血流动力学初步稳定后尽快明确并处理感染灶（如拔除疑似感染的 PICC/输液港导管、胆道/脓肿引流）；每日结合血培养药敏结果与降钙素原（PCT）趋势，由医生评估从广谱联合方案降阶梯至窄谱靶向治疗，缩短不必要疗程。',
        '以上仅为公开指南中的常见临床路径，不代表任何一项适合你；具体复苏补液量、升压药与抗菌方案需要问你的医生。'
      ],
      sources: [
        {
          org: 'SSC / ESICM',
          doc: 'SSC Hour-1 Bundle & 2021 Adult Sepsis Guidelines',
          version: 'ICM 2021',
          original: true,
          kind: 'fulltext',
          url: 'https://pubmed.ncbi.nlm.nih.gov/34599691/',
          note: 'SSC 2021 指南与 Hour-1 Bundle 核心路径'
        }
      ]
    },
    {
      id: 'trend',
      title: '4. 发展趋势',
      intro: '近年来脓毒症与严重感染的研究正从“统一宽泛方案”走向“表型分型、快速分子病原诊断与器官保护/后遗症（PICS）长期管理”。',
      points: [
        '快速分子病原学检测（mNGS / 多重 PCR）：缩短血培养等待窗口，辅助更早识别耐药基因并推动精准抗菌降阶梯。',
        '生物标志物指导抗菌疗程：降钙素原（PCT）动态清除曲线联合临床稳定指标用于安全缩短重症感染抗菌疗程的随机对照研究持续推进。',
        '脓毒症后综合征（PICS）与出院后随访：越来越多队列关注脓毒症幸存者在出院后 3–12 个月的肾功能恢复、免疫功能重建、再入院风险与认知/体能康复。'
      ],
      sources: [
        {
          org: 'ClinicalTrials.gov',
          doc: 'Sepsis & Septic Shock Studies Registry',
          version: '2026-11-27',
          original: false,
          secondaryUrl: 'https://clinicaltrials.gov/search?cond=Sepsis',
          note: 'ClinicalTrials.gov 脓毒症临床试验检索入口'
        }
      ]
    }
  ]
}
