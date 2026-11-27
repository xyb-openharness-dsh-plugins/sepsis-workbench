/* 脓毒症/严重感染风险（Sepsis · 小清源宝 SepsisPal · CX-003）规范化数据模型（schema.sql / 0001_initial）
 *
 * 家族四条契约：
 *   1. 看法恒不为结论（viewpoints 只是患者/照护者视角记录，无 is_conclusion 列）；
 *   2. 显式 null ≠ 0：未知日期、缺失测量值一律 NULL，不用空串或 0 冒充；
 *   3. 更正只新增版本，不覆盖（事实表带 ver 与 superseded_by，历史行保留）；
 *   4. 事实四层不合并（原始文件 / 导入候选 / 核对事实 / 指标观测分表存放）。
 *
 * Sepsis 数据层红线（0 判读列）：
 *   A. 全库 17 张表不设任何判读类、风险分层推算类、抗感染决策推算类或入选资格类列名；
 *   B. qSOFA/SOFA 客观要素、SSC Hour-1 Bundle 1小时黄金窗与静脉导管/输液港寒战高热禁自行强行冲管双红线仅记录客观事实与原话照录，工作台绝不推算；
 *   C. 核心指标（动脉血乳酸、PCT、MAP、CRP、体温、PLT、Cr、SpO₂ 及寒战/少尿离散节点）仅存客观测量值与自带参考区间；
 *   D. 临床试验匹配仅存核对项数（matched_count / checked_count / unknown_count），pct 读时计算；
 *   E. 私密记录三出口隔离：所有含隐私敏感风险的表均设 is_private（feelings_logs 缺省为 1），
 *      读模型看板摘要 / 复诊导出 / AI 上下文三出口共用同一 filterPublicRecords() 强制排除 is_private=1。
 */

PRAGMA foreign_keys = ON;

/* ---------- 一、档案与指标定义（2） ---------- */

CREATE TABLE IF NOT EXISTS subjects (
  profile_key        TEXT PRIMARY KEY,
  name               TEXT NOT NULL,
  age_years          INTEGER,
  meta               TEXT,            -- 侧栏第二行（如 急诊 Hour-1 Bundle 复苏期 · 腹腔感染风险）
  headline           TEXT,            -- 看板顶部客观事实摘要
  primary_tumor_text TEXT,            -- 原发疾病/免疫状态与抗肿瘤或导管背景原话
  anchor_date        TEXT,            -- 本轮脓毒症发作或随访锚点（YYYY-MM-DD，无则 NULL）
  anchor_label       TEXT,            -- 锚点说明
  action_plan        TEXT,            -- 医生行动计划【原话照录】，界面不生成；无则 NULL
  dash_keys          TEXT,            -- JSON 数组：看板快捷卡键序
  created_on         TEXT,
  is_demo            INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS metric_defs (
  key           TEXT PRIMARY KEY,
  title         TEXT NOT NULL,
  category      TEXT NOT NULL,   -- 随访分组 key
  unit          TEXT NOT NULL,
  decimals      INTEGER NOT NULL DEFAULT 1,
  chart_mode    TEXT NOT NULL DEFAULT 'curve', -- curve（连续曲线） / dots（离散散点，不连折线）
  change_mode   TEXT NOT NULL DEFAULT 'abs',   -- pct / abs
  color         TEXT NOT NULL,
  ctcae_term    TEXT,            -- 关联 CTCAE 条目，无则 NULL
  note          TEXT,
  ord           INTEGER NOT NULL DEFAULT 0
);

/* ---------- 二、核心化验与体征观测（1） ---------- */

CREATE TABLE IF NOT EXISTS lab_results (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  metric_key    TEXT NOT NULL REFERENCES metric_defs(key),
  measured_on   TEXT,            -- YYYY-MM-DD 或 YYYY-MM-DD HH:MM，未知则 NULL
  care_phase    TEXT,            -- 急诊Hour-1复苏窗 / ICU或住院抗感染 / 抗感染降阶梯 / 导管拔除与恢复随访
  value         REAL,            -- 数值型测量值
  value_text    TEXT,            -- 补充文本
  unit          TEXT,
  ref_low       REAL,            -- 报告自带参考下限
  ref_high      REAL,            -- 报告自带参考上限
  method        TEXT,            -- 动脉血气 / 化学发光法 / 袖带或有创动脉压 / 耳温腋温
  org           TEXT,            -- 检验机构或「患者自录」
  report_id     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  note          TEXT,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

/* ---------- 三、Sepsis 专属临床实体（2） ---------- */

/* 1. 脓毒症/严重感染发作、SSC Hour-1 Bundle 1小时黄金窗、导管寒战禁冲管红线、qSOFA/SOFA客观要素与双套血培养原话 */
CREATE TABLE IF NOT EXISTS sepsis_episodes (
  id                        INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key               TEXT NOT NULL REFERENCES subjects(profile_key),
  episode_date              TEXT NOT NULL,   -- 发作日期 YYYY-MM-DD
  t0_recognized_at          TEXT,            -- 识别脓毒症/严重感染 T0 时间（YYYY-MM-DD HH:MM）
  first_abx_at              TEXT,            -- 首剂广谱抗菌药静脉给药时间（YYYY-MM-DD HH:MM）
  door_to_abx_min           INTEGER,         -- T0 至首剂抗菌药耗时（分钟，客观差值）
  lactate_drawn_at          TEXT,            -- 首次动脉血乳酸采样时间
  fluid_bolus_at            TEXT,            -- 30mL/kg 晶体液启动时间
  vasopressor_started_at    TEXT,            -- 血管活性药（如去甲肾上腺素）启动时间（无则 NULL）
  peak_temp_c               REAL,            -- 峰值体温（°C）
  min_map_mmhg              REAL,            -- 最低平均动脉压 MAP（mmHg）
  qsofa_elements_verbatim   TEXT,            -- qSOFA 客观三要素原话照录（呼吸频率≥22/min、意识改变、收缩压≤100mmHg）
  sofa_elements_verbatim    TEXT,            -- SOFA 客观器官指标原话照录（PaO2/FiO2、PLT、TBil、MAP、GCS、Cr/尿量）
  blood_culture_verbatim    TEXT,            -- 双套血培养（外周+导管）及感染源控制微生物学原话
  catheter_redline_note     TEXT,            -- 静脉导管/输液港寒战高热禁自行强行冲管红线核对备注
  org                       TEXT,
  note                      TEXT,
  is_private                INTEGER NOT NULL DEFAULT 0,
  ver                       INTEGER NOT NULL DEFAULT 1,
  superseded_by             INTEGER,
  created_on                TEXT
);

/* 2. 液体复苏、血管活性药、广谱抗感染升阶梯/降阶梯与感染源控制泳道 */
CREATE TABLE IF NOT EXISTS treatment_courses (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key      TEXT NOT NULL REFERENCES subjects(profile_key),
  course_kind      TEXT NOT NULL,     -- fluid_resuscitation / vasopressor / abx_empiric / abx_deescalation / source_control / other
  title            TEXT NOT NULL,     -- 简短标签（用于一图秀泳道）
  regimen_text     TEXT,              -- 完整给药/处置方案原话（如 美罗培南 1g q8h IV / 乳酸林格液 30mL/kg / 拔除PICC导管）
  start_date       TEXT NOT NULL,
  end_date         TEXT,              -- NULL 表示进行中
  dose_count       INTEGER,           -- 给药剂次或天数
  cycle_label      TEXT,              -- 阶段关联（如 Hour-1 / D1-D5）
  safety_note      TEXT,              -- 肾功/血压/导管口渗液/耐受备注
  status_text      TEXT,              -- 已完成 / 进行中 / 已降阶梯 / 已拔管
  org              TEXT,
  note             TEXT,
  is_private       INTEGER NOT NULL DEFAULT 0,
  ver              INTEGER NOT NULL DEFAULT 1,
  superseded_by    INTEGER,
  created_on       TEXT
);

/* ---------- 四、私密感受、急诊复诊准备与临床试验（4） ---------- */

CREATE TABLE IF NOT EXISTS feelings_logs (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  kind          TEXT NOT NULL,   -- feel / rigor_panic / catheter_fear / family
  noted_on      TEXT NOT NULL,
  topic         TEXT,            -- 寒战高热恐慌 / ICU转入焦虑 / 导管护理担忧 / 家属照护压力
  body          TEXT NOT NULL,
  author        TEXT,            -- 患者 / 家属自述
  is_private    INTEGER NOT NULL DEFAULT 1,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

CREATE TABLE IF NOT EXISTS visit_prep_items (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key         TEXT NOT NULL REFERENCES subjects(profile_key),
  item_kind           TEXT NOT NULL, -- question / checklist / redline
  content             TEXT NOT NULL,
  source_ref          TEXT,          -- 来源说明（如 Hour-1窗 / 禁自行冲管红线 / 抗感染降阶梯）
  selected_for_export INTEGER NOT NULL DEFAULT 1,
  added_on            TEXT,
  answered_on         TEXT,          -- NULL = 待问
  is_private          INTEGER NOT NULL DEFAULT 0,
  ver                 INTEGER NOT NULL DEFAULT 1,
  superseded_by       INTEGER
);

CREATE TABLE IF NOT EXISTS trials_matches (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key       TEXT NOT NULL REFERENCES subjects(profile_key),
  nct_id            TEXT NOT NULL,
  record_id         TEXT NOT NULL,
  snapshot_date     TEXT NOT NULL,
  tier_label        TEXT NOT NULL, -- 字段都对得上 / 部分对得上 / 需补充信息 / 硬性条件不满足
  matched_count     INTEGER NOT NULL DEFAULT 0,
  checked_count     INTEGER NOT NULL DEFAULT 0,
  unknown_count     INTEGER NOT NULL DEFAULT 0,
  evidence_json     TEXT,
  status_note       TEXT NOT NULL DEFAULT '登记状态，未核实',
  is_saved          INTEGER NOT NULL DEFAULT 0,
  user_track_state  TEXT,          -- 在跟 / 准备问 / 已归档
  saved_on          TEXT,
  note              TEXT,
  UNIQUE (profile_key, nct_id)
);

CREATE TABLE IF NOT EXISTS viewpoints (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  scope         TEXT,
  body          TEXT NOT NULL,
  author        TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

/* ---------- 五、资料档案、用药、医院与导入闭环（8） ---------- */

CREATE TABLE IF NOT EXISTS reports (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  report_key    TEXT,
  title         TEXT NOT NULL,
  kind          TEXT,            -- 动脉血气乳酸 / 血培养与药敏 / PCT与CRP / 感染灶影像
  reported_on   TEXT,
  source_state  TEXT,            -- 原件已登记 / 官方入口 / 未取得原件 / 仅题录
  key_finding   TEXT,            -- 报告原话摘录
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS hospitals (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  dept          TEXT,
  contact       TEXT,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS documents (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  doc_type      TEXT,
  doc_date      TEXT,
  state         TEXT,            -- 已登记 / 已核对 / 待核对
  file_path     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS meds (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  schedule_text TEXT,            -- 处方医嘱原文照录
  since_on      TEXT,
  note          TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

CREATE TABLE IF NOT EXISTS import_batches (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  imported_on   TEXT,
  source_desc   TEXT,
  status        TEXT             -- pending / partial / done / failed
);

CREATE TABLE IF NOT EXISTS import_candidates (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id      INTEGER NOT NULL REFERENCES import_batches(id),
  target_table  TEXT NOT NULL,
  payload       TEXT NOT NULL,
  in_use        INTEGER NOT NULL DEFAULT 0,
  is_private    INTEGER NOT NULL DEFAULT 0,
  review_note   TEXT
);

CREATE TABLE IF NOT EXISTS import_conflicts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id      INTEGER NOT NULL REFERENCES import_batches(id),
  candidate_id  INTEGER REFERENCES import_candidates(id),
  conflict_kind TEXT,            -- duplicate / unit_mismatch / method_mismatch
  detail        TEXT,
  resolved_on   TEXT
);

CREATE TABLE IF NOT EXISTS app_setting (
  key        TEXT PRIMARY KEY,
  value      TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

/* ---------- 六、查询索引 ---------- */

CREATE INDEX IF NOT EXISTS idx_lab_profile_metric ON lab_results(profile_key, metric_key, measured_on);
CREATE INDEX IF NOT EXISTS idx_sepsis_episodes_profile ON sepsis_episodes(profile_key, episode_date);
CREATE INDEX IF NOT EXISTS idx_treatments_profile ON treatment_courses(profile_key, start_date);
CREATE INDEX IF NOT EXISTS idx_feelings_profile ON feelings_logs(profile_key, noted_on, is_private);
CREATE INDEX IF NOT EXISTS idx_visits_profile ON visit_prep_items(profile_key, added_on);
CREATE INDEX IF NOT EXISTS idx_trials_profile ON trials_matches(profile_key, is_saved);
