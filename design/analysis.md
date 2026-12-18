# 移动端 UI 改版 · 轮 1 现状盘点

> 范围：`sub2api/frontend/src/views/`（重点 `user/`）与 `frontend/src/styles/`、`style.css`、`tailwind.config.js`、`theme/palettes.ts`、`components/layout/`。
> 本文件为设计阶段分析产物，不涉及任何 `src/` 代码改动。

---

## ① 现有页面清单与功能

### 公共 / 认证（views/ 根 + auth/）
| 页面 | 路由 | 功能 |
|---|---|---|
| HomeView | `/home` | 落地页 |
| LoginView / RegisterView | `/login` `/register` | 登录 / 注册（含验证码） |
| ForgotPasswordView / ResetPasswordView / EmailVerifyView | `/forgot-password` 等 | 找回密码、重置、邮箱验证 |
| OAuthCallbackView 及 LinuxDo/QQ/WeChat/DingTalk/OIDC 回调 ×7 | `/auth/*/callback` | 第三方登录回调 |
| WechatPaymentCallbackView、QQBotTransferView、QQBotBindView、MCPOAuthAuthorizeView | — | 微信支付回调、QQ Bot 转移/绑定、MCP 授权 |
| ModelPlazaView | `/model-plaza` | 模型广场（公开浏览） |
| KeyUsageView | `/key-usage` | Key 用量公开查询 |
| LegalDocumentView | `/legal/:id` | 法律文档 |
| NotFoundView | — | 404 |

### 用户端（views/user/，本次改版核心，39 个视图）
**主流程页面**
- **DashboardView** `/dashboard`：统计卡（余额/用量）+ 平台配额 + 快捷操作 + 昨日折扣排名 + 趋势/模型图表 + 最近用量
- **KeysView** `/keys`：API Key 管理（全部视图中最重，2635 行；表格 + 创建/编辑多步 modal + 批量操作）
- **UsageView / UsageEntryView** `/usage`：用量明细查询 + 图表（1053 行，双图表 grid lg:grid-cols-2）
- **BillingView** `/billing`：余额账单总览 + 充值/订阅入口（nav grid sm:grid-cols-2）
- **ProfileView** `/profile`：个人资料与安全设置
- **ConnectHubView** `/connect`：客户端接入向导

**支付/账务流（十余个独立页面）**
- PaymentView（渠道选择）、PaymentQRCodeView（扫码）、PaymentResultView（结果）
- 渠道专用页：StripePaymentView / StripePopupView、AirwallexPaymentView、BinancePaymentView、OKXPaymentView、CryptoPaymentView、CatfkRechargeView（卡密）
- SubscriptionsView + Purchase（订阅管理/购买）、UserOrdersView（订单）、UserCouponsView（优惠券）、RedeemView（兑换）、LotteryView（充值抽奖）

**生态/其他**
- AffiliateView（推广返利）、TeamsView / TeamWorkspaceView / TeamInviteAcceptView（团队）、SubsiteConsoleView（子站控制台）
- SupportTicketsView / SupportTicketDetailView（工单）、AvailableChannelsView（可用渠道）、ChannelStatusView V1/V2/V3（渠道状态三个版本并存）
- MCPView（MCP 设置）、VideoTasksView（视频任务）、BatchImageGuideView（批量图像指南）、PelicanShowcaseView、CustomPageView（自定义页）

### 管理端（views/admin/，约 90+ 视图，非本轮重点）
Dashboard / Channels / UpstreamChannels / Accounts / Users / Groups / Settings / ops 监控组件族 / orders 支付族 / affiliates 返利族 / QQBot 族等，均为桌面重型表格仪表盘。

### 布局骨架
- `AppLayout.vue`：侧边栏 + 顶栏 + `main p-4 md:p-6 lg:p-8`；非 admin 时挂 `customer-layout` class
- `AppSidebar.vue`（1366 行）：fixed w-64（可折叠 72px），移动端为 `-translate-x-full` 抽屉 + 黑色遮罩；用户侧导航按权限过滤分组（customer-section-toggle 可折叠）
- `AppHeader.vue`（451 行）：移动端仅保留汉堡 + 标题 + 头像；文档/模型广场/余额等入口在 sm/lg 断点隐藏，余额塞进头像下拉
- `TablePageLayout.vue`：表格页骨架，带 `mobile-mode` 开关（仅调整滚动行为）

---

## ② 现有视觉基调盘点

### 色板
- **底色（中性灰）**：light `bg-gray-50`、卡片 `bg-white`；dark `bg-dark-950` / `bg-dark-800`（dark 实际映射 slate 色阶）
- **主色（cyan/teal 青色系）**：Tailwind `primary` 映射 CSS 变量 `rgb(var(--c-primary-*))`，tailwind.config.js 内置 fallback = **teal**；站点主题默认 `theme_primary: 'teal'`（useSiteTheme.ts），运行时可在 18 个彩色 + 5 个中性盘中切换（palettes.ts，oklch）。即「灰底 + 青（cyan/teal）主色、变量化可换肤」
- **语义色**：success=emerald、danger=red、warning=amber、info=primary，固定不随主题变
- **品牌支付色**：Stripe `#635bff`、支付宝 `#00AEEF`、微信 `#2BB741`、Airwallex `#14171A`（自有 btn-stripe/btn-alipay/btn-wxpay/btn-airwallex）
- 暗色模式：`darkMode: 'class'`，全组件双写 light/dark

### 圆角
- 按钮/输入框/下拉/toast：`rounded-xl`（12px）；小按钮 `rounded-lg`；大按钮 `rounded-2xl`
- 卡片/模态：`rounded-2xl`（16px），且受全局变量 `--ui-radius` 控制：`.card { border-radius: calc(var(--ui-radius, .375rem) * 2) }`
- 徽章/进度条/开关：`rounded-full`；扩展档 `4xl: 2rem`

### 间距 / 尺寸
- 页面容器：`p-4 → md:p-6 → lg:p-8`；区块纵向 `space-y-6`；卡片内 `p-5/p-6`；grid 间隙 `gap-4`（统计卡）/ `gap-6`（图表）
- 侧边栏 `w-64`、顶栏 `h-16`；统计卡 4 列栅格 `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`
- 字体：system-ui 栈 + PingFang SC / Microsoft YaHei；页面标题 `text-2xl`，正文 `text-sm`
- 阴影：自定义 `card / card-hover / glass / glow` 体系；动效 200–300ms ease-out（fade/slide/scale），按钮 `active:scale-[0.98]`

### 样式组织
- 组件类全部集中在 `style.css` 的 `@layer components`（btn/badge/card/table/modal/sidebar/tabs/switch…）
- `styles/customer-mobile.css`（99 行）：**外部移植的移动端补丁**（源自 kiss-kedaya/sub2api 两个 commit），负责 44px 触控目标、16px 输入字号防 iOS 缩放、安全区 padding、dvh 修正
- `styles/` 其余：customer-workspace、teams、onboarding、announcement-markdown，均为局部功能样式

---

## ③ 移动端现状问题清单

| # | 问题 | 证据 |
|---|---|---|
| M1 | **桌面优先骨架**：导航核心是 fixed 侧边栏，移动端退化为抽屉 + 遮罩，无底部 TabBar；高频入口（Keys/Usage/Billing）手机上要点 汉堡→分组→项 至少 3 步 | AppSidebar.vue `-translate-x-full lg:translate-x-0` |
| M2 | **顶栏功能阉割式适配**：余额、文档、模型广场、新功能徽章在 sm/lg 断点直接 `hidden`，移动端功能入口不完整，余额藏进头像下拉 | AppHeader.vue `hidden sm:flex` / `lg:block` |
| M3 | **表格页靠横向滚动**：Keys/Usage/Orders/工单等核心页以桌面 `<table>` 为中心，移动端仅 `.table-wrapper { overflow-x: auto }`；`.mobile-data-table` 样式存在于 CSS 但核心页面未实际使用，无卡片化列表 | style.css L740-742；KeysView 2635 行 |
| M4 | **补丁式触控适配**：44px 触控目标、输入 16px 防缩放、safe-area、100dvh 全靠 customer-mobile.css 事后强制覆盖，选择器脆弱（依赖 `.customer-layout` / `.modal-content` 作用域），非体系化响应式 | customer-mobile.css 头部注释即自述为移植补丁 |
| M5 | **复杂 modal 在小屏局促**：Key 创建/编辑等长表单 modal 在手机上只有 `p-2 + 95dvh` + 内滚，多步表单无分步/全屏 sheet 模式 | style.css modal-overlay `p-2 sm:p-4` |
| M6 | **单列长滚动、信息密度低**：Dashboard 统计卡 1→2→4 列，移动端一屏只有 1 张卡；图表高度固定，小屏下阅读性差，图表区未做手势/降载 | DashboardView `grid-cols-1 sm:grid-cols-2 lg:grid-cols-4` |
| M7 | **支付动线未做移动优化**：十余个支付页靠路由跳转 + 二维码 + popup（StripePopup），手机上弹窗/扫码/回跳链路长且状态易丢失 | views/user/Payment* 族 |
| M8 | **导航层级深**：用户侧导航分组可折叠（customer-section-toggle），折叠态在移动抽屉里仍保留两级结构；ChannelStatus V1/V2/V3 等多版本页并存加重信息架构混乱 | AppSidebar.vue L182-214 |
| M9 | **断点策略不统一**：sm/md/lg 三档混用（顶栏 sm、侧边栏 lg、内容区 md），无统一移动断点规范与设计 token（--ui-radius 等变量无移动端差异化） | 各 layout 文件断点统计 |
| M10 | **桌面细节泄漏到移动端**：hover 态（card-hover、table row hover）、backdrop-blur 玻璃效果、glow 阴影在触屏上无意义且耗性能；Toast `right-4 top-4 min-w-[320px]` 在小屏可能溢出 | style.css 各 hover 定义、toast L513-521 |

### 小结（供下一轮定设计方向）
现状 = 「桌面后台型 UI + 事后的 CSS 补丁」。移动端改版的关键机会：底部 TabBar 信息架构、表格→卡片列表、modal→底部 sheet/全屏分步、统一移动断点与触控 token、支付流移动专线。视觉基调（灰底 + 青主色 + 2xl 圆角卡片）已有良好基础，可在移动端延续并轻量化。
