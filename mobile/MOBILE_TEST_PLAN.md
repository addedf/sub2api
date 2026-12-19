# Sub2API 移动端（`mobile/`）自动化验收测试执行手册

> **面向对象**：操控本机浏览器 / 终端执行端到端验收的自动化 Bot（或测试人员）
> **测试目标**：验证 Sub2API 移动端（Vue 3 + Vant 4 暖阳轻快版）的全页面渲染、交互流程、微动效反馈、精简边界约束及真实后端 API 联调。
> **分支与目录**：`/Users/ricardo/Documents/A-project/transferStation/sub2api/mobile`（分支 `feat/mobile-ui`）

---

## 0. 测试环境与执行约束（Bot 必读）

### 0.1 服务地址与默认账号
| 项目 | 值 |
|---|---|
| 后端服务启动脚本 | `/Users/ricardo/Documents/A-project/transferStation/local-run/start.sh` |
| 后端地址 | `http://127.0.0.1:18080` |
| 移动端启动命令 | `cd /Users/ricardo/Documents/A-project/transferStation/sub2api/mobile && pnpm dev` |
| 移动端访问地址 | `http://localhost:5174`（已代理 `/api` 与 `/v1` 至 `127.0.0.1:18080`） |
| 本地测试账号（管理员） | 邮箱：`admin@sub2api.local` / 密码：`Admin123456!` |
| 推荐测试视口 | **390 × 844**（iPhone 14 Pro 移动端仿真，DPR 2 或 3，开启 Touch 仿真） |

### 0.2 Bot 执行铁律
1. **全程监听 Console 与 Network**：记录所有 `console.error`、`pageerror` 与非预期 `HTTP >= 400` 响应（注明预期会触发 4xx 的负向用例除外）。
2. **禁止破坏原有数据**：新建的测试 API Key 统一以 `[BOT-TEST]` 开头，测试结束后在 M4-6 用例中将其删除；**禁止修改默认账号的真实登录密码**（M7-4 仅测前端校验或取消提交）。
3. **每模块留存证据**：每个模块至少截图 1 张，任何断言失败须立即截图 + 记录 Console 错误 + 记录对应接口的 Request/Response 摘要。

---

## 1. M0 · 环境启动与基础健康检查

| 用例编号 | 操作步骤 | 预期结果（Pass 判定） |
|---|---|---|
| **M0-1** | 执行 `curl -s http://127.0.0.1:18080/api/v1/settings/public` | 返回 HTTP `200` 且 JSON 包含 `"code":0`；记录 `registration_enabled`、`email_verify_enabled`、`payment_enabled` 的布尔值供后续分支用例使用 |
| **M0-2** | 确认 `http://localhost:5174` 可访问；若未启动则后台运行 `pnpm dev` | 页面返回 HTTP `200`，自动重定向至 `/login`（前提：清除了 `localStorage`） |
| **M0-3** | 将浏览器视口设为 `390×844`，执行 `document.documentElement.scrollWidth <= window.innerWidth` | 返回 `true`（无横向溢出滚动条）；Console 中**无** `apple-mobile-web-app-capable is deprecated` 警告，无未捕获异常 |

---

## 2. M1 · 认证流（登录 / 注册 / 找回密码 / 精简边界核验）

> 前置：执行 `localStorage.clear(); sessionStorage.clear()` 后刷新 `http://localhost:5174/login`。

| 用例编号 | 操作步骤 | 预期结果（Pass 判定） |
|---|---|---|
| **M1-1** | **登录页精简边界强校验**：检查 `/login` 页面全部 DOM 文案与按钮 | **必须不存在**以下元素：`欢迎回到 Sub2API` 渐变品牌头卡、`Passkey` / `通行密钥` 按钮、`LinuxDo`、`GitHub` 按钮。`google_oauth_enabled` 为真时显示「使用 Google 登录」，否则隐藏。**必须存在**：邮箱输入框 `#login-email`、密码输入框 `#login-pwd`、主登录按钮、`微信扫码登录` 按钮、`立即免费注册` 入口 |
| **M1-2** | 密码显隐与空值拦截：输入错误密码 `WrongPass123` + 邮箱 `admin@sub2api.local`，点击眼睛图标切换明文/密文后提交 | 眼睛图标可切换 `input[type=text/password]`；请求 `POST /api/v1/auth/login` 返回 401/400；顶部居中弹出暖色错误 Toast（包含「邮箱或密码不正确」中文提示），页面停留在 `/login` |
| **M1-3** | **注册页精简边界 + 开关联动校验**：点击「立即免费注册」进入 `/register` | **必须不存在**：顶部 `创建 Sub2API 账号` 渐变头卡、`邀请码` 输入框；网络发起 `GET /api/v1/settings/public`。<br>• 若 `registration_enabled === false`：页面顶部显示暖色「当前站点已关闭自助注册」提示卡片，提交按钮禁用且**不会**发出 403 请求。<br>• 若 `registration_enabled === true` 且 `email_verify_enabled === false`：不显示 `#reg-code` 验证码输入框，可直接用昵称+邮箱+8位密码注册。<br>• 若两者均为 `true`：显示 `#reg-code` 与「获取验证码」按钮（点击后进入 60s 倒计时） |
| **M1-4** | **找回密码弹层**：返回 `/login`，点击「忘记密码？」 | 底部上滑弹出 `ForgotPasswordSheet`（含 `#forgot-email`）；点击遮罩或关闭按钮平滑收起 |
| **M1-5** | **正常登录闭环**：在 `/login` 输入 `#login-email` = `admin@sub2api.local`，`#login-pwd` = `Admin123456!`，点击「登录进入工作台」 | `POST /api/v1/auth/login` 返回 `200` 且 `code === 0`；`localStorage.getItem('auth_token')` 非空；弹出绿色成功 Toast；路由跳转至 `/home` |
| **M1-G** | 从未登录的 `/keys` 点击「使用 Google 登录」。先取消授权，再分别验证新账号注册、已有账号再次登录和 Web 登录 | 取消后可返回登录。新账号仅在注册开放时设置独立密码，按需填写邀请码。已有账号在关闭注册后仍可进入原页面。回调不在地址栏留存令牌，手机与 Web 各自返回发起端。未启用 Google 时只测入口隐藏 |


---

## 3. M2 · 暖阳轻快主题与暗色模式

| 用例编号 | 操作步骤 | 预期结果（Pass 判定） |
|---|---|---|
| **M2-1** | 检查初始主题色：读取 `document.documentElement.dataset.accent` 与背景色 | 默认 `data-accent="coral"`，浅色画布底色为暖杏奶油 `#FFF8F3`（非旧版灰绿 `#EEF1EC`） |
| **M2-2** | 连续点击顶栏调色盘按钮 3 次 | `html[data-accent]` 依次在 `coral`（珊瑚暖橙）→ `pink`（樱花蜜粉）→ `blue`（晴空微风蓝）→ `coral` 之间切换，按钮/激活 Tab 主色实时联动，每次弹出主题切换 Toast |
| **M2-3** | 点击顶栏月亮图标切换暗色模式，然后刷新页面（F5） | `html` 挂上 `.dark` 类，底色切换为暖夜可可 `#1D1718`（非冷灰）；刷新页面后暗色状态与所选主色依然保持持久化；随后切回浅色 `coral` 便于后续截图 |

---

## 4. M3 · 首页（`/home`）

| 用例编号 | 操作步骤 | 预期结果（Pass 判定） |
|---|---|---|
| **M3-1** | 观察 `/home` 首屏渲染与接口请求 | 发起 `GET /api/v1/user/profile`、`GET /api/v1/usage/dashboard/stats`、`GET /api/v1/usage/dashboard/trend`、`GET /api/v1/announcements`（均 HTTP `200`）；余额主卡显示暖蜜琥珀金数字（`tabular-nums`）并完成滚动动画；2×2 统计卡完整显示在视口内 |
| **M3-2** | 点击余额卡右上角「刷新」图标 | 图标旋转，重新触发余额与统计接口请求，弹出刷新成功 Toast |
| **M3-3** | 点击「近 7 日调用趋势」中任意历史柱子 | 被点柱子高亮为暖色渐变，右上角胶囊标签同步更新为该日请求数与费用 |
| **M3-4** | 验证快捷跳转链路：<br>1) 点击「兑换码快速充值」卡片<br>2) 返回首页，点击「一键接入」<br>3) 关闭弹层，点击「立即充值」 | 1) 跳转至 `/billing` 并自动切到「兑换码」分段<br>2) 弹出 `ConnectHubSheet` 展示环境变量片段并可一键复制<br>3) 弹出 `RechargeSheet` 快捷充值面板，点击遮罩可关闭 |

---

## 5. M4 · 密钥管理与模型连通性测试（`/keys`，重点模块）

| 用例编号 | 操作步骤 | 预期结果（Pass 判定） |
|---|---|---|
| **M4-1** | 点击底部 Tab「密钥」进入 `/keys` | 触发 `GET /api/v1/keys`（`200`）；页面展示搜索框、「⚡ 测连通」、「+ 新建」、状态筛选 Chips（全部/正常/即将到期/已停用） |
| **M4-2** | **新建密钥**：点击「+ 新建」，在 `KeyFormSheet` 中填写 `#kf-name` = `[BOT-TEST] 移动端联调`，保留默认分组，点击保存 | 触发 `POST /api/v1/keys`（`200`）；弹层关闭，成功 Toast 提示；列表顶部立即出现 `[BOT-TEST] 移动端联调` 卡片，绿色呼吸状态灯 `.lamp-ok` 亮起 |
| **M4-3** | **搜索与复制反馈**：在 `input[placeholder="搜索名称 / sk-..."]` 输入 `BOT-TEST`，点击卡片右侧复制按钮 | 列表实时过滤出 `[BOT-TEST] 移动端联调`；点击复制后按钮短暂切换为成功态并弹出「已复制到剪贴板」Toast；清空搜索框恢复完整列表 |
| **M4-4** | **⚡ 模型连通性测试（核心功能）**：点击 `[BOT-TEST]` 卡片上的 **「⚡ 测试」** 按钮，打开 `KeyTestSheet` | 1) `#kt-key-select` 自动预选刚创建的 `[BOT-TEST]` 密钥。<br>2) 保持 **OpenAI (`/v1/chat/completions`)** 协议，勾选 1~2 个常用模型（如 `claude-sonnet-4-20250514`、`gpt-4o`），点击「⚡ 发送测试请求」。<br>3) Network 实际发出 `POST /v1/chat/completions`（带 `Authorization: Bearer sk-...`）。<br>4) 结果区逐条渲染状态徽章（HTTP 状态码 + 耗时 `ms`）与回复/错误详情（若本地未配上游渠道返回 `4xx/5xx`，页面**不得白屏崩溃**，必须以清晰红/橙色卡片展示后端真实报错信息）。<br>5) 切换至 **Anthropic (`/v1/messages`)** 协议，在 `#kt-custom` 输入 `claude-3-7-sonnet-latest` 再测一次，验证 Network 发出 `POST /v1/messages`（带 `x-api-key` 与 `anthropic-version`）。<br>6) 关闭弹层后，原密钥卡片上回写最新测试结果徽章（`✓ XXXms` 或 `✗ 受限`） |
| **M4-5** | **左滑操作 · 编辑与停用/启用**：将 `[BOT-TEST]` 卡片向左滑动（或模拟 pointer 拖拽 `-200px`），依次测试「编辑」与「停用 / 启用」 | 卡片平滑左滑露出操作区；编辑名称触发 `PUT /api/v1/keys/:id`（`200`）并即时刷新；停用后状态灯变灰且切回启用可恢复正常 |
| **M4-6** | **左滑操作 · 删除清理**：左滑 `[BOT-TEST]` 卡片点击「删除」并确认 | 触发 `DELETE /api/v1/keys/:id`（`200`）；测试密钥从列表移除，不遗留脏数据 |

---

## 6. M5 · 用量分析（`/usage`）

| 用例编号 | 操作步骤 | 预期结果（Pass 判定） |
|---|---|---|
| **M5-1** | 点击底部 Tab「用量」进入 `/usage` | 触发 `GET /api/v1/usage/dashboard/snapshot-v2` 与 `GET /api/v1/usage`（均 `200`）；展示总 Token、实际扣费、缓存/输入/输出占比条与模型消耗分布 |
| **M5-2** | 依次切换顶部时间 Chips：「今日」→「近 7 天」→「近 30 天」 | 每次切换触发新周期的 API 请求（带 `start_date`/`end_date`/`timezone`）；汇总数字、模型分布与下方调用日志平滑刷新（无数据时展示友好空状态，不报错） |

---

## 7. M6 · 账单 · 兑换码 · 在线充值（`/billing`）

| 用例编号 | 操作步骤 | 预期结果（Pass 判定） |
|---|---|---|
| **M6-1** | 点击底部 Tab「账单」进入 `/billing`（默认「账单流水」分段） | 展示当前可用余额、余额趋势 SVG 曲线、近 7 天/30 天/3 月筛选 Chips、本期入账/消耗汇总与收支明细；切换时间范围无 JS 报错 |
| **M6-2** | 切换至「兑换码」分段，在 `input[placeholder="请输入兑换码"]` 输入无效码 `INVALID-TEST-0000` 并点击「立即兑换」 | 先进入校验中状态，触发 `POST /api/v1/redeem`；返回错误后恢复输入态并弹出友好中文错误 Toast（「兑换码无效或已被使用」）；下方历史记录区域调用 `GET /api/v1/redeem/history` 正常渲染 |
| **M6-3** | *(可选：若有管理员生成的真实测试兑换码)* 输入有效兑换码并兑换 | 依次经历「输入 → 校验 Spinner → 弹簧打勾 + 暖色马卡龙彩带（约 1.7s 自动清场）」三态；全局余额同步上涨，点击「查看流水」后账单余额同步更新 |
| **M6-4** | 切换至「在线充值」分段 | 调用 `GET /api/v1/payment/checkout-info`；若 `payment_enabled === false`，友好提示站点暂未开启在线支付；若已开启，可点选金额挡位/自定义 `#custom-amt` 与支付渠道 |

---

## 8. M7 · 个人中心（`/profile`）与关闭邀请返利核验

| 用例编号 | 操作步骤 | 预期结果（Pass 判定） |
|---|---|---|
| **M7-1** | **关闭邀请返利强校验**：点击底部 Tab「我的」进入 `/profile`，检索整页文本与 DOM | **必须不存在**任何「邀请返利」「邀请好友」「邀请码」「划转余额」卡片或入口，且 Network **不**请求 `/api/v1/user/affiliate*` |
| **M7-2** | **外观切换与接入向导**：在「暖阳轻快主题色」区分别点选 🍊/🌸/🌤；点击「客户端一键接入」 | 主题色即时生效；`ConnectHubSheet` 正常弹出且复制按钮弹出成功 Toast |
| **M7-3** | **余额不足邮件预警切换**：点击「余额不足邮件预警」行切换开关，再切回原状态 | 触发 `PUT /api/v1/user`（`200`），右侧状态胶囊在「开启 / 关闭」间切换并保存 |
| **M7-4** | **修改密码弹层校验（不改真密码）**：打开修改密码 Sheet，输入不一致的新密码 `#new-pwd` 与 `#confirm-pwd` 并提交 | 前端拦截并弹出「两次输入的新密码不一致」提示，**不**发送修改密码请求；随后关闭弹层 |
| **M7-5** | **退出登录与路由守卫闭环**：点击「退出登录」并确认 | 触发 `POST /api/v1/auth/logout`；清空 `localStorage.auth_token`；跳转回 `/login`；手动访问 `http://localhost:5174/home` 被守卫拦截重定向回 `/login?redirect=%2Fhome` |

---

## 9. M8 · 移动端人体工学与无障碍快速抽检（JS 控制台脚本）

Bot 可在任意已登录页面执行以下脚本，一键校验移动端触控、防 iOS 缩放与布局溢出：

```js
(() => {
  const overflowX = document.documentElement.scrollWidth > window.innerWidth;
  const smallInputs = [...document.querySelectorAll('input, select, textarea')]
    .filter(el => el.offsetParent !== null && parseFloat(getComputedStyle(el).fontSize) < 16)
    .map(el => ({ id: el.id, placeholder: el.placeholder, fontSize: getComputedStyle(el).fontSize }));
  const smallBtns = [...document.querySelectorAll('button.btn, nav.tabbar .tab')]
    .filter(el => el.offsetParent !== null && el.getBoundingClientRect().height < 36)
    .map(el => ({ text: el.textContent?.trim(), h: Math.round(el.getBoundingClientRect().height) }));
  return { overflowX, smallInputs, smallBtns };
})();
```

**Pass 判定**：`overflowX === false`、`smallInputs.length === 0`（普通表单输入框均 ≥ 16px）、`smallBtns.length === 0`。

---

## 10. Bot 测试报告输出模板

测试完成后，请 Bot 按如下格式汇总结果：

```markdown
### Sub2API 移动端验收测试报告
- 测试时间：YYYY-MM-DD HH:mm
- 视口与环境：390×844 / Chrome / 后端 127.0.0.1:18080 / 前端 localhost:5174
- 后端开关快照：registration_enabled=___, email_verify_enabled=___, payment_enabled=___
- 总计用例：XX 项 | 通过：XX | 失败：XX | 跳过：XX

| 模块 | 状态 | 关键观察 / 失败详情（附接口状态码与截图路径） |
|---|---|---|
| M0 环境与健康检查 | PASS / FAIL | |
| M1 认证流与精简边界 | PASS / FAIL | |
| M2 暖阳配色与暗色 | PASS / FAIL | |
| M3 首页 | PASS / FAIL | |
| M4 密钥与⚡模型连通测试 | PASS / FAIL | |
| M5 用量分析 | PASS / FAIL | |
| M6 账单 / 兑换 / 充值 | PASS / FAIL | |
| M7 个人中心与关闭返利 | PASS / FAIL | |
| M8 移动端人体工学抽检 | PASS / FAIL | |

#### 发现问题清单（按 P0/P1/P2 分级）
1. [P0/P1/P2] 现象 + 复现步骤 + 接口返回/Console 报错
```


### OpenCode Go 号源补测

使用单独的本机测试分组和两把 `[BOT-TEST]` 密钥。移动端建钥填写数字额度、有效天数，检查「新建」按钮与测试指令框均在 390 × 844 视口内。Web 端在「其他」厂商下选择该分组。分别调用 `/v1/chat/completions` 和 `/v1/messages`，检查模型回复正文、用量记录和实际分组。仅收到 200、空文本或纯思考内容均不得判成功。禁用后应拒绝请求，启用后可用。最后删除两把密钥。报告中只记录状态、模型、用量和脱敏截图。
