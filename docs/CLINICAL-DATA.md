# 临床数据字典与医学参考（CLINICAL-DATA.md · 小清源宝 SepsisPal）

> **边界声明**：本文件所列参考区间、阈值与指南要点仅用于客观事实记录、异常高亮提示与医患沟通准备，**不构成医疗诊断、严重程度分级或用药处方依据**。所有阈值与临床处置必须以主管医生及急诊/ICU 团队的实时判断为准。

## 1. 核心连续指标字典（7 项）

| 指标代码 | 中文名称 | 英文/缩写 | 标准单位 | 常见成人参考区间 | 临床关注客观阈值（仅事实提示） | 对应 Sepsis-3 / SSC 维度 |
|---|---|---|---|---|---|---|
| `lactate` | 动脉血乳酸 | Arterial Lactate | mmol/L | 0.5 – 1.6 | > 2.0 提示组织低灌注需复测；≥ 4.0 为 Hour-1 Bundle 快速液体复苏关键触发阈值 | 细胞代谢与休克灌注 |
| `pct` | 降钙素原 | Procalcitonin (PCT) | ng/mL | < 0.05 | > 0.5 提示细菌感染可能升高；> 2.0 显著升高；动态下降（如降幅 ≥80% 或 <0.5）常用于辅助医生评估抗感染降阶梯 | 细菌感染负荷与降阶梯参考 |
| `map` | 平均动脉压 | Mean Arterial Pressure (MAP) | mmHg | 70 – 105 | < 65 mmHg 为 SSC 初始复苏与血管活性药物维持目标下限 | 心血管循环灌注（SOFA 心血管要素） |
| `crp` | C 反应蛋白 | C-Reactive Protein (CRP) | mg/L | < 10 | 显著升高反映全身炎症反应，需结合临床动态观察下降趋势 | 全身炎症反应 |
| `plt` | 血小板计数 | Platelet Count (PLT) | ×10⁹/L | 125 – 350 | < 150 / < 100 / < 50 提示凝血消耗或骨髓抑制风险增加 | 凝血系统（SOFA 凝血要素） |
| `cr` | 血肌酐 | Serum Creatinine (Cr) | μmol/L | 44 – 106（依性别实验室微调） | 较基线明显升高或 ≥ 110 / ≥ 171 提示肾脏灌注/排泄受累 | 肾脏功能（SOFA 肾脏要素） |
| `spo2` | 指脉氧饱和度 | Peripheral Oxygen Saturation (SpO₂) | % | 95 – 100 | < 94% 或较基础值明显下降且需吸氧升级提示呼吸氧合受累 | 呼吸系统（辅助氧合事实） |

## 2. 离散临床事件节点（2 项 · `chartMode: 'dots'`）

| 事件代码 | 中文名称 | 记录字段 | 临床沟通意义 |
|---|---|---|---|
| `chills` | 寒战发作 | 发作时间、是否伴高热/低体温、**是否发生在输液港/PICC 冲管或输液时/后**、持续分钟数 | 寒战高热尤其是导管操作后寒战，高度提示菌血症/CRBSI 风险，触发「禁自行强行冲管」红线 |
| `oliguria` | 少尿节点 | 观测起止时间、估计尿量（mL）或无尿时长（如 ≥6 小时明显少尿 / <0.5 mL/kg/h） | 反映肾脏低灌注与有效循环血量不足的早期床旁客观信号 |

## 3. qSOFA 与 SOFA 客观事实要素（严禁自动输出裁定结论）

- **qSOFA 三项客观事实**：呼吸频率（次/分，记录是否 ≥22）、意识状态（清醒 / 嗜睡 / 烦躁 / 昏迷或 GCS 原值）、收缩压（mmHg，记录是否 ≤100）。
- **SOFA 六系统客观事实**：呼吸（PaO₂/FiO₂ 或 SpO₂ 与吸氧浓度）、凝血（PLT）、肝脏（总胆红素 μmol/L）、心血管（MAP 及是否使用血管活性药物名称）、中枢（GCS）、肾脏（血肌酐 Cr 与 24 小时/小时尿量）。
- **数据模型硬约束**：数据库与前端状态中**零 `diagnosis`、`risk_level`、`severity`、`eligible`、`sofa_verdict` 等派生判读列**。

## 4. SSC Hour-1 Bundle 与抗感染/复苏泳道字段

- **Hour-1 Bundle 5 项时间戳记录**：
  1. `time_zero`：识别疑似脓毒症 / 急诊分诊零时刻
  2. `lactate_measured_at`：首份动脉血乳酸采样时间及复测时间
  3. `blood_culture_collected_at`：抗菌前双套血培养（需氧+厌氧；配对导管血+外周血）采集时间
  4. `first_antibiotic_at`：首剂经验性广谱静脉抗菌药物实际输注开始时间
  5. `fluid_bolus_started_at`：30 mL/kg 平衡晶体液复苏启动时间与输液量
  6. `vasopressor_started_at`：血管活性药物（如去甲肾上腺素）启动时间与对应 MAP
- **双泳道结构**：
  - 泳道 1：液体复苏与血管活性药物（晶体液类型与总量、去甲肾上腺素/血管加压素启停区间）
  - 泳道 2：抗感染与降阶梯（经验性广谱方案 → 结合双套血培养药敏与 PCT 降阶梯至目标窄谱方案）
- **关键事件标记**：双套血培养采样/回报、感染源控制（ERCP 引流、经皮穿刺引流、外科清创、可疑感染导管/输液港拔除）。

## 5. 权威参考来源（可核实官方链接）

1. Evans L, Rhodes A, Alhazzani W, et al. **Surviving Sepsis Campaign: International Guidelines for Management of Sepsis and Septic Shock 2021**. *Intensive Care Med*. 2021;47(11):1181-1247. PubMed: https://pubmed.ncbi.nlm.nih.gov/34599691/
2. Singer M, Deutschman CS, Seymour CW, et al. **The Third International Consensus Definitions for Sepsis and Septic Shock (Sepsis-3)**. *JAMA*. 2016;315(8):801-810. PubMed: https://pubmed.ncbi.nlm.nih.gov/26903338/
3. Levy MM, Evans LE, Rhodes A. **The Surviving Sepsis Campaign Bundle: 2018 update (Hour-1 Bundle)**. *Intensive Care Med*. 2018;44(6):925-928. PubMed: https://pubmed.ncbi.nlm.nih.gov/29675566/
4. Mermel LA, Allon M, Bouza E, et al. **Clinical Practice Guidelines for the Diagnosis and Management of Intravascular Catheter-Related Infection (IDSA)**. *Clin Infect Dis*. 2009;49(1):1-45. PubMed: https://pubmed.ncbi.nlm.nih.gov/19489710/
5. Surviving Sepsis Campaign Official Portal (SCCM / ESICM): https://www.sccm.org/SurvivingSepsisCampaign/Home
