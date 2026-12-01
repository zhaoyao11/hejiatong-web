# hejiatong-web — 核价通前端

Vue 3 + TypeScript + Vite + Element Plus + Vue Router + Axios。技术栈与决策见 `../document/05-项目计划书.md`。

## 结构

```
src/
├── main.ts / main.css          # 入口：Element Plus 全量注册 + 中文 + 全局图标
├── App.vue                     # 纯路由出口
├── types.ts                    # 全局类型：与后端 DTO 一一对应（价格字段后端裁剪，类型里同样不存在）
├── store.ts                    # 极简 reactive 全局状态（登录用户），不上 Pinia
├── router/index.ts             # 路由 + 全局守卫（/auth/me 恢复登录态；BOSS 页面前端拦截）
│                               #   axios 实例 http：/api 前缀 + withCredentials(cookie 模式) + 15s 超时
└── views/                      # 全部 <script setup lang="ts">
    ├── Login.vue               # 登录页（深色渐变全屏）
    ├── MainLayout.vue          # 侧边栏框架：核价单/新建/客户名册/账号管理(仅BOSS显示)+顶栏登出
    ├── OrderList.vue           # 我的核价单（员工自动只见自己的——后端按人过滤）
    ├── OrderNew.vue            # 新建核价单：客户/数量/材料多选/香味明细多行(默认配方)+提交
    ├── Customers.vue           # 客户名册：搜索/新增
    └── AdminUsers.vue          # 账号管理（仅老板）：开通/停启用/重置密码
```

## 跑起来

```bash
npm install
npm run dev        # 5173 端口，/api 经 Vite proxy 同域转发到 localhost:8080
npm run build     # 构建 + vue-tsc 全量类型检查
```

前提：后端 `../server` 已 `mvn spring-boot:run`，MySQL 已执行 `../sql/init.sql`。
开发账号：boss / 123456（老板）、zhangsan / 123456（业务员）。

## 约定

- 接口统一 `http` 实例调用，返回 `{code, msg, data}`（`ApiResult<T>`），`code!==0` 用 ElMessage 提示
- **登录态 = cookie 自动携带**（withCredentials），前端不存 token；401 时守卫重定向 /login
- 权限双层：前端守卫只做体验层拦截（BOSS 页面跳转回列表）；**真防线是后端 @SaCheckRole**
- 员工页面天然拿不到成本数据（后端 DTO 已裁剪价格字段），前端无需额外隐藏逻辑
