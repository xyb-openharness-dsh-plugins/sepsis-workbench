/**
 * 身份常量：插件 id、API 前缀、数据根目录名、UI 入口（脓毒症/严重感染风险 Sepsis · 小清源宝 SepsisPal · CX-003）。
 * `PLUGIN_ID` 必须与 cordis.patch.yml 的 insert id 一致（sepsis-main）。
 * `API_PREFIX` 必须为包名 slug（sepsis-workbench）子串，保证路由同源不碰撞。
 */
export const PLUGIN_ID = 'sepsis-main'
export const PACKAGE_NAME = '@xyb-community/sepsis-workbench'
export const API_PREFIX = 'sepsis'
export const HOME_DIR = 'sepsis'
export const DB_FILE = 'sepsis_workbench.sqlite'
export const UI_ENTRY = 'index.html'
export const DEV_PORT = 7877
