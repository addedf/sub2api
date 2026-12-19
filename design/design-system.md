# 移动端设计系统 · design-system.md（v2 暖阳轻快版）

> 方向：**暖杏奶油为底、粉 · 橙 · 蓝轻快交响** —— 告别第一版灰绿莫兰迪的沉闷感，用暖白奶油画布衬托珊瑚暖橙、樱花蜜粉、晴空微风蓝三支明快色相，兼具亲和温度与现代呼吸感。
> 配套实现：`design/tokens.css`（`--ac-` 前缀 CSS 变量，light/dark 双主题 + 珊瑚橙/樱粉/晴蓝一键主色切换）与单文件全流程交互原型 `design/index.html`。

---

## 1. 设计理念

- **暖意奶油底**：页面画布采用暖杏奶油白（`#FFF8F3`），卡片采用纯净白（`#FFFFFF`）配暖调空气软影与海贝暖边（`#F2E4DA`），文字采用暖可可深墨（`#2C1F1A`），彻底消除后台系统的冰冷灰感与第一版的暗沉灰绿。
- **橙 · 粉 · 蓝三色协同（轻快不杂乱）**：
  - **珊瑚暖橙 `--ac-coral` (`#F97352`)**：主动作色（登录、充值、新建密钥、主导航激活态），热情温暖、指引明确。
  - **樱花蜜粉 `--ac-pink` (`#F26B94`)**：礼遇与温度色（兑换码、折扣省钱徽章、邀请返利、创意模型标签）。
  - **晴空微风蓝 `--ac-blue` (`#459BF5`)**：科技与清爽平衡色（API 密钥图标、Token/请求趋势图、客户端接入、OAuth 渠道），为暖色界面注入清透呼吸感，久看不腻。
  - **晨曦三色柔光 `--ac-hero-grad`**：仅在核心头卡（登录品牌头、首页余额主卡、个人中心头卡）铺设 5%–8% 浓度的「暖杏 → 樱粉 → 晴蓝」微渐变，一眼呈现轻快暖意。
- **可切换主色预设**：内置 `data-accent="coral | pink | blue"`，可在「珊瑚暖橙 / 樱花蜜粉 / 晴空微风蓝」之间一键切换主按钮与选中态风格。
- **暖夜暗色一等公民**：暗色采用暖可可松露底（`#1D1718` / `#271F21`），配马卡龙柔光浅钮（`#FF9478` / `#FF8EB0` / `#74B9FF`），夜间同样温暖柔和。

---

## 2. 色彩系统（详见 tokens.css）

### 表面（Light / Dark）
| Token | Light | Dark | 用途 |
|---|---|---|---|
| `--ac-bg` | `#FFF8F3` 暖杏奶油 | `#1D1718` 暖夜可可 | 页面画布底 |
| `--ac-bg-sunken` | `#F7EDE5` 燕麦暖底 | `#151011` 深可可凹陷 | 分段控件轨道、筛选底 |
| `--ac-surface` | `#FFFFFF` 纯净白 | `#271F21` 松露暖卡 | 常规卡片 |
| `--ac-surface-raised` | `#FFFFFF` | `#31272A` | Bottom Sheet / Dialog / TabBar |
| `--ac-surface-warm` | `#FFF1E6` 蜜杏暖面 | `#32241F` 暗蜜杏 | 公告卡、温馨提示 |
| `--ac-hero-grad` | `#FFF2E7 → #FFEBF1 → #EAF4FF` | `#34231F → #33212A → #1F2835` | 余额主卡 / 登录头卡 / 个人头卡 |
| `--ac-border` / `-strong` | `#F2E4DA` / `#E3CFC2` | `#3D3134` / `#534246` | 卡片与输入框描边 |

### 轻快彩色角色表
| Token 族 | Light 主值 / 柔底 | Dark 主值 / 柔底 | 业务角色映射 |
|---|---|---|---|
| `--ac-coral` | `#F97352` / `#FFEAE3` | `#FF9478` / `#3E2620` | 默认 `--ac-primary` 主按钮、今日高亮柱、费用统计 |
| `--ac-pink` | `#F26B94` / `#FFE8F0` | `#FF8EB0` / `#3D232C` | 兑换码、折扣返现、推广返利、Token 消耗徽标 |
| `--ac-blue` | `#459BF5` / `#E7F3FF` | `#74B9FF` / `#1E2F42` | API 密钥、请求趋势曲线、客户端接入向导 |
| `--ac-accent` | `#E68416` / `#FFF2D9` | `#FBB74B` / `#3C2E1B` | 暖蜜琥珀金：账户余额、到账金额 |
| `--ac-success` | `#2EB886` / `#E3F8EF` | `#5ED6A8` / `#1E352C` | 密钥正常呼吸灯、充值入账、活跃模型 |
| `--ac-warning` | `#F59E0B` / `#FEF3C7` | `#FBBF24` / `#3A2E1A` | 即将到期呼吸灯、额度预警 |
| `--ac-danger` | `#EF5B5B` / `#FEE8E8` | `#F98686` / `#3D2425` | 删除密钥、异常报错、退出登录 |

---

## 3. 形状 / 间距 / 字号 / 触控

- **圆角**：卡片 `20px`（`--ac-radius-card`）、按钮与输入框 `16px`（`--ac-radius-control`）、嵌套色块 `12px`、胶囊标签 `999px`。
- **间距**：`4 / 8 / 12 / 16 / 24`（`--ac-space-1..5`）。
- **字号阶**：`12` caption · `14` body · `17` body-lg · `22` title · `28` display（字重 400 / 500 / 600）。
- **触控内建规范**：最小点击目标 `44×44px`；输入框字号强制 `16px` 防 iOS 聚焦放大；Header `52px + safe-top`；TabBar `58px + safe-bottom`。

---

## 4. 全流程单文件架构与后端接口映射（`design/index.html`）

为方便直接从 UI 原型接入 `sub2api` 后端接口，所有页面整合在单一 `design/index.html` 中，内置 `Sub2ApiService` 接口适配层（支持一键切换 Mock 演示与真实 `/api/v1` 请求）：

| 视图 / 弹层 | DOM ID | 对接后端 API (`sub2api/frontend/src/api/*`) |
|---|---|---|
| 登录页（邮箱密码 + 微信扫码登录） | `#view-login` | `POST /api/v1/auth/login`、`POST /api/v1/auth/oauth/wechat/start` |
| 注册页（昵称 + 邮箱验证码 + 密码） | `#view-register` | `POST /api/v1/auth/send-verify-code`、`POST /api/v1/auth/register` |
| 找回密码弹层 | `#sheet-forgot` | `POST /api/v1/auth/forgot-password` |
| 首页（余额 / 今日用量 / 趋势 / 公告） | `#tab-home` | `GET /api/v1/user/profile`、`GET /api/v1/usage/dashboard/stats`、`GET /api/v1/announcements` |
| 密钥页（搜索 / 筛选 / 左滑 / 复制 / 测连通） | `#tab-keys` | `GET /api/v1/keys`、`PUT /api/v1/keys/:id`、`DELETE /api/v1/keys/:id` |
| 密钥模型连通性测试 Sheet | `#sheet-key-test` | `POST /v1/chat/completions`（OpenAI 协议）、`POST /v1/messages`（Anthropic 协议） |
| 新建 / 编辑密钥 Sheet | `#sheet-key-form` | `POST /api/v1/keys`、`PUT /api/v1/keys/:id`、`GET /api/v1/groups/available` |
| 用量页（趋势 / 模型占比 / 调用日志） | `#tab-usage` | `GET /api/v1/usage/dashboard/snapshot-v2`、`GET /api/v1/usage` |
| 账单与兑换页（流水 / 三态兑换 / 套餐） | `#tab-billing` | `POST /api/v1/redeem`、`GET /api/v1/redeem/history`、`GET /api/v1/payment/orders/my` |
| 快捷充值 Sheet | `#sheet-recharge` | `GET /api/v1/payment/checkout-info`、`POST /api/v1/payment/orders` |
| 我的页（资料 / 主题 / 接入 / 余额预警 / 联调） | `#tab-profile` | `PUT /api/v1/user`、`PUT /api/v1/user/password` |
