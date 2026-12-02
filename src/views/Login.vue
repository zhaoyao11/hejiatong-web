<script setup lang="ts">
import { computed, reactive, ref } from "vue";
import { useRouter } from "vue-router";
import { ElMessage } from "element-plus";
import { authApi } from "../api";
import { store } from "../store";
import { t, setLocale, locale, type Locale } from "../i18n";
import loginBg from "../assets/login_bg.png";
import logoImg from "../assets/logo.png";
import sloganImg from "../assets/slogan_text.png";

const router = useRouter();
const loading = ref(false);
const form = reactive({ username: "", password: "" });

const langOptions: { value: Locale; label: string }[] = [
  { value: "zh-CN", label: "简体中文" },
  { value: "en-US", label: "English" },
];

const currentLangLabel = computed(() =>
  langOptions.find((o) => o.value === locale.value)?.label ?? "简体中文",
);


async function submit(): Promise<void> {
  if (!form.username || !form.password) {
    ElMessage.warning(t("login.warnEmpty"));
    return;
  }
  loading.value = true;
  try {
    const data = await authApi.login(form.username, form.password);
    store.user = data;
    ElMessage.success(t("login.welcomeUser", { name: data.realName }));
    router.replace("/orders");
  } catch {
    // 拦截器已弹错误消息
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="login-page">
    <!-- 背景图铺满整页 -->
    <img :src="loginBg" alt="" class="bg-img" />

    <!-- 左上角：Logo -->
    <div class="logo-container">
      <img :src="logoImg" alt="" class="logo-img" />
    </div>

    <!-- 屏幕左侧：Slogan（垂直居中，随屏幕宽度缩放） -->
    <img :src="sloganImg" alt="" class="slogan-img" />

    <!-- 语言切换器：右上角下拉 -->
    <el-dropdown
      class="lang-switch"
      trigger="click"
      @command="(cmd: Locale) => setLocale(cmd)"
    >
      <span class="lang-trigger">
        {{ currentLangLabel }} ▾
      </span>
      <template #dropdown>
        <el-dropdown-menu>
          <el-dropdown-item
            v-for="opt in langOptions"
            :key="opt.value"
            :command="opt.value"
            :class="{ 'lang-active': locale === opt.value }"
          >
            {{ opt.label }}
          </el-dropdown-item>
        </el-dropdown-menu>
      </template>
    </el-dropdown>

    <!-- 表单卡片浮在背景图之上 -->
    <div class="login-card">
      <div class="card-header">
        <h2 class="card-title">{{ t("login.welcome") }}</h2>
        <p class="card-desc">{{ t("login.desc") }}</p>
      </div>

      <el-form @submit.prevent="submit" class="login-form" autocomplete="off">
        <el-form-item>
          <el-input
            v-model="form.username"
            name="hejiatong-user-"
            :placeholder="t('login.username')"
            size="large"
            autocomplete="off"
            autofocus
          >
            <template #prefix
              ><el-icon><User /></el-icon
            ></template>
          </el-input>
        </el-form-item>
        <el-form-item>
          <el-input
            v-model="form.password"
            name="hejiatong-pwd-"
            type="password"
            show-password
            :placeholder="t('login.password')"
            size="large"
            autocomplete="new-password"
            @keyup.enter="submit"
          >
            <template #prefix
              ><el-icon><Lock /></el-icon
            ></template>
          </el-input>
        </el-form-item>
        <el-button
          type="primary"
          size="large"
          class="login-btn"
          :loading="loading"
          @click="submit"
        >
          {{ t("login.btn") }}
        </el-button>
      </el-form>

      <p class="copyright">{{ t("login.copyright") }}</p>
    </div>
  </div>
</template>

<style scoped>
.login-page {
  position: relative;
  height: 100%;
  overflow: hidden;
  user-select: none;
  -webkit-user-select: none;
}

/* ── 背景图：铺满整个页面 ─────────────────────────────────────── */
.bg-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  z-index: 0;
}

.logo-container {
  position: absolute;
  display: flex;
  align-items: center;
  justify-content: center;
  top: 30px;
  height: 64px;
  width: 185px;
  border-radius: 0 32px 32px 0px;
  left: 0;
  background: white;
  z-index: 2;
}

/* ── Logo：左上角 ─────────────────────────────────────────────── */
.logo-img {
  height: 55px;
  width: auto;
  object-fit: contain;
}

/* ── Slogan：屏幕左侧垂直居中，随屏幕宽度缩放 ────────────────────── */
/* 用 clamp() 实现平滑缩放：屏幕越宽 slogan 越大，窄到 900px 时隐藏 */
.slogan-img {
  position: absolute;
  top: 50%;
  left: 14vw;
  transform: translateY(-50%);
  z-index: 1;
  width: clamp(360px, 40vw, 760px);
  height: auto;
  object-fit: contain;
  /* 淡入动效 */
  transition: opacity 0.3s ease;
}

/* ── 语言切换器：右上角下拉 ─────────────────────────────────────── */
.lang-switch {
  position: absolute;
  top: 32px;
  right: 48px;
  z-index: 2;
  cursor: pointer;
  user-select: none;
}
.lang-trigger {
  color: rgba(255, 255, 255, 0.8);
  font-size: 14px;
  display: flex;
  align-items: center;
  transition: color 0.2s;
  outline: none;
}
.lang-switch:hover .lang-trigger {
  color: #fff;
}
/* 当前选中语言高亮 */
:deep(.lang-active) {
  color: var(--primary);
  font-weight: 600;
}

/* ── 登录卡片：浮在背景图之上 ─────────────────────────────────── */
.login-card {
  position: absolute;
  top: 50%;
  right: 200px;
  transform: translateY(-50%);
  z-index: 1;
  width: 310px;
  height: 450px;
  background: rgba(255, 255, 255, 0.97);
  border-radius: 16px;
  padding: 44px 36px 32px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.25);
  backdrop-filter: blur(10px);
}

.card-header {
  margin-bottom: 36px;
}
.card-title {
  margin: 0 0 8px;
  font-size: 26px;
  font-weight: 700;
  color: #1a1a2e;
}
.card-desc {
  margin: 0;
  font-size: 14px;
  color: #9ca3af;
}

.login-form :deep(.el-input__wrapper) {
  border-radius: 8px;
  padding: 4px 14px;
}
.login-btn {
  width: 100%;
  border: none !important;
  border-radius: 8px;
  font-size: 15px;
  font-weight: 600;
  letter-spacing: 4px;
  margin-top: 8px;
  background-color: rgba(73, 114, 167);
}

.copyright {
  margin: 32px 0 0;
  text-align: center;
  font-size: 12px;
  color: #c5c7cd;
}

/* ── 响应式断点 ──────────────────────────────────────────────── */

/* 中等屏幕：缩小 slogan */
@media (max-width: 1200px) {
  .slogan-img {
    width: clamp(280px, 36vw, 480px);
    left: 4vw;
  }
}

/* 小屏幕：隐藏 slogan，表单居中 */
@media (max-width: 900px) {
  .slogan-img {
    display: none;
  }
  .logo-container {
    position: absolute;
    display: flex;
    align-items: center;
    justify-content: center;
    top: 30px;
    height: 64px;
    width: 185px;
    border-radius: 0 32px 32px 0px;
    left: 0;
    background: white;
    z-index: 2;
  }
  .login-card {
    right: 50%;
    transform: translate(50%, -50%);
  }
  .logo-img {
    height: 55px;
  }
  .lang-switch {
    top: 24px;
    right: 24px;
  }
}
</style>
