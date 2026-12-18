# 移动端动效总规范 · motion.md（轮 6）

> 适用范围：sub2api 移动端改版全部界面。参考实现见 `design/mockup-home.html` / `mockup-keys.html` / `mockup-redeem-billing.html`（轮 3-5）。
> 总基调：**莫兰迪的克制** —— 动效只做「反馈、引导、状态」三件事；全场唯一庆祝动效是兑换成功彩带（调皮时刻，见轮 5）。

---

## 1. 全局规则

1. **默认档位**：一切交互动效 **150–250ms + ease-out**（`--ac-dur-fast` / `--ac-dur-base` + `--ac-ease-out`）。没有理由不落在档位内时，不许自造时长。
2. **弹簧缓动仅两处**：`cubic-bezier(.34,1.56,.64,1)` 只允许出现在 ① 按压回弹的释放段 ② 兑换成功徽章弹出。其余场合禁止过冲。
3. **属性白名单**：只动画 `transform / opacity / box-shadow（呼吸灯专用）/ color·background（主题过渡）`，禁止动画 `width/height/top/left` 与触发回流的属性。
4. **循环动画预算**：同屏至多 2 个无限循环动画（如状态灯 + 骨架屏），且必须可被 `prefers-reduced-motion` 关闭。
5. **数据叙事例外**：数字滚动（600–900ms）与环境/等待类循环（1.2–3.6s）不受 150–250ms 限制，但须在下表登记。

## 2. 动效 Token 对应（design/tokens.css）

| Token | 值 | 用途 |
|---|---|---|
| `--ac-dur-fast` | `150ms` | 按压、图标/态切换、chip 选中 |
| `--ac-dur-base` | `250ms` | 入场、Toast、Sheet、主题过渡、滑动吸附 |
| `--ac-ease-out` | `cubic-bezier(.2,0,0,1)` | 全部默认交互动效 |
| `--ac-ease-sheet` | `cubic-bezier(.32,.72,0,1)` | Bottom Sheet 上滑/回弹（降速出屏感） |
| `--ac-press-scale` | `0.97` | 按压缩放目标（tokens/design-system/三份 mockup 统一值） |

> 未入 token 的点值（呼吸灯周期、彩带时长等）属「点值例外」，登记于下表「时长」列，供实现时直接抄写；不入 token 的理由：均为单点位环境/叙事动画，无复用需求。

## 3. 微动效点位表

### 3.1 核心六点位（本轮指定）

| # | 点位 | 触发 | 时长 | 缓动 | 目标属性 | 说明 |
|---|---|---|---|---|---|---|
| A1 | 余额数字滚动 | 页面加载 / 手动刷新 / 兑换到账 / 完成跳转账单 | 900ms（刷新 600ms；兑换到账与跳转 800ms；统计卡数字 600ms 同理） | easeOutCubic（JS `1-(1-p)^3`） | `textContent`（JS rAF 逐帧插值） | 铃钱金 `--ac-accent`；`font-variant-numeric: tabular-nums` 防抖动；终值 `toLocaleString` 格式 |
| A2 | 按压回弹 | `pointerdown`（进入 `:active`） | 按下 150ms；释放 150ms（仅将缓动切换为弹簧 `cubic-bezier(.34,1.56,.64,1)`，实现回弹过冲） | 按下 `--ac-ease-out`；释放弹簧 | `transform: scale(.97)` → `scale(1)` | 全部可点元素（`.press`）；触屏上替代 hover 的唯一反馈；不可与 tap-highlight 叠加 |
| A3 | 状态灯呼吸 | 列表挂载后常驻 | 正常 2.4s / 即将到期 1.2s / 已过期 3.6s，infinite | `--ac-ease-out` | `box-shadow` 扩散（0→6-7px 同色透明环）；过期态为 `opacity` 明暗 | 周期映射语义：越紧急越快；已过期最慢且变灰；离屏/列表过滤隐藏时随节点卸载停止 |
| A4 | 复制密钥 Toast + 按钮态 | 点击复制按钮 | Toast 入场 250ms；自动消失 1800ms 后收起；按钮脉冲 300ms；图标态瞬时 | 入场 `--ac-ease-out`（translateY -12→0 + opacity） | Toast: `transform+opacity`；按钮: `transform: scale(.92)` 脉冲 + 背景切 success-soft | 真机触发 `navigator.vibrate(10)`；无 API 环境以脉冲+Toast 视觉补偿；成功态保持 1.6s 后复原 |
| A5 | 兑换成功（全场唯一调皮时刻） | 校验中 950ms 后进入成功态 | 徽章弹出 450ms（延迟 0）；打勾描边 350ms 延迟 180ms；彩带 950–1400ms 随机；震动 `[12,40,18]` | 弹出用弹簧（唯一第二处）；描边 `--ac-ease-out`；彩带 `--ac-ease-out` + 重力两段关键帧 | 徽章 `transform: scale(.4→1)+opacity`；描边 `stroke-dashoffset`（`pathLength=1`）；彩带 `transform+opacity`（WAAPI，30 粒，播完即 `remove()`） | 彩带容器 1.7s 后清空，一次性；颜色仅取 primary/success/warning/cream，不得引入新色相 |
| A6 | 骨架屏 | 数据加载中占位 | 1.6–2s infinite | ease-in-out | `opacity`（.55↔1）脉冲，`--ac-surface` 上的 `--ac-border` 色块 | 数据到达后骨架整体 250ms 淡出替换为内容（`--ac-ease-out`）；骨架块结构需与真实内容同构（高度/栅格一致），禁止通用横条。**规范预留：三份 mockup 未演示（无加载等待场景），实现阶段落地** |

### 3.2 已在轮 3-5 稿中使用的其余点位（一并登记）

| # | 点位 | 触发 | 时长/缓动 | 目标属性 |
|---|---|---|---|---|
| B1 | 卡片入场 reveal | 视图进入/分段切换 | 250ms `--ac-ease-out`；同级错峰 30–60ms | `translateY(10px)→0` + opacity |
| B2 | Bottom Sheet 上滑 | 呼出面板 | 250ms `--ac-ease-sheet`（规范预留：mockup 未演示，实现阶段落地） | `translateY(100%)→0` |
| B3 | 列表左滑操作 | 拖拽释放吸附 | 250ms `--ac-ease-out`（拖拽中 transition 关闭跟随手指） | `transform: translateX`（动作区 256px） |
| B4 | 主题切换过渡 | 点亮/暗按钮 | 250ms `--ac-ease-out` | `background-color / color / border-color`（全局 `*` 过渡；SVG 图表与彩带需 JS 按主题重取色） |
| B5 | 刷新图标旋转 / 校验 spinner | 点击刷新 / 兑换校验中 | 刷新 600ms `--ac-ease-out` 单圈；spinner 0.7s linear infinite | `rotate(360deg)`；spinner 为 border 旋转（信息类，reduce 下保留） |
| B6 | 趋势图重绘 | 切换时间 chips | 无过渡，直接重绘（数据变更以结果呈现） | SVG path 替换 |
| B7 | 分段/筛选 chip 选中 | 点击 | 250ms `--ac-ease-out`（背景色经 `.press` 全局过渡实现） | `background-color`（sunken ↔ primary-soft） |

## 4. `prefers-reduced-motion` 降级方案

判定：CSS 侧 `@media (prefers-reduced-motion: reduce)`，JS 侧 `window.matchMedia('(prefers-reduced-motion: reduce)').matches`（两处都要做，轮 3-5 稿已实现，作为范式）。

分级原则 —— **交互反馈降级保留（换即时呈现），叙事/庆祝/环境动画直接移除**：

| 类别 | 点位 | 降级行为 |
|---|---|---|
| 叙事类 | A1 数字滚动 | 跳过插值，直接渲染终值（含 `toLocaleString` 格式化） |
| 庆祝类 | A5 彩带 | 完全跳过（`confetti()` 入口直接 return），保留静态打勾徽章 + Toast + 震动 |
| 环境类 | A3 呼吸灯、A6 骨架屏脉冲 | `animation: none`；呼吸灯退化为静态色点（颜色语义保留），骨架屏退化为静态占位色块（加载语义由出现/消失表达） |
| 入场类 | B1 reveal、B2 sheet、B4 主题过渡 | `animation/transition-duration: 1ms`（保留状态变化可感知，去除位移过程） |
| 交互反馈类 | A2 按压回弹、A4 按钮脉冲 | 保留缩放但压缩至 1ms（等价瞬时色变/态变）；Toast 保留（信息载体，仅去滑入位移）；震动按系统设置自然关闭 |
| 等待类 | spinner（B5） | 保留旋转（指示「正在进行」属信息而非装饰）；旁注文字同步显示 |

CSS 范式（来自 mockups，可直接抄）：

```css
@media (prefers-reduced-motion: reduce) {
  .reveal { animation: none; }
  .lamp   { animation: none !important; }
}
```

JS 范式：`countUp()` 与 `confetti()` 入口处 matchMedia 短路；WAAPI 动画不得使用 `fill: forwards` 之外的循环。

## 5. 验收清单（实现阶段逐条核对）

- [ ] 所有交互动效时长 ∈ {150ms, 250ms}，缓动 ∈ {ease-out, sheet, spring×2 白名单}
- [ ] 同屏无限循环动画 ≤ 2，且均受 reduced-motion 控制
- [ ] 数字滚动容器均声明 `tabular-nums`
- [ ] 彩带仅存在于兑换成功一处，且 1.7s 内 DOM 清空
- [ ] 按压回弹作用于全部可点元素，无 hover 依赖
- [ ] 骨架屏结构与真实内容同构
- [ ] 每个动效在 reduce 模式下的行为符合 §4 分级表
