/**
 * 轻量级国际化模块：不引入 vue-i18n，用响应式 locale + 翻译字典实现。
 * 支持 zh-CN / en-US 两种语言，选择持久化到 localStorage。
 *
 * 用法：
 *   import { t, locale, setLocale } from './i18n'
 *   <span>{{ t('login.title') }}</span>
 *   setLocale('en-US')
 */

import { computed, ref } from 'vue'

export type Locale = 'zh-CN' | 'en-US'

const STORAGE_KEY = 'hejiatong.locale'

/** 从 localStorage 读取已保存的语言，默认中文 */
function getInitialLocale(): Locale {
  const saved = localStorage.getItem(STORAGE_KEY)
  return saved === 'en-US' ? 'en-US' : 'zh-CN'
}

/** 当前语言（响应式，切换后所有用到的模板自动更新） */
export const locale = ref<Locale>(getInitialLocale())

/** 切换语言并持久化 */
export function setLocale(l: Locale): void {
  locale.value = l
  localStorage.setItem(STORAGE_KEY, l)
}

/** 切换到另一种语言（便捷方法） */
export function toggleLocale(): void {
  setLocale(locale.value === 'zh-CN' ? 'en-US' : 'zh-CN')
}

// ── 翻译字典 ──────────────────────────────────────────────────────────────────

const dict: Record<Locale, Record<string, string>> = {
  'zh-CN': {
    // 登录页
    'login.welcome': '欢迎登录',
    'login.desc': '请输入您的账号信息',
    'login.username': '用户名',
    'login.password': '密码',
    'login.btn': '登 录',
    'login.warnEmpty': '请输入用户名和密码',
    'login.welcomeUser': '欢迎，{name}',
    'login.copyright': '核价通 · 内部系统',
    'login.langLabel': '简体中文',
    // 后续可按需追加其他页面的文案
  },
  'en-US': {
    // Login page
    'login.welcome': 'Welcome',
    'login.desc': 'Please enter your credentials',
    'login.username': 'Username',
    'login.password': 'Password',
    'login.btn': 'Sign In',
    'login.warnEmpty': 'Please enter username and password',
    'login.welcomeUser': 'Welcome, {name}',
    'login.copyright': 'HeJiaTong · Internal System',
    'login.langLabel': 'English',
  },
}

/**
 * 翻译函数：t('login.title') → 当前语言对应文案。
 * 支持插值：t('login.welcomeUser', { name: '张三' }) → '欢迎，张三'
 */
export function t(key: string, vars?: Record<string, string | number>): string {
  const text = dict[locale.value][key] ?? dict['zh-CN'][key] ?? key
  if (!vars) return text
  return text.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''))
}

/** 计算属性版本的 t，用于模板中自动响应 locale 变化 */
export const tt = computed(() => (key: string, vars?: Record<string, string | number>) => t(key, vars))
