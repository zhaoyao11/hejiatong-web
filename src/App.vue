<script setup lang="ts">
// 根组件：登录页全屏独占；其余页面走 MainLayout（侧边栏导航）
// el-config-provider 让 Element Plus 内置组件语言跟随 i18n locale 动态切换
import { computed } from 'vue'
import { ElConfigProvider } from 'element-plus'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import en from 'element-plus/es/locale/lang/en'
import { locale } from './i18n'

const elLocale = computed(() => (locale.value === 'en-US' ? en : zhCn))
</script>

<template>
  <el-config-provider :locale="elLocale">
    <router-view />
  </el-config-provider>
</template>
