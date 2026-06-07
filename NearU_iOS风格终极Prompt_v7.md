# 友邻（NearU）智慧社区互助平台 — iOS风格静态SPA生成Prompt v7.0

> **生成前必读**：请先完整阅读本文档，检查理解所有交互闭环后再开始生成。
> 分两次生成：第一次只生成 `frontend.html`，第二次只生成 `backend.html`。

你是一名资深**产品经理 + iOS前端架构师 + 交互设计师 + 无障碍设计专家**。

---

## 零、已知漏洞清单（生成前逐条确认修复）

生成前请逐条确认以下问题已修复：

| # | 漏洞描述 | 修复方案 |
|---|---------|---------|
| 1 | 发布Tab点击后只显示两个入口卡片，没有实际表单 | Tab直接显示表单（默认展开"发布需求"表单） |
| 2 | SOS两步确认繁琐，老年人紧急状态下操作困难 | 长按1.5秒触发（进度条动画防误触），无需二次确认 |
| 3 | 志愿者视图没有"发布提供帮助"的入口 | 志愿者底部"发布"Tab显示发布表单（含发布帮助选项） |
| 4 | 居民确认完成后，志愿者端状态未同步 | 所有状态变更操作globalData，renderAll()全量刷新 |
| 5 | 需求详情"联系志愿者"按钮无实际功能 | 点击弹出Toast："已拨打 135****0101" |
| 6 | 后台"互助管理"与需求管理功能重复 | 互助管理专注HELP_OFFER：撮合需求方与供给方 |
| 7 | 角色切换时底部导航未联动 | 角色切换→重新渲染底部导航→重置到首页/任务Tab |
| 8 | 通知页跳转详情后没有返回路径 | 跳转详情时将notif加入pageStack，详情页返回到通知页 |
| 9 | 排行榜数据静态写死，操作后不更新 | 每次积分变动后调用recalcRankings()重新排序刷新 |
| 10 | 后台抽屉面板与主内容遮盖冲突 | 右侧固定面板（宽320px）+遮罩层 |
| 11 | iOS上position:fixed受输入法弹起影响 | 使用100dvh；输入框聚焦时隐藏Tab栏，失焦恢复 |
| 12 | 安卓WebView不支持-webkit-overflow-scrolling | 同时写overflow-y:scroll + overscroll-behavior:contain |
| 13 | 发布表单提交后无法再次发布 | 提交成功后500ms恢复按钮，清空表单 |
| 14 | 后台手动分配后，前台志愿者信息未显示 | 分配操作修改globalData.needs对应项，前台render刷新 |
| 15 | **【新增】SOS按钮被z-index或pointer-events遮挡无法点击** | SOS浮层z-index固定为999；SOS层仅对.sos-btn区域拦截事件，其余区域pointer-events:none；长按事件绑定在document层而非按钮自身，避免被覆盖层截断 |
| 16 | **【新增】后台操作（分配/结案/处理异常）未写回globalData** | 每个后台操作函数执行后必须：①更新globalData对应数据 ②调用saveState()持久化 ③后台当前页面局部rerender ④如涉及needs/offers/volunteers，同步标记前台数据已脏（dirtySections中推入相关section） |
| 17 | **【新增】所见即可点：页面上所有可交互元素必须有完整的事件响应** | 所有按钮/开关/标签/列表行在渲染时必须带data-action属性；渲染函数结束后调用validateInteractivity()扫描DOM，对缺少data-action或disabled状态但视觉上可点击的元素发出console.warn；演示路径中出现的每个按钮都必须有对应case分支 |
| 18 | **【新增】前台发布新需求后，后台需求管理列表未刷新** | globalData.needs变更后设置window.backendDirty=true；后台html轮询（setInterval 2s）检测并刷新列表 |
| 19 | **【新增】志愿者在线状态切换后，后台志愿者管理列表未同步** | 前台切换在线状态→更新globalData.volunteers→后台通过共享globalData感知变化（同文件）或通过localStorage消息通道（跨文件）通知后台刷新 |
| 20 | **【新增】老年人适配：所有浮层按钮（SOS/预约/接单）最小触控区域不低于60×60px** | 按钮实际渲染尺寸≥60px或用padding扩展触控区；SOS按钮72×72px；底部Tab每格高度≥56px（老年人版） |

---

## 一、设计系统（iOS风格）

### 1.1 iOS设计语言规范

```css
:root {
  /* iOS系统色 */
  --ios-blue:    #007AFF;
  --ios-green:   #34C759;
  --ios-red:     #FF3B30;
  --ios-orange:  #FF9500;
  --ios-yellow:  #FFCC00;
  --ios-purple:  #AF52DE;
  --ios-teal:    #5AC8FA;
  --ios-gray:    #8E8E93;
  --ios-gray2:   #AEAEB2;
  --ios-gray3:   #C7C7CC;
  --ios-gray4:   #D1D1D6;
  --ios-gray5:   #E5E5EA;
  --ios-gray6:   #F2F2F7;

  /* 语义色 */
  --bg-primary:    #FFFFFF;
  --bg-secondary:  #F2F2F7;
  --bg-tertiary:   #FFFFFF;
  --text-primary:  #000000;
  --text-secondary:#3C3C43;
  --text-tertiary: #3C3C4399;
  --text-link:     #007AFF;
  --separator:     rgba(60,60,67,0.29);

  /* 间距 */
  --space-xs: 4px;
  --space-sm: 8px;
  --space-md: 16px;
  --space-lg: 20px;
  --space-xl: 24px;

  /* 圆角 */
  --radius-sm:  8px;
  --radius-md:  12px;
  --radius-lg:  16px;
  --radius-xl:  20px;
  --radius-full:9999px;

  /* 动画速度 */
  --dur-fast:   0.2s;
  --dur-normal: 0.35s;
  --dur-slow:   0.5s;
  --ease-ios:   cubic-bezier(0.4, 0, 0.2, 1);
  --ease-spring:cubic-bezier(0.34, 1.56, 0.64, 1);

  /* 老年人字号基准 */
  --font-body:    18px;
  --font-title:   22px;
  --font-nav:     17px;
  --font-caption: 15px;
  --font-small:   13px;
}

@media (prefers-color-scheme: dark) {
  :root {
    --bg-primary:    #1C1C1E;
    --bg-secondary:  #000000;
    --bg-tertiary:   #2C2C2E;
    --text-primary:  #FFFFFF;
    --text-secondary:#EBEBF5CC;
    --ios-gray6:     #1C1C1E;
    --separator:     rgba(84,84,88,0.65);
  }
}
```

### 1.2 iOS组件规范

**导航栏**：高度44px，毛玻璃背景，标题17px居中，返回按钮蓝色，0.5px底部分割线。

**列表**：白色背景圆角16px，每行最小高度56px（老年人版），0.5px行间分割线。

**卡片**：白色背景，圆角16px，轻阴影 `0 2px 8px rgba(0,0,0,0.08)`，padding 16px。

**按钮规范**：
```
主按钮：背景#007AFF，圆角full，高度54px，字号18px，白色，active:opacity 0.7
次按钮：背景#F2F2F7，圆角full，蓝色文字
危险按钮：背景#FF3B30，白色文字
老年人触控区：所有可点击元素 min-height:56px，min-width:56px（或padding补足）
```

**iOS开关**：宽51px，高31px，spring弹性动画，绿色=开，灰色=关。

**底部标签栏**：高49px+safe-area，毛玻璃，每格min-height:56px（老年人），图标24px，文字12px。

**字体**：
```css
font-family: -apple-system, 'SF Pro Text', 'PingFang SC', 'Noto Sans CJK SC', sans-serif;
```

### 1.3 移动端适配

```html
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="theme-color" content="#F2F2F7">
```

```css
.app-container { height: 100dvh; }
@supports not (height: 100dvh) { .app-container { height: 100vh; } }

.scroll-view {
  overflow-y: scroll;
  -webkit-overflow-scrolling: touch;
  overscroll-behavior-y: contain;
}

* { -webkit-tap-highlight-color: transparent; }

@media (max-height: 500px) {
  .tab-bar { display: none; }
  .main-content { height: 100%; }
}
```

---

## 二、全局数据模型（前后台共用，单一数据源）

### 2.1 关键设计原则：单一数据源（SSOT）

```js
/**
 * ⚠️ 核心原则：globalData 是前后台唯一数据源
 *
 * 所有操作（前台居民操作、志愿者操作、后台管理员操作）
 * 都必须直接修改 globalData，然后调用对应的渲染刷新函数。
 *
 * 禁止在渲染函数中维护局部副本。
 * 禁止在HTML元素上存储业务状态（用data-id查globalData）。
 *
 * 每次修改 globalData 后的标准调用序列：
 * 1. 修改 globalData.xxx
 * 2. saveState()
 * 3. addLog(...)
 * 4. 视需要 addNotification(...)
 * 5. renderSection('affected_section') 或 renderAll()
 */
```

### 2.2 数据对象

```js
const globalData = {
  currentUserId: 'U001',
  currentRole: 'resident', // 'resident' | 'volunteer'

  users: [
    { id:'U001', name:'张阿姨', initials:'张', building:'3号楼', unit:'302室',
      phone:'13800000001', age:68, tags:['独居老人','行动不便'],
      points:120, helpReceived:5, publishCount:3 },
    { id:'U002', name:'王大爷', initials:'王', building:'5号楼', unit:'101室',
      phone:'13900000002', age:72, tags:['独居老人'],
      points:80, helpReceived:3, publishCount:2 },
    { id:'U003', name:'刘女士', initials:'刘', building:'2号楼', unit:'205室',
      phone:'13700000003', age:45, tags:[],
      points:200, helpReceived:12, publishCount:8 }
  ],

  volunteers: [
    { id:'V001', name:'李志愿', initials:'李', building:'1号楼', unit:'101室',
      phone:'13500000101', skills:['维修','水电'], online:true,
      completedCount:23, rating:4.9, points:450, joinDate:'2024-03-01' },
    { id:'V002', name:'陈帮帮', initials:'陈', building:'4号楼', unit:'302室',
      phone:'13600000302', skills:['陪伴','代办','买菜'], online:true,
      completedCount:15, rating:4.8, points:280, joinDate:'2024-06-15' },
    { id:'V003', name:'赵小勤', initials:'赵', building:'2号楼', unit:'401室',
      phone:'13700000401', skills:['代办','搬运'], online:false,
      completedCount:8, rating:4.7, points:150, joinDate:'2024-09-10' }
  ],

  staff: [
    { id:'S001', name:'吴社工', role:'supervisor', dept:'社区服务中心',
      phone:'18000000001', caseIds:['CASE001','CASE002'] },
    { id:'S002', name:'郑主任', role:'admin', dept:'社区管理办公室',
      phone:'18100000002', caseIds:[] }
  ],

  needs: [
    { id:'REQ001', category:'errand', urgent:false,
      title:'帮忙买菜送上门',
      desc:'需要购买蔬菜水果若干，送到3号楼302室，老人腿脚不便无法下楼。',
      residentId:'U001', volunteerId:'V002',
      status:'IN_PROGRESS',
      createdAt:Date.now() - 3600000,
      address:'3号楼302室', images:[], rating:null, completionImg:null },

    { id:'REQ002', category:'repair', urgent:false,
      title:'水龙头漏水需要维修',
      desc:'厨房水龙头持续滴水已两天，需要专业维修，工具自备。',
      residentId:'U002', volunteerId:'V001',
      status:'WAITING_CONFIRM',
      createdAt:Date.now() - 7200000,
      address:'5号楼101室', images:[], rating:null, completionImg:'已上传' },

    { id:'REQ003', category:'move', urgent:false,
      title:'搬运旧家具下楼',
      desc:'需将一张旧床和两把椅子从5楼搬至楼下，等候清运车辆，需要2-3人。',
      residentId:'U003', volunteerId:null,
      status:'PENDING_MATCH',
      createdAt:Date.now() - 1800000,
      address:'2号楼205室', images:[], rating:null, completionImg:null },

    { id:'REQ004', category:'companion', urgent:false,
      title:'陪同老人就医',
      desc:'后天上午9点需前往社区卫生服务中心复诊，需志愿者陪同。',
      residentId:'U001', volunteerId:'V002',
      status:'MATCHED',
      createdAt:Date.now() - 86400000,
      address:'社区卫生服务中心', images:[], rating:null, completionImg:null },

    { id:'REQ005', category:'emergency', urgent:true,
      title:'突感不适需要帮助',
      desc:'突感头晕，需要有人陪同就医或协助联系家属，请尽快响应。',
      residentId:'U002', volunteerId:null,
      status:'PENDING_MATCH',
      createdAt:Date.now() - 600000,
      address:'5号楼101室', images:[], rating:null, completionImg:null }
  ],

  offers: [
    { id:'OFR001', category:'repair',
      title:'免费上门维修水电',
      desc:'本人水电维修经验10年，周末可上门服务，不收费。',
      providerId:'V001', status:'AVAILABLE',
      createdAt:Date.now() - 172800000, bookedBy:null },
    { id:'OFR002', category:'errand',
      title:'每日代购买菜跑腿',
      desc:'每天下午可帮忙买菜、取快递，覆盖1-5号楼，微信告知清单即可。',
      providerId:'V002', status:'AVAILABLE',
      createdAt:Date.now() - 86400000, bookedBy:null }
  ],

  cases: [
    { id:'CASE001', title:'张阿姨独居关怀个案', residentId:'U001', staffId:'S001',
      status:'ACTIVE', openDate:'2024-12-01',
      desc:'独居老人长期关怀，定期探访，协助对接社区服务资源。',
      records:[
        { id:'R001', date:'2025-01-10', content:'上门探访，状态良好，购置了防滑垫', worker:'吴社工' },
        { id:'R002', date:'2025-01-05', content:'电话随访，提醒按时服药', worker:'吴社工' },
        { id:'R003', date:'2024-12-20', content:'协助申请低收入家庭补贴', worker:'吴社工' }
      ]},
    { id:'CASE002', title:'王大爷健康监护个案', residentId:'U002', staffId:'S001',
      status:'ACTIVE', openDate:'2025-01-08',
      desc:'老人近期健康状况下降，需定期监护并协调医疗资源。',
      records:[
        { id:'R004', date:'2025-01-14', content:'协助预约社区医生上门服务', worker:'吴社工' }
      ]}
  ],

  alerts: [
    { id:'ALT001', level:'urgent',
      title:'紧急需求超30分钟未匹配',
      desc:'王大爷「突感不适」REQ005发布超时，暂无志愿者接单。',
      relatedId:'REQ005', handled:false, handledNote:'', createdAt:Date.now()-600000 },
    { id:'ALT002', level:'warning',
      title:'张阿姨本周无服务记录',
      desc:'个案CASE001本周尚无服务记录，关怀可能缺失。',
      relatedId:'CASE001', handled:false, handledNote:'', createdAt:Date.now()-3600000 },
    { id:'ALT003', level:'info',
      title:'志愿者赵小勤已离线超7天',
      desc:'赵小勤自2025-01-08起未登录，请确认是否在职。',
      relatedId:'V003', handled:false, handledNote:'', createdAt:Date.now()-86400000 }
  ],

  notifications: [],
  logs: [],
  rankings: []
}
```

### 2.3 需求状态机（严格遵循，不可跳步）

```
普通需求（HELP_REQUEST）:
PENDING_MATCH
  → [系统/手动分配] → MATCHED
     → [志愿者接单] → ACCEPTED
        → [志愿者开始服务] → IN_PROGRESS
           → [志愿者提交凭证] → WAITING_CONFIRM
              → [居民确认] → COMPLETED（积分结算）
              → [超时48h未确认] → 自动COMPLETED
  → [居民取消] → CANCELLED（任何阶段）

紧急需求（urgent:true）:
  状态流同上，系统自动分配，1s延迟模拟后直接MATCHED

互助服务（HELP_OFFER）:
AVAILABLE → [居民预约] → BOOKED → [开始服务] → SERVING → [完成] → COMPLETED
```

### 2.4 状态显示映射

```js
const STATUS_MAP = {
  PENDING_MATCH:   { label:'待匹配', color:'#007AFF', bg:'#EBF4FF' },
  MATCHED:         { label:'已匹配', color:'#FF9500', bg:'#FFF4E0' },
  ACCEPTED:        { label:'已接受', color:'#AF52DE', bg:'#F5EEFF' },
  IN_PROGRESS:     { label:'进行中', color:'#FF9500', bg:'#FFF4E0' },
  WAITING_CONFIRM: { label:'待确认', color:'#34C759', bg:'#EDFFF4' },
  COMPLETED:       { label:'已完成', color:'#34C759', bg:'#EDFFF4' },
  CANCELLED:       { label:'已取消', color:'#8E8E93', bg:'#F2F2F7' },
  AVAILABLE:       { label:'可预约', color:'#34C759', bg:'#EDFFF4' },
  BOOKED:          { label:'已预约', color:'#FF9500', bg:'#FFF4E0' },
  SERVING:         { label:'服务中', color:'#007AFF', bg:'#EBF4FF' }
}
```

### 2.5 积分规则

```js
const POINTS = {
  COMPLETE_SERVICE: 10,
  RATING_GOOD:       5,
  RATING_NEUTRAL:    2,
  RATING_BAD:        0,
  PUBLISH_HELP:      3,
  SOS_RESPOND:      15
}
```

---

## 三、frontend.html 完整规格

### 3.1 应用容器

```html
<div id="app" class="app-container">
  <div id="status-bar" class="status-bar"></div>
  <div id="nav-bar" class="nav-bar"></div>
  <div id="main-content" class="main-content scroll-view"></div>
  <div id="tab-bar" class="tab-bar"></div>
  <!-- 全局覆盖层（z-index层级严格管理） -->
  <div id="modal-overlay" class="modal-overlay"></div>   <!-- z-index:100 -->
  <div id="sheet-container" class="sheet-container"></div> <!-- z-index:200 -->
  <div id="toast-container" class="toast-container"></div> <!-- z-index:500 -->
  <!-- SOS浮动按钮（独立层，不在main-content内，确保不被遮挡） -->
  <div id="sos-float" class="sos-float-wrapper"></div>   <!-- z-index:999 -->
</div>
```

**布局尺寸**：
```css
.app-container {
  max-width: 430px;
  margin: 0 auto;
  height: 100dvh;
  background: var(--ios-gray6);
  position: relative;
  overflow: hidden;
  box-shadow: 0 0 60px rgba(0,0,0,0.3);
}
.nav-bar {
  height: 44px;
  background: rgba(242,242,247,0.85);
  backdrop-filter: blur(20px) saturate(180%);
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  border-bottom: 0.5px solid var(--separator);
  position: sticky; top: 0; z-index: 10;
  display: flex; align-items: center;
}
.main-content {
  height: calc(100dvh - 44px - calc(49px + env(safe-area-inset-bottom)));
  overflow-y: scroll;
  -webkit-overflow-scrolling: touch;
  overscroll-behavior-y: contain;
  /* ⚠️ 禁止设置 overflow:hidden，会导致SOS按钮被截断 */
}
.tab-bar {
  height: calc(49px + env(safe-area-inset-bottom));
  padding-bottom: env(safe-area-inset-bottom);
  background: rgba(242,242,247,0.85);
  backdrop-filter: blur(20px) saturate(180%);
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  border-top: 0.5px solid var(--separator);
  display: flex;
  position: fixed; bottom: 0;
  left: 50%; transform: translateX(-50%);
  width: 100%; max-width: 430px;
  z-index: 10;
}
/* SOS浮层：独立于页面流，不受main-content overflow影响 */
.sos-float-wrapper {
  position: fixed;
  right: 20px;
  bottom: calc(49px + env(safe-area-inset-bottom) + 16px);
  z-index: 999;
  pointer-events: none; /* 容器本身不拦截事件 */
}
.sos-float-wrapper .sos-btn {
  pointer-events: auto; /* 只有按钮本身可点击 */
  width: 72px; height: 72px;
  border-radius: 50%;
  background: #FF3B30;
  color: white;
  display: flex; flex-direction: column;
  align-items: center; justify-content: center;
  box-shadow: 0 4px 16px rgba(255,59,48,0.5);
  -webkit-user-select: none; user-select: none;
  -webkit-touch-callout: none;
  cursor: pointer;
  animation: sos-breathe 2s ease-in-out infinite;
  position: relative; /* 进度条定位基准 */
}
```

### 3.2 Z-Index 层级规范（严格遵循）

```
1   - 普通内容
10  - 导航栏 / Tab栏
20  - 浮动卡片/悬停提示
50  - 页面内浮动元素（如分类筛选吸顶）
100 - Modal遮罩 + Modal主体
200 - 底部Sheet
300 - ActionSheet
500 - Toast（最高优先级，始终可见）
999 - SOS浮动按钮（必须高于所有覆盖层）

❌ 禁止：任何覆盖层设置 z-index > 999（否则遮挡SOS）
❌ 禁止：.app-container 或 .main-content 设置 overflow:hidden（截断fixed定位的SOS）
✅ 正确：所有modal/sheet/toast 的 z-index < 999
```

### 3.3 SOS一键紧急求助（老年人专用）

**核心原则**：老年人紧急状态下，一个动作触发，无需任何额外确认。

**SOS触发机制**（防误触 + 易操作双重设计）：
```js
/**
 * SOS按钮长按事件绑定策略：
 * 
 * ⚠️ 绑定在 document 级别（而非按钮元素），避免被覆盖层截断。
 * ⚠️ 通过 e.target.closest('.sos-btn') 判断是否为SOS按钮。
 * ⚠️ 必须同时处理 touch 和 mouse 事件（兼容移动端和桌面演示）。
 */

let sosTimer = null
let sosProgress = 0
let sosPressing = false

// touchstart / mousedown
function handleSOSPressStart(e) {
  const btn = e.target.closest('.sos-btn')
  if (!btn) return
  if (globalData.sosActive) return // 已触发中，忽略
  sosPressing = true
  sosProgress = 0
  btn.classList.add('sos-pressing')
  sosTimer = setInterval(() => {
    sosProgress += 100 / (1500 / 50)
    updateSOSProgress(sosProgress, btn)
    if (sosProgress >= 100) {
      clearInterval(sosTimer)
      sosPressing = false
      triggerSOS()
    }
  }, 50)
}

// touchend / mouseup / touchcancel
function handleSOSPressEnd(e) {
  if (!sosPressing) return
  sosPressing = false
  clearInterval(sosTimer)
  const btn = document.querySelector('.sos-btn')
  if (btn) btn.classList.remove('sos-pressing')
  if (sosProgress < 100) resetSOSProgress()
}

// 进度条：conic-gradient覆盖在按钮上
function updateSOSProgress(pct, btn) {
  btn.style.background = `conic-gradient(rgba(255,255,255,0.5) ${pct}%, #FF3B30 ${pct}%)`
}
function resetSOSProgress() {
  const btn = document.querySelector('.sos-btn')
  if (btn) btn.style.background = '#FF3B30'
}

// SOS 触发流程
function triggerSOS() {
  // 1. 红色全屏闪光
  const flash = document.createElement('div')
  flash.style.cssText = 'position:fixed;inset:0;background:#FF3B30;opacity:0;z-index:998;pointer-events:none;transition:opacity 0.15s'
  document.body.appendChild(flash)
  requestAnimationFrame(() => { flash.style.opacity = '0.25' })
  setTimeout(() => { flash.style.opacity = '0'; setTimeout(() => flash.remove(), 200) }, 300)

  // 2. 创建SOS需求记录
  const reqId = 'REQ_SOS_' + Date.now()
  const sosNeed = {
    id: reqId, category:'emergency', urgent:true,
    title:'紧急求助', desc:'用户按下SOS紧急求助按钮。',
    residentId: globalData.currentUserId, volunteerId: null,
    status:'PENDING_MATCH', createdAt:Date.now(),
    address: getCurrentUserAddress(), images:[], rating:null, completionImg:null
  }
  globalData.needs.unshift(sosNeed)
  globalData.sosActive = true
  globalData.sosReqId = reqId
  globalData.sosStartTs = Date.now()

  // 3. SOS按钮变为"已发出"状态
  renderSOSButton('sent')

  // 4. 启动倒计时（30s）
  startSOSCountdown(reqId)

  // 5. 持久化SOS状态
  localStorage.setItem('sos_state', JSON.stringify({ reqId, startTs:Date.now(), duration:30000 }))
  saveState()

  // 6. 通知
  addNotification(globalData.currentUserId, '🚨 紧急求助已发出', '正在为您匹配志愿者，请保持冷静', reqId)
  addLog('SOS触发', globalData.currentUserId, '发出紧急求助', reqId)

  // 7. 刷新首页列表（新卡片插入顶部，红色边框闪烁2次）
  renderSection('home')

  // 8. 3s后自动匹配在线志愿者
  setTimeout(() => autoMatchSOS(reqId), 3000)
}

function autoMatchSOS(reqId) {
  const onlineVols = globalData.volunteers.filter(v => v.online)
  if (!onlineVols.length) return
  const vol = onlineVols[0]
  const need = globalData.needs.find(n => n.id === reqId)
  if (!need || need.status !== 'PENDING_MATCH') return
  need.volunteerId = vol.id
  need.status = 'MATCHED'
  updatePoints(vol.id, POINTS.SOS_RESPOND, 'SOS紧急响应')
  addNotification(globalData.currentUserId, '✅ 已匹配志愿者', `${vol.name}正在赶来，请开门等候`, reqId)
  addLog('SOS匹配', vol.id, `系统匹配响应SOS需求`, reqId)
  saveState()
  renderSection('home')
  renderSOSButton('matched', vol.name)
}
```

**SOS按钮状态渲染**：
```js
function renderSOSButton(state, volName='') {
  const wrapper = document.getElementById('sos-float')
  if (!wrapper) return
  if (state === 'idle') {
    wrapper.innerHTML = `
      <button class="sos-btn no-select" aria-label="长按1.5秒触发紧急求助">
        <span class="sos-text">SOS</span>
        <span class="sos-sub">长按求助</span>
      </button>`
  } else if (state === 'sent') {
    wrapper.innerHTML = `
      <button class="sos-btn sos-sent no-select" style="background:#FF9500;animation:none">
        <span class="sos-text" style="font-size:22px">⏳</span>
        <span class="sos-sub">等待中</span>
      </button>
      <div class="sos-countdown-label" id="sos-countdown-text" 
           style="text-align:center;color:#FF3B30;font-size:13px;font-weight:600;margin-top:4px"></div>
      <div style="text-align:center;margin-top:4px">
        <button data-action="sos-cancel" 
                style="background:none;border:none;color:#FF3B30;font-size:13px;text-decoration:underline;padding:4px 8px;min-height:44px">
          取消求助
        </button>
      </div>`
  } else if (state === 'matched') {
    wrapper.innerHTML = `
      <button class="sos-btn no-select" 
              style="background:#34C759;animation:none;box-shadow:0 4px 16px rgba(52,199,89,0.5)">
        <span class="sos-text" style="font-size:22px">✅</span>
        <span class="sos-sub" style="font-size:9px">${volName}来了</span>
      </button>`
  }
}
```

**SOS状态恢复**（页面加载时）：
```js
function restoreSOSState() {
  const s = JSON.parse(localStorage.getItem('sos_state') || 'null')
  if (!s) return
  const remaining = s.duration - (Date.now() - s.startTs)
  const need = globalData.needs.find(n => n.id === s.reqId)
  if (!need) { localStorage.removeItem('sos_state'); return }
  globalData.sosActive = true
  globalData.sosReqId = s.reqId
  if (remaining > 0) {
    renderSOSButton('sent')
    resumeSOSCountdown(s.reqId, remaining)
  } else {
    if (need.volunteerId) renderSOSButton('matched', getVolName(need.volunteerId))
    else renderSOSButton('idle')
    localStorage.removeItem('sos_state')
  }
}
```

**SOS取消**（倒计时期间）：
```js
function cancelSOS(reqId) {
  // iOS ActionSheet
  showActionSheet({
    title: '确定取消紧急求助？',
    actions: [
      { label:'取消求助', style:'destructive', handler: () => {
        const need = globalData.needs.find(n => n.id === reqId)
        if (need) need.status = 'CANCELLED'
        globalData.sosActive = false
        localStorage.removeItem('sos_state')
        clearInterval(globalData.sosCountdownTimer)
        renderSOSButton('idle')
        renderSection('home')
        saveState()
        showToast('紧急求助已取消', 'info')
      }},
      { label:'继续等待', style:'cancel' }
    ]
  })
}
```

### 3.4 导航栏动态渲染

```js
function renderNavBar(config) {
  // config: { title, leftBtn:{text,action,id}, rightBtn:{text,action}, showLogo }
  const nav = document.getElementById('nav-bar')
  let leftHTML = ''
  let rightHTML = ''
  if (config.showLogo) {
    leftHTML = `<div style="display:flex;align-items:center;gap:8px;padding-left:16px">
      <div style="width:32px;height:32px;border-radius:50%;background:#1A3D6E;display:flex;align-items:center;justify-content:center;color:white;font-size:16px;font-weight:700">邻</div>
      <span style="font-size:17px;font-weight:600">友邻 NearU</span></div>`
    rightHTML = `<button data-action="toggle-role" 
      style="margin-right:12px;padding:4px 10px;border-radius:full;border:1px solid var(--ios-blue);color:var(--ios-blue);font-size:13px;background:transparent;min-height:32px;cursor:pointer">
      ${globalData.currentRole === 'resident' ? '居民' : '志愿者'} ⇄
    </button>`
  } else {
    if (config.leftBtn) {
      leftHTML = `<button data-action="${config.leftBtn.action}" 
        style="padding:0 16px;color:var(--ios-blue);font-size:17px;background:none;border:none;min-height:44px;min-width:60px;cursor:pointer">
        ← ${config.leftBtn.text || '返回'}
      </button>`
    }
    rightHTML = config.rightBtn ? `<button data-action="${config.rightBtn.action}"
      style="padding:0 16px;color:var(--ios-blue);font-size:17px;background:none;border:none;min-height:44px;cursor:pointer">
      ${config.rightBtn.text}
    </button>` : ''
  }
  nav.innerHTML = `
    <div style="flex:1">${leftHTML}</div>
    ${!config.showLogo ? `<div style="font-size:17px;font-weight:600;position:absolute;left:50%;transform:translateX(-50%)">${config.title||''}</div>` : ''}
    <div>${rightHTML}</div>`
}
```

### 3.5 底部标签栏

```js
const RESIDENT_TABS = [
  { id:'home',    icon:'🏠', label:'首页' },
  { id:'publish', icon:'➕', label:'发布' },
  { id:'notif',   icon:'🔔', label:'通知' },
  { id:'mine',    icon:'👤', label:'我的' }
]
const VOLUNTEER_TABS = [
  { id:'tasks',   icon:'📋', label:'任务' },
  { id:'publish', icon:'➕', label:'发布' },
  { id:'notif',   icon:'🔔', label:'通知' },
  { id:'mine',    icon:'👤', label:'我的' }
]

function renderTabBar(activeId) {
  const tabs = globalData.currentRole === 'resident' ? RESIDENT_TABS : VOLUNTEER_TABS
  const unread = getUnreadCount(globalData.currentUserId)
  document.getElementById('tab-bar').innerHTML = tabs.map(t => `
    <button data-action="nav" data-id="${t.id}"
      style="flex:1;border:none;background:none;display:flex;flex-direction:column;
             align-items:center;justify-content:center;min-height:49px;cursor:pointer;
             color:${t.id === activeId ? 'var(--ios-blue)' : 'var(--ios-gray)'};
             transition:transform 0.25s var(--ease-spring)">
      <div style="position:relative;display:inline-block">
        <span style="font-size:24px">${t.icon}</span>
        ${t.id==='notif' && unread > 0 ? `<span style="position:absolute;top:-4px;right:-8px;background:#FF3B30;color:white;border-radius:full;font-size:11px;min-width:18px;height:18px;display:flex;align-items:center;justify-content:center;font-weight:700">${unread}</span>` : ''}
      </div>
      <span style="font-size:12px;margin-top:2px">${t.label}</span>
    </button>`).join('')
}
```

### 3.6 首页（page-home）

**渲染函数结构**：
```js
function renderHome() {
  renderNavBar({ showLogo: true })
  renderTabBar('home')  // 居民
  const role = globalData.currentRole

  // 根据当前角色决定显示哪个视图
  if (role === 'resident') renderResidentHome()
  else renderVolunteerTasks()
}

function renderResidentHome() {
  const needs = globalData.needs
  const offers = globalData.offers

  // 关键：所有卡片的"查看详情"/"立即预约"按钮必须带data-action
  document.getElementById('main-content').innerHTML = `
    <!-- 分类筛选条 -->
    <div style="overflow-x:auto;white-space:nowrap;padding:12px 16px;scrollbar-width:none">
      ${['全部','🔧维修','📦搬运','💙陪伴','🛒代办','🆘紧急','💪互助'].map((c,i)=>
        `<button data-action="filter-category" data-val="${i===0?'all':['repair','move','companion','errand','emergency','offer'][i-1]}"
          style="display:inline-flex;align-items:center;height:36px;padding:0 16px;
                 border-radius:18px;border:none;margin-right:8px;font-size:15px;cursor:pointer;
                 ${i===0?'background:var(--ios-blue);color:white':'background:white;color:var(--ios-gray)'}">
          ${c}
        </button>`).join('')}
    </div>

    <!-- 紧急横幅（有urgent且PENDING_MATCH时显示） -->
    ${needs.filter(n=>n.urgent&&n.status==='PENDING_MATCH').length ? `
    <div data-action="go" data-id="${needs.find(n=>n.urgent&&n.status==='PENDING_MATCH').id}"
      style="margin:0 16px 12px;padding:14px 16px;border-radius:12px;
             background:linear-gradient(135deg,#FF3B30,#FF6B35);color:white;cursor:pointer;
             display:flex;align-items:center;justify-content:space-between">
      <span style="font-size:16px;font-weight:600">🚨 附近有紧急需求</span>
      <span style="font-size:15px;opacity:0.9">查看 →</span>
    </div>` : ''}

    <!-- 我的需求 -->
    <div style="padding:0 16px 8px">
      <div style="font-size:14px;color:var(--ios-gray);font-weight:600;padding:8px 4px">我的需求</div>
      ${needs.filter(n=>n.residentId===globalData.currentUserId).map(n=>renderNeedCard(n)).join('')}
    </div>

    <!-- 社区需求 -->
    <div style="padding:0 16px 8px">
      <div style="font-size:14px;color:var(--ios-gray);font-weight:600;padding:8px 4px">社区需求</div>
      ${needs.filter(n=>n.residentId!==globalData.currentUserId).map(n=>renderNeedCard(n)).join('')}
    </div>

    <!-- 可预约服务 -->
    <div style="padding:0 16px 80px">
      <div style="font-size:14px;color:var(--ios-gray);font-weight:600;padding:8px 4px">可预约服务</div>
      ${offers.filter(o=>o.status==='AVAILABLE').map(o=>renderOfferCard(o)).join('')}
    </div>`
}

// 需求卡片（每个按钮必须有data-action）
function renderNeedCard(need) {
  const status = STATUS_MAP[need.status]
  const vol = need.volunteerId ? globalData.volunteers.find(v=>v.id===need.volunteerId) : null
  return `
    <div style="background:white;border-radius:16px;padding:16px;margin-bottom:12px;
                box-shadow:0 2px 8px rgba(0,0,0,0.08);
                ${need.urgent?'border-left:4px solid #FF3B30':''}" id="card-${need.id}">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8px">
        <div style="font-size:18px;font-weight:600;flex:1;margin-right:8px">${getCategoryIcon(need.category)} ${need.title}</div>
        <span style="background:${status.bg};color:${status.color};border-radius:999px;
               padding:3px 10px;font-size:13px;font-weight:600;white-space:nowrap">${status.label}</span>
      </div>
      <div style="font-size:15px;color:var(--ios-gray);margin-bottom:12px">
        ${getCategoryLabel(need.category)} · ${need.address} · ${timeAgo(need.createdAt)}
        ${vol ? `<br>${getResidentName(need.residentId)} · ${vol.name}服务中` : ''}
      </div>
      <!-- ⚠️ 按钮必须有data-action，且宽度足够老年人点击 -->
      <button data-action="go" data-id="${need.id}"
        style="width:100%;height:50px;background:var(--ios-blue);color:white;border:none;
               border-radius:999px;font-size:17px;font-weight:600;cursor:pointer">
        查看详情
      </button>
    </div>`
}

// 互助服务卡片
function renderOfferCard(offer) {
  const vol = globalData.volunteers.find(v=>v.id===offer.providerId)
  return `
    <div style="background:white;border-radius:16px;padding:16px;margin-bottom:12px;box-shadow:0 2px 8px rgba(0,0,0,0.08)">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <div style="font-size:18px;font-weight:600">${getCategoryIcon(offer.category)} ${offer.title}</div>
        <span style="background:#EDFFF4;color:#34C759;border-radius:999px;padding:3px 10px;font-size:13px;font-weight:600">可预约</span>
      </div>
      <div style="font-size:15px;color:var(--ios-gray);margin-bottom:12px">
        ${vol ? vol.name : ''} · ${vol ? vol.building : ''} · ${vol ? vol.skills.join('·') : ''}
      </div>
      <button data-action="book-offer" data-id="${offer.id}"
        style="width:100%;height:50px;background:var(--ios-green);color:white;border:none;
               border-radius:999px;font-size:17px;font-weight:600;cursor:pointer">
        立即预约
      </button>
    </div>`
}
```

### 3.7 发布页（page-publish）

⚠️ 点击底部"发布"Tab后直接显示表单，不需要额外点击。

```js
function renderPublish() {
  renderNavBar({ title:'发布', showLogo:false, leftBtn:null })
  renderTabBar('publish')

  const isVolunteer = globalData.currentRole === 'volunteer'
  // 默认选"我需要帮助"，志愿者则默认"我能帮忙"
  const defaultType = isVolunteer ? 'offer' : 'need'

  document.getElementById('main-content').innerHTML = `
    <!-- 类型切换（两个大按钮） -->
    <div style="display:flex;gap:12px;padding:16px">
      <button data-action="publish-type" data-val="need" id="btn-type-need"
        style="flex:1;height:52px;border-radius:12px;border:none;font-size:16px;font-weight:600;cursor:pointer;
               background:${defaultType==='need'?'var(--ios-blue)':'var(--ios-gray6)'};
               color:${defaultType==='need'?'white':'var(--text-secondary)'}">
        🙋 我需要帮助
      </button>
      <button data-action="publish-type" data-val="offer" id="btn-type-offer"
        style="flex:1;height:52px;border-radius:12px;border:none;font-size:16px;font-weight:600;cursor:pointer;
               background:${defaultType==='offer'?'var(--ios-blue)':'var(--ios-gray6)'};
               color:${defaultType==='offer'?'white':'var(--text-secondary)'}">
        💪 我能帮忙
      </button>
    </div>

    <!-- 表单区域 -->
    <div id="publish-form-area" style="padding:0 16px">
      ${defaultType==='need' ? renderNeedForm() : renderOfferForm()}
    </div>`
}

function renderNeedForm() {
  return `
    <div style="background:white;border-radius:16px;padding:16px;margin-bottom:12px">
      <div style="font-size:16px;font-weight:600;margin-bottom:10px;color:var(--text-secondary)">描述您的需求</div>
      <textarea id="need-desc" placeholder="请详细描述，例如：帮忙买菜，送到3号楼302室，腿脚不便无法下楼"
        style="width:100%;min-height:120px;border:1px solid var(--ios-gray5);border-radius:10px;
               padding:12px;font-size:18px;font-family:inherit;resize:none;box-sizing:border-box;
               outline:none;line-height:1.6"></textarea>
    </div>

    <!-- 类型选择（大图标网格） -->
    <div style="background:white;border-radius:16px;padding:16px;margin-bottom:12px">
      <div style="font-size:16px;font-weight:600;margin-bottom:12px;color:var(--text-secondary)">需求类型</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px" id="category-grid-need">
        ${[['repair','🔧','维修'],['move','📦','搬运'],['companion','💙','陪伴'],['errand','🛒','代办'],['emergency','🆘','紧急'],['other','🏠','其他']].map(([val,icon,label])=>`
          <button data-action="select-category" data-val="${val}"
            style="height:70px;border-radius:12px;border:2px solid var(--ios-gray5);
                   background:white;cursor:pointer;display:flex;flex-direction:column;
                   align-items:center;justify-content:center;gap:4px;transition:all 0.15s">
            <span style="font-size:28px">${icon}</span>
            <span style="font-size:16px;color:var(--text-secondary)">${label}</span>
          </button>`).join('')}
      </div>
    </div>

    <!-- 地址 -->
    <div style="background:white;border-radius:16px;margin-bottom:12px;overflow:hidden">
      <div style="display:flex;align-items:center;padding:16px;border-bottom:0.5px solid var(--separator)">
        <span style="font-size:18px;flex:1">📍 地址</span>
        <input id="need-address" value="${getCurrentUserAddress()}"
          style="text-align:right;border:none;font-size:18px;color:var(--text-secondary);
                 background:transparent;width:160px;outline:none">
        <span style="color:var(--ios-gray3);margin-left:4px">›</span>
      </div>
      <!-- 紧急开关 -->
      <div style="display:flex;align-items:center;padding:14px 16px">
        <span style="font-size:18px;flex:1">🚨 紧急需求</span>
        <div data-action="toggle-urgent" id="urgent-toggle"
          style="width:51px;height:31px;border-radius:15.5px;background:var(--ios-gray5);
                 position:relative;cursor:pointer;transition:background 0.2s;flex-shrink:0">
          <div id="urgent-dot" style="width:27px;height:27px;border-radius:50%;background:white;
               position:absolute;top:2px;left:2px;transition:transform 0.2s var(--ease-spring);
               box-shadow:0 1px 3px rgba(0,0,0,0.3)"></div>
        </div>
      </div>
    </div>

    <!-- 图片（可选） -->
    <div style="background:white;border-radius:16px;padding:16px;margin-bottom:12px">
      <div style="font-size:16px;font-weight:600;margin-bottom:10px;color:var(--text-secondary)">添加图片（可选）</div>
      <div style="display:flex;gap:10px;align-items:center" id="img-preview-area">
        <button data-action="add-img"
          style="width:64px;height:64px;border-radius:10px;border:2px dashed var(--ios-gray4);
                 background:none;cursor:pointer;font-size:24px;color:var(--ios-gray3)">+</button>
      </div>
    </div>

    <!-- 提交按钮 -->
    <button data-action="publish-submit" id="publish-btn"
      style="width:100%;height:54px;background:var(--ios-blue);color:white;border:none;
             border-radius:999px;font-size:18px;font-weight:600;cursor:pointer;margin-bottom:24px">
      发布需求
    </button>`
}

function renderOfferForm() {
  return `
    <div style="background:white;border-radius:16px;padding:16px;margin-bottom:12px">
      <div style="font-size:16px;font-weight:600;margin-bottom:10px;color:var(--text-secondary)">描述您能提供的帮助</div>
      <textarea id="offer-desc" placeholder="例如：我可以帮忙买菜、取快递，每天下午有空..."
        style="width:100%;min-height:120px;border:1px solid var(--ios-gray5);border-radius:10px;
               padding:12px;font-size:18px;font-family:inherit;resize:none;box-sizing:border-box;
               outline:none;line-height:1.6"></textarea>
    </div>

    <div style="background:white;border-radius:16px;padding:16px;margin-bottom:12px">
      <div style="font-size:16px;font-weight:600;margin-bottom:12px;color:var(--text-secondary)">服务类型</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px" id="category-grid-offer">
        ${[['repair','🔧','维修'],['move','📦','搬运'],['companion','💙','陪伴'],['errand','🛒','代办'],['other','💡','其他'],['multi','🌟','多项']].map(([val,icon,label])=>`
          <button data-action="select-offer-category" data-val="${val}"
            style="height:70px;border-radius:12px;border:2px solid var(--ios-gray5);
                   background:white;cursor:pointer;display:flex;flex-direction:column;
                   align-items:center;justify-content:center;gap:4px">
            <span style="font-size:28px">${icon}</span>
            <span style="font-size:16px;color:var(--text-secondary)">${label}</span>
          </button>`).join('')}
      </div>
    </div>

    <!-- 可服务时间 -->
    <div style="background:white;border-radius:16px;padding:16px;margin-bottom:12px">
      <div style="font-size:16px;font-weight:600;margin-bottom:12px;color:var(--text-secondary)">可服务时间</div>
      <div style="display:flex;flex-wrap:wrap;gap:8px">
        ${['工作日上午','工作日下午','周末上午','周末下午'].map(t=>`
          <button data-action="toggle-time-slot" data-val="${t}"
            style="padding:8px 16px;border-radius:999px;border:1.5px solid var(--ios-gray4);
                   background:white;font-size:15px;cursor:pointer;min-height:40px">
            ${t}
          </button>`).join('')}
      </div>
    </div>

    <button data-action="offer-submit" id="offer-btn"
      style="width:100%;height:54px;background:var(--ios-green);color:white;border:none;
             border-radius:999px;font-size:18px;font-weight:600;cursor:pointer;margin-bottom:24px">
      发布帮助服务
    </button>`
}

// 发布类型切换
function switchPublishType(type) {
  const formArea = document.getElementById('publish-form-area')
  if (!formArea) return
  formArea.style.opacity = '0'
  setTimeout(() => {
    formArea.innerHTML = type === 'need' ? renderNeedForm() : renderOfferForm()
    formArea.style.opacity = '1'
    formArea.style.transition = 'opacity 0.2s'
  }, 200)
  // 更新切换按钮样式
  const btnNeed = document.getElementById('btn-type-need')
  const btnOffer = document.getElementById('btn-type-offer')
  if (btnNeed && btnOffer) {
    if (type === 'need') {
      btnNeed.style.background = 'var(--ios-blue)'; btnNeed.style.color = 'white'
      btnOffer.style.background = 'var(--ios-gray6)'; btnOffer.style.color = 'var(--text-secondary)'
    } else {
      btnOffer.style.background = 'var(--ios-blue)'; btnOffer.style.color = 'white'
      btnNeed.style.background = 'var(--ios-gray6)'; btnNeed.style.color = 'var(--text-secondary)'
    }
  }
}
```

**提交流程**：
```js
function submitPublish() {
  const btn = document.getElementById('publish-btn')
  const desc = document.getElementById('need-desc')?.value?.trim()
  const categoryBtns = document.querySelectorAll('#category-grid-need button.selected')
  const category = categoryBtns.length ? categoryBtns[0].dataset.val : null

  // 校验
  if (!desc) { shakeElement('need-desc'); showToast('请填写需求描述', 'warning'); return }
  if (!category) { shakeElement('category-grid-need'); showToast('请选择需求类型', 'warning'); return }

  // 加载状态
  if (btn) { btn.disabled = true; btn.textContent = '⏳ AI智能分类中…' }

  setTimeout(() => {
    // 匹配推荐志愿者
    const matchedVols = globalData.volunteers.filter(v => v.online).slice(0, 2)
    openSheet('recommend-sheet', `
      <div style="padding:20px">
        <div style="font-size:18px;font-weight:700;margin-bottom:4px">AI已完成分类 ✓</div>
        <div style="font-size:15px;color:var(--ios-gray);margin-bottom:16px">
          类型：${getCategoryLabel(category)} · 匹配到 ${matchedVols.length} 位志愿者
        </div>
        ${matchedVols.map(v=>`
          <div data-action="select-vol" data-id="${v.id}"
            style="display:flex;align-items:center;padding:14px;border-radius:12px;margin-bottom:8px;
                   background:var(--ios-gray6);cursor:pointer;gap:12px">
            <div style="width:44px;height:44px;border-radius:50%;background:var(--ios-blue);
                 display:flex;align-items:center;justify-content:center;color:white;font-size:18px;font-weight:700">
              ${v.initials}
            </div>
            <div style="flex:1">
              <div style="font-size:17px;font-weight:600">${v.name}</div>
              <div style="font-size:14px;color:var(--ios-gray)">${v.skills.join('·')} · ★${v.rating} · 约100米</div>
            </div>
          </div>`).join('')}
        <button data-action="publish-confirm"
          data-desc="${encodeURIComponent(desc)}" data-category="${category}"
          style="width:100%;height:52px;background:var(--ios-blue);color:white;border:none;
                 border-radius:999px;font-size:18px;font-weight:600;cursor:pointer;margin-top:12px">
          确认发布
        </button>
        <button data-action="sheet-close" data-target="recommend-sheet"
          style="width:100%;height:48px;background:var(--ios-gray6);color:var(--text-secondary);
                 border:none;border-radius:999px;font-size:17px;cursor:pointer;margin-top:8px">
          取消
        </button>
      </div>`)
    // 恢复按钮
    if (btn) { btn.disabled = false; btn.textContent = '发布需求' }
  }, 1200)
}

function confirmPublish(desc, category) {
  const urgentToggle = document.getElementById('urgent-toggle')
  const urgent = urgentToggle?.dataset?.val === 'true'
  const address = document.getElementById('need-address')?.value || getCurrentUserAddress()
  const newNeed = {
    id: 'REQ_' + Date.now(),
    category, urgent, title: desc.substring(0, 20) + (desc.length > 20 ? '…' : ''),
    desc, residentId: globalData.currentUserId, volunteerId: null,
    status: 'PENDING_MATCH', createdAt: Date.now(),
    address, images:[], rating:null, completionImg:null
  }
  globalData.needs.unshift(newNeed)
  updatePoints(globalData.currentUserId, 0) // 触发积分记录
  addLog('发布需求', globalData.currentUserId, `发布"${newNeed.title}"`, newNeed.id)
  saveState()
  closeSheet('recommend-sheet')
  showToast('🎉 发布成功！', 'success')
  // 跳回首页，新卡片出现在顶部
  setTimeout(() => switchTab('home'), 500)
}
```

### 3.8 需求详情页（page-detail）

```js
function renderDetail(needId) {
  const need = globalData.needs.find(n => n.id === needId)
  if (!need) { navigateBack(); return }
  const resident = globalData.users.find(u => u.id === need.residentId)
  const vol = need.volunteerId ? globalData.volunteers.find(v => v.id === need.volunteerId) : null
  const isMyNeed = need.residentId === globalData.currentUserId
  const isVolunteer = globalData.currentRole === 'volunteer'

  renderNavBar({ title:'需求详情', leftBtn:{ text:'返回', action:'back' } })

  // 操作按钮区（根据status和角色动态生成，必须全覆盖所有状态）
  function getActionButtons() {
    const s = need.status
    if (isVolunteer) {
      if (s === 'PENDING_MATCH') return `<button data-action="accept-task" data-id="${needId}" class="btn-accept" style="width:100%;height:54px;background:var(--ios-blue);color:white;border:none;border-radius:999px;font-size:18px;font-weight:700;cursor:pointer;animation:heartbeat 1.2s ease-in-out infinite">📋 接单</button>`
      if (s === 'MATCHED' || s === 'ACCEPTED') return `
        <button data-action="start-service" data-id="${needId}" style="width:100%;height:54px;background:var(--ios-blue);color:white;border:none;border-radius:999px;font-size:18px;font-weight:600;cursor:pointer;margin-bottom:10px">▶ 开始服务</button>
        <button data-action="cancel-accept" data-id="${needId}" style="width:100%;height:50px;background:none;color:var(--ios-red);border:1.5px solid var(--ios-red);border-radius:999px;font-size:17px;cursor:pointer">放弃接单</button>`
      if (s === 'IN_PROGRESS') return `<button data-action="upload-proof" data-id="${needId}" style="width:100%;height:54px;background:var(--ios-blue);color:white;border:none;border-radius:999px;font-size:18px;font-weight:600;cursor:pointer">📷 上传完成凭证</button>`
      if (s === 'WAITING_CONFIRM') return `<button disabled style="width:100%;height:54px;background:var(--ios-gray5);color:var(--ios-gray);border:none;border-radius:999px;font-size:17px;cursor:not-allowed">⏳ 等待居民确认</button>`
      if (s === 'COMPLETED') return `<div style="text-align:center;padding:16px;color:var(--ios-green);font-size:18px;font-weight:600">✅ 服务已完成</div>`
    } else { // resident
      if (s === 'PENDING_MATCH') return `<button data-action="cancel-need" data-id="${needId}" style="width:100%;height:50px;background:none;color:var(--ios-red);border:1.5px solid var(--ios-red);border-radius:999px;font-size:17px;cursor:pointer">撤销需求</button>`
      if (s === 'MATCHED' || s === 'ACCEPTED' || s === 'IN_PROGRESS') return `
        <button data-action="contact-vol" data-id="${needId}" style="width:100%;height:54px;background:var(--ios-blue);color:white;border:none;border-radius:999px;font-size:18px;font-weight:600;cursor:pointer;margin-bottom:10px">📞 联系志愿者</button>
        <button data-action="cancel-need" data-id="${needId}" style="width:100%;height:50px;background:none;color:var(--ios-red);border:1.5px solid var(--ios-red);border-radius:999px;font-size:17px;cursor:pointer">撤销需求</button>`
      if (s === 'WAITING_CONFIRM') return `<button data-action="confirm-complete" data-id="${needId}" style="width:100%;height:60px;background:var(--ios-green);color:white;border:none;border-radius:999px;font-size:20px;font-weight:700;cursor:pointer">✅ 确认完成</button>`
      if (s === 'COMPLETED' && need.rating === null && isMyNeed) return `<button data-action="open-rate" data-id="${needId}" style="width:100%;height:54px;background:var(--ios-blue);color:white;border:none;border-radius:999px;font-size:18px;font-weight:600;cursor:pointer">😊 为Ta评分</button>`
      if (s === 'COMPLETED' && need.rating !== null) return `<div style="text-align:center;padding:16px;color:var(--ios-green);font-size:17px">已评价：${'😊😐😞'[need.rating]} ${['满意','一般','不满意'][need.rating]}</div>`
      if (s === 'CANCELLED') return `<div style="text-align:center;padding:16px;color:var(--ios-gray);font-size:17px">需求已取消</div>`
    }
    return ''
  }

  document.getElementById('main-content').innerHTML = `
    <div style="padding:16px">
      <!-- 状态进度条 -->
      <div style="background:white;border-radius:16px;padding:20px;margin-bottom:12px">
        ${renderProgressBar(need.status)}
      </div>
      <!-- 需求信息 -->
      <div style="background:white;border-radius:16px;padding:20px;margin-bottom:12px">
        <div style="font-size:22px;font-weight:700;margin-bottom:8px">
          ${getCategoryIcon(need.category)} ${need.title}
          ${need.urgent ? '<span style="background:#FF3B30;color:white;border-radius:6px;padding:2px 8px;font-size:13px;margin-left:8px">紧急</span>' : ''}
        </div>
        <div style="font-size:18px;line-height:1.8;color:var(--text-secondary)">${need.desc}</div>
      </div>
      <!-- 居民信息 -->
      <div style="background:white;border-radius:16px;padding:0;margin-bottom:12px;overflow:hidden">
        <div style="display:flex;align-items:center;padding:16px">
          <div style="width:44px;height:44px;border-radius:50%;background:#C4A35A;display:flex;align-items:center;justify-content:center;color:white;font-size:18px;font-weight:700;margin-right:12px">${resident?.initials||'?'}</div>
          <div style="flex:1">
            <div style="font-size:17px;font-weight:600">${resident?.name||'未知'}</div>
            <div style="font-size:15px;color:var(--ios-gray)">${resident?.building||''} ${resident?.unit||''}</div>
          </div>
        </div>
      </div>
      <!-- 志愿者信息（已匹配时显示） -->
      ${vol ? `
      <div style="background:white;border-radius:16px;padding:16px;margin-bottom:12px">
        <div style="display:flex;align-items:center">
          <div style="width:44px;height:44px;border-radius:50%;background:var(--ios-blue);display:flex;align-items:center;justify-content:center;color:white;font-size:18px;font-weight:700;margin-right:12px">${vol.initials}</div>
          <div style="flex:1">
            <div style="font-size:17px;font-weight:600">${vol.name}</div>
            <div style="font-size:15px;color:var(--ios-gray)">★${vol.rating} · ${vol.skills.join('·')}</div>
          </div>
          <button data-action="contact-vol" data-id="${needId}"
            style="padding:8px 16px;background:var(--ios-blue);color:white;border:none;border-radius:999px;font-size:15px;cursor:pointer;min-height:44px">
            联系
          </button>
        </div>
      </div>` : ''}
      <!-- 操作按钮区 -->
      <div style="margin-top:8px">${getActionButtons()}</div>
    </div>`
}
```

### 3.9 通知页（page-notif）

```js
function renderNotif() {
  renderNavBar({ title:'通知', leftBtn:null, rightBtn:{ text:'全部已读', action:'mark-all-read' } })
  renderTabBar('notif')
  const notifs = globalData.notifications.filter(n => n.userId === globalData.currentUserId)
  document.getElementById('main-content').innerHTML = `
    <div style="padding:16px">
      ${notifs.length === 0 ? '<div style="text-align:center;padding:60px 0;color:var(--ios-gray);font-size:17px">暂无通知</div>' :
        notifs.map(n => `
          <div data-action="notif-tap" data-id="${n.id}" data-related="${n.relatedId||''}"
            style="background:white;border-radius:16px;padding:16px;margin-bottom:10px;
                   display:flex;align-items:flex-start;gap:12px;cursor:pointer;
                   box-shadow:0 2px 6px rgba(0,0,0,0.06)">
            <div style="width:10px;height:10px;border-radius:50%;margin-top:6px;flex-shrink:0;
                 background:${n.read?'var(--ios-gray4)':'var(--ios-blue)'}"></div>
            <div style="flex:1">
              <div style="font-size:17px;font-weight:${n.read?'400':'600'};margin-bottom:4px">${n.title}</div>
              <div style="font-size:15px;color:var(--ios-gray);line-height:1.5">${n.body}</div>
              <div style="font-size:13px;color:var(--ios-gray3);margin-top:6px">${timeAgo(n.time)}</div>
            </div>
          </div>`).join('')}
    </div>`
}

// 通知点击处理
function handleNotifTap(notifId, relatedId) {
  const notif = globalData.notifications.find(n => n.id === notifId)
  if (notif) notif.read = true
  saveState()
  renderTabBar(currentTab) // 更新未读红点
  if (relatedId && globalData.needs.find(n => n.id === relatedId)) {
    pageStack.push('notif') // 记录返回路径
    navigateTo(relatedId)   // 跳转详情
  }
}
```

### 3.10 我的页（居民）

```js
function renderMineResident() {
  const user = globalData.users.find(u => u.id === globalData.currentUserId)
  renderNavBar({ title:'我的', leftBtn:null })
  renderTabBar('mine')
  document.getElementById('main-content').innerHTML = `
    <!-- 顶部个人卡片 -->
    <div style="margin:16px;border-radius:16px;overflow:hidden">
      <div style="background:linear-gradient(135deg,#1A3D6E,#007AFF);padding:24px;color:white">
        <div style="display:flex;align-items:center;gap:16px">
          <div style="width:60px;height:60px;border-radius:50%;background:rgba(255,255,255,0.2);
               display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700">
            ${user?.initials||'?'}
          </div>
          <div>
            <div style="font-size:22px;font-weight:700">${user?.name||'用户'}</div>
            <div style="font-size:15px;opacity:0.85">${user?.building||''} ${user?.unit||''} · ${(user?.tags||[]).join('·')||'社区居民'}</div>
          </div>
        </div>
      </div>
      <!-- 统计横排 -->
      <div style="background:white;display:grid;grid-template-columns:1fr 1fr 1fr">
        ${[['积分',user?.points||0],['已发布',user?.publishCount||0],['获帮次',user?.helpReceived||0]].map(([label,val])=>`
          <div style="text-align:center;padding:16px 8px">
            <div style="font-size:22px;font-weight:700;color:var(--text-primary)">${val}</div>
            <div style="font-size:14px;color:var(--ios-gray);margin-top:4px">${label}</div>
          </div>`).join('<div style="width:0.5px;background:var(--separator);margin:12px 0"></div>')}
      </div>
    </div>

    <!-- 功能列表组 -->
    <div style="margin:0 16px;background:white;border-radius:16px;overflow:hidden;margin-bottom:12px">
      ${renderSettingRow('📋','我的需求',`${user?.publishCount||0}`,'go-my-needs')}
      ${renderSettingRow('⭐','我的评价','','go-my-ratings',true)}
    </div>
    <div style="margin:0 16px;background:white;border-radius:16px;overflow:hidden;margin-bottom:12px">
      ${renderSettingRow('🏆','志愿者排行榜','','go-rankings')}
      ${renderSettingRow('📢','社区公告','','go-announcements',true)}
    </div>
    <div style="margin:0 16px;background:white;border-radius:16px;overflow:hidden;margin-bottom:24px">
      ${renderSettingRow('🎨','动画速度','正常','open-anim-speed')}
      ${renderSettingRow('♿','无障碍模式（超大字体）',globalData.a11yMode?'开':'关','toggle-a11y',true)}
    </div>`
}

function renderSettingRow(icon, label, badge, action, isLast=false) {
  return `
    <div data-action="${action}"
      style="display:flex;align-items:center;padding:16px;cursor:pointer;min-height:56px;
             ${isLast?'':'border-bottom:0.5px solid var(--separator)'}">
      <span style="font-size:20px;margin-right:12px">${icon}</span>
      <span style="font-size:18px;flex:1">${label}</span>
      ${badge ? `<span style="font-size:16px;color:var(--ios-gray);margin-right:8px">${badge}</span>` : ''}
      <span style="color:var(--ios-gray3);font-size:18px">›</span>
    </div>`
}
```

### 3.11 志愿者视图

**任务列表（page-tasks）**：

```js
function renderVolunteerTasks() {
  renderNavBar({ showLogo: true })
  renderTabBar('tasks')
  const myTasks = globalData.needs.filter(n => n.volunteerId === getCurrentVolunteerId())
  const nearbyTasks = globalData.needs.filter(n => n.status === 'PENDING_MATCH')

  document.getElementById('main-content').innerHTML = `
    <div style="padding:16px">
      <div style="font-size:14px;color:var(--ios-gray);font-weight:600;padding:4px 0 12px">附近待接单任务</div>
      ${nearbyTasks.length === 0 ? '<div style="text-align:center;padding:40px 0;color:var(--ios-gray);font-size:17px">暂无待接单任务</div>' :
        nearbyTasks.map(n => renderTaskCard(n, 'nearby')).join('')}
      <div style="font-size:14px;color:var(--ios-gray);font-weight:600;padding:16px 0 12px">我的接单</div>
      ${myTasks.length === 0 ? '<div style="text-align:center;padding:20px 0;color:var(--ios-gray);font-size:15px">暂无接单记录</div>' :
        myTasks.map(n => renderTaskCard(n, 'mine')).join('')}
    </div>`
}

function renderTaskCard(need, type) {
  const status = STATUS_MAP[need.status]
  const showAccept = need.status === 'PENDING_MATCH'
  return `
    <div style="background:white;border-radius:16px;padding:16px;margin-bottom:12px;box-shadow:0 2px 8px rgba(0,0,0,0.08)">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8px">
        <div style="font-size:18px;font-weight:600;flex:1;margin-right:8px">
          ${getCategoryIcon(need.category)} ${need.title}
          ${need.urgent ? '<span style="background:#FF3B30;color:white;border-radius:4px;padding:1px 6px;font-size:12px;margin-left:4px">紧急</span>' : ''}
        </div>
        <span style="background:${status.bg};color:${status.color};border-radius:999px;padding:3px 10px;font-size:13px;font-weight:600;white-space:nowrap">${status.label}</span>
      </div>
      <div style="font-size:15px;color:var(--ios-gray);margin-bottom:12px">
        ${need.address} · 约${Math.floor(Math.random()*300+50)}米 · ${timeAgo(need.createdAt)}
      </div>
      ${showAccept ? `
        <button data-action="accept-task" data-id="${need.id}"
          style="width:100%;height:50px;background:var(--ios-blue);color:white;border:none;
                 border-radius:999px;font-size:17px;font-weight:700;cursor:pointer;
                 animation:heartbeat 1.2s ease-in-out infinite">
          📋 接单
        </button>` : `
        <button data-action="go" data-id="${need.id}"
          style="width:100%;height:50px;background:var(--ios-gray6);color:var(--ios-blue);
                 border:none;border-radius:999px;font-size:17px;cursor:pointer">
          查看详情
        </button>`}
    </div>`
}
```

---

## 四、事件系统（统一事件委托）

```js
/**
 * ⚠️ 核心规则：
 * 1. 所有交互通过 data-action 属性触发，禁止 inline onclick
 * 2. SOS长按事件绑定在 document，不在按钮自身
 * 3. 所有按钮有500ms防重复点击冷却
 * 4. 被disabled的按钮不触发任何action
 */

document.addEventListener('click', function(e) {
  const el = e.target.closest('[data-action]')
  if (!el) return
  if (el.disabled || el.dataset.disabled === 'true') return
  if (el._cooling) return
  el._cooling = true
  setTimeout(() => { el._cooling = false }, 500)

  const { action, id, type, val, target, desc, category } = el.dataset
  switch(action) {
    // 导航
    case 'nav':              switchTab(id); break
    case 'go':               navigateTo(id); break
    case 'back':             navigateBack(); break
    case 'toggle-role':      toggleRole(); break

    // SOS
    case 'sos-cancel':       cancelSOS(globalData.sosReqId); break

    // 发布
    case 'publish-type':     switchPublishType(val); break
    case 'publish-submit':   submitPublish(); break
    case 'offer-submit':     submitOffer(); break
    case 'publish-confirm':  confirmPublish(decodeURIComponent(desc), category); break
    case 'select-category':  selectCategory(el, val, 'need'); break
    case 'select-offer-category': selectCategory(el, val, 'offer'); break
    case 'toggle-urgent':    toggleUrgent(el); break
    case 'add-img':          addMockImage(); break
    case 'toggle-time-slot': toggleTimeSlot(el, val); break

    // 居民操作
    case 'confirm-complete': openRateSheet(id); break
    case 'rate':             submitRating(id, val); break
    case 'open-rate':        openRateSheet(id); break
    case 'cancel-need':      cancelNeed(id); break
    case 'book-offer':       bookOffer(id); break
    case 'contact-vol':      contactVolunteer(id); break

    // 志愿者操作
    case 'accept-task':      acceptTask(id); break
    case 'cancel-accept':    cancelAccept(id); break
    case 'start-service':    startService(id); break
    case 'upload-proof':     openProofSheet(id); break
    case 'submit-proof':     submitProof(id); break

    // 通知
    case 'notif-tap':        handleNotifTap(id, el.dataset.related); break
    case 'mark-read':        markNotifRead(id); break
    case 'mark-all-read':    markAllRead(); break

    // 我的页
    case 'open-anim-speed':  openAnimSpeedSheet(); break
    case 'toggle-a11y':      toggleA11yMode(); break
    case 'toggle-online':    toggleVolunteerOnline(); break
    case 'go-rankings':      renderRankings(); break
    case 'filter-category':  filterByCategory(val); break

    // 通用
    case 'modal-close':      closeModal(target); break
    case 'sheet-close':      closeSheet(target); break
  }
}, false)

// SOS长按 — 绑定在document，不在按钮自身
document.addEventListener('touchstart', e => { if(e.target.closest('.sos-btn')) handleSOSPressStart(e) }, {passive:true})
document.addEventListener('touchend',   e => handleSOSPressEnd(e), {passive:true})
document.addEventListener('touchcancel',e => handleSOSPressEnd(e), {passive:true})
document.addEventListener('mousedown',  e => { if(e.target.closest('.sos-btn')) handleSOSPressStart(e) })
document.addEventListener('mouseup',    e => handleSOSPressEnd(e))
```

---

## 五、前后台数据同步规范

```js
/**
 * 前后台数据同步方案（单文件时共用globalData，双文件时通过localStorage消息通道）
 *
 * 方案一：单文件（推荐演示场景）
 * ─────────────────────────────
 * frontend.html 和 backend.html 各自维护完整的 globalData。
 * 操作时通过 localStorage 传递变更消息。
 *
 * 方案二：localStorage 消息通道
 * ─────────────────────────────
 */

// 前台写入变更通知
function notifyBackend(type, data) {
  const msg = { type, data, ts: Date.now() }
  localStorage.setItem('nearU_msg_' + Date.now(), JSON.stringify(msg))
  // 同时触发storage事件（同页面无法触发，跨页面可以）
}

// 后台监听前台变更
window.addEventListener('storage', function(e) {
  if (!e.key || !e.key.startsWith('nearU_msg_')) return
  try {
    const msg = JSON.parse(e.newValue)
    handleFrontendMessage(msg)
  } catch(err) {}
})

function handleFrontendMessage(msg) {
  switch(msg.type) {
    case 'need_created':
      globalData.needs.unshift(msg.data)
      if (currentSection === 'needs') renderNeedsTable()
      break
    case 'need_status_changed':
      const n = globalData.needs.find(x => x.id === msg.data.id)
      if (n) { Object.assign(n, msg.data); if (currentSection === 'needs') renderNeedsTable() }
      break
    case 'volunteer_online_changed':
      const v = globalData.volunteers.find(x => x.id === msg.data.id)
      if (v) { v.online = msg.data.online; if (currentSection === 'volunteers') renderVolunteersTable() }
      break
    case 'sos_triggered':
      if (currentSection === 'alerts') renderAlerts()
      break
  }
}

// 后台操作回写前台
// 每个后台操作函数末尾必须调用此函数
function notifyFrontend(type, data) {
  localStorage.setItem('nearU_backend_msg', JSON.stringify({ type, data, ts: Date.now() }))
}

// 前台监听后台变更（如手动分配）
window.addEventListener('storage', function(e) {
  if (e.key !== 'nearU_backend_msg') return
  try {
    const msg = JSON.parse(e.newValue)
    if (msg.type === 'need_assigned') {
      const n = globalData.needs.find(x => x.id === msg.data.needId)
      if (n) {
        n.volunteerId = msg.data.volunteerId
        n.status = 'MATCHED'
        renderSection('home')  // 前台首页刷新
        addNotification(n.residentId, '已为您分配志愿者', `${msg.data.volName}将为您服务`, n.id)
      }
    }
  } catch(err) {}
})
```

---

## 六、backend.html 完整规格

### 6.1 布局

```css
.admin-layout { display:flex; width:100%; min-height:100vh; }
.sidebar { width:220px; min-width:220px; background:#1C1C1E; height:100vh; position:sticky; top:0; overflow-y:auto; }
.main-panel { flex:1; background:#F2F2F7; overflow-y:auto; padding:24px; }
```

侧边栏菜单：
```
图标  文字              [徽章]
📊  综合看板
📋  需求管理
🤝  互助管理
👥  志愿者管理
👔  工作人员管理
📁  个案管理
⚠️  异常提醒          [3]  ← 数字动态更新（处理后-1）
📜  操作日志
```

### 6.2 后台每个操作函数标准结构

```js
/**
 * 后台操作函数模板（必须包含以下步骤）
 */
function backendAction(params) {
  // Step 1: 修改 globalData
  const need = globalData.needs.find(n => n.id === params.needId)
  need.volunteerId = params.volId
  need.status = 'MATCHED'

  // Step 2: 记录日志
  addLog('手动分配', 'S001', `将${params.needId}分配给${params.volId}`, params.needId)

  // Step 3: 生成通知（前台用户）
  addNotification(need.residentId, '已为您分配志愿者', '志愿者将尽快联系您', need.id)

  // Step 4: 持久化
  saveState()

  // Step 5: 刷新后台当前页面
  renderCurrentSection()

  // Step 6: 通知前台（跨页面同步）
  notifyFrontend('need_assigned', { needId:params.needId, volunteerId:params.volId, volName:getVolName(params.volId) })

  // Step 7: 关闭Modal，显示Toast
  closeModal('assign-modal')
  showToast(`✓ 已成功分配给 ${getVolName(params.volId)}`, 'success')
}
```

### 6.3 综合看板

**8个指标卡片**：今日新增/本月完成/在线志愿者/平均响应/待匹配/进行中/互助服务/未处理异常。

所有数字从 globalData 动态计算（不硬编码），切换到看板时触发计数动画（只触发一次）。

**需求分布柱状图**（纯CSS，hover显示数值气泡）。

**最近动态列表**（5条，点击→右侧面板显示详情，面板有关闭按钮）。

### 6.4 需求管理

**核心交互**：手动分配 → 选择志愿者 → 确认 → 同步globalData → 刷新表格行 → 通知前台

```js
function confirmAssign() {
  const needId = document.getElementById('assign-need-id').value
  const volId = document.querySelector('#vol-list .selected')?.dataset.id
  if (!volId) { showToast('请选择志愿者', 'warning'); return }

  const need = globalData.needs.find(n => n.id === needId)
  const vol = globalData.volunteers.find(v => v.id === volId)
  if (!need || !vol) return

  need.volunteerId = volId
  need.status = 'MATCHED'

  addLog('手动分配', 'S001', `手动分配"${need.title}"给${vol.name}`, needId)
  addNotification(need.residentId, '✅ 已为您分配志愿者', `${vol.name}将为您服务，请保持手机畅通`, needId)
  saveState()

  // 刷新表格对应行（不全量刷新，仅更新对应行）
  const row = document.querySelector(`[data-need-id="${needId}"]`)
  if (row) {
    const statusCell = row.querySelector('.status-cell')
    const volCell = row.querySelector('.vol-cell')
    if (statusCell) { statusCell.innerHTML = renderStatusBadge('MATCHED'); statusCell.style.transition = 'background 0.3s'; }
    if (volCell) volCell.textContent = vol.name
    // 行背景闪烁
    row.style.background = '#EBF4FF'
    setTimeout(() => row.style.background = '', 400)
    setTimeout(() => { row.style.background = '#EBF4FF' }, 800)
    setTimeout(() => { row.style.background = '' }, 1200)
  }

  // 同步前台
  notifyFrontend('need_assigned', { needId, volunteerId:volId, volName:vol.name })

  closeModal('assign-modal')
  showToast(`✓ 已成功分配给 ${vol.name}`, 'success')
}
```

### 6.5 志愿者管理

```js
// 在线开关拨动（必须同步globalData + 通知前台）
function toggleVolunteerOnline(volId) {
  const vol = globalData.volunteers.find(v => v.id === volId)
  if (!vol) return
  vol.online = !vol.online
  saveState()
  addLog('在线状态', 'S001', `将${vol.name}设为${vol.online?'在线':'离线'}`, volId)
  // 更新UI开关
  const toggle = document.querySelector(`[data-toggle-vol="${volId}"]`)
  if (toggle) {
    toggle.style.background = vol.online ? '#34C759' : '#E5E5EA'
    const dot = toggle.querySelector('.toggle-dot')
    if (dot) dot.style.transform = vol.online ? 'translateX(20px)' : 'translateX(0)'
  }
  // 通知前台
  notifyFrontend('volunteer_online_changed', { id:volId, online:vol.online })
  showToast(`${vol.name}已${vol.online?'上线':'下线'}`, 'success')
}
```

### 6.6 个案管理（手风琴）

**展开/折叠**：使用JS计算 `scrollHeight` 设置 `max-height`（不能写固定值）。

**添加记录**：
```js
function submitRecord(caseId) {
  const textarea = document.getElementById('record-textarea-' + caseId)
  const content = textarea?.value?.trim()
  if (!content) { shakeElement(textarea); return }

  const c = globalData.cases.find(x => x.id === caseId)
  if (!c) return
  const record = { id:'R' + Date.now(), date:formatDate(Date.now()), content, worker:'吴社工' }
  c.records.unshift(record)
  saveState()
  addLog('添加记录', 'S001', `为${c.title}添加服务记录`, caseId)

  // 局部刷新：将新记录插入时间线顶部（动画）
  const timeline = document.getElementById('timeline-' + caseId)
  if (timeline) {
    const div = document.createElement('div')
    div.style.cssText = 'opacity:0;transform:translateY(-20px);transition:all 0.4s'
    div.innerHTML = renderTimelineRecord(record)
    timeline.prepend(div)
    requestAnimationFrame(() => { div.style.opacity = '1'; div.style.transform = 'translateY(0)' })
  }
  textarea.value = ''
  showToast('记录已保存', 'success')
}
```

**结案**：
```js
function closeCase(caseId) {
  openModal('close-case-modal', `
    <div style="padding:24px">
      <div style="font-size:17px;font-weight:600;text-align:center;margin-bottom:8px">⚠️ 确认结案</div>
      <div style="font-size:15px;color:var(--ios-gray);text-align:center;margin-bottom:16px">此操作不可撤销</div>
      <textarea id="close-note" placeholder="结案备注（可选）" style="width:100%;height:80px;border:1px solid var(--ios-gray5);border-radius:10px;padding:10px;font-size:16px;resize:none;box-sizing:border-box"></textarea>
      <div style="display:flex;gap:10px;margin-top:16px">
        <button data-action="modal-close" data-target="close-case-modal"
          style="flex:1;height:50px;background:var(--ios-gray6);color:var(--text-secondary);border:none;border-radius:999px;font-size:17px;cursor:pointer">取消</button>
        <button data-action="confirm-close-case" data-id="${caseId}"
          style="flex:1;height:50px;background:var(--ios-red);color:white;border:none;border-radius:999px;font-size:17px;cursor:pointer">确认结案</button>
      </div>
    </div>`)
}

function confirmCloseCase(caseId) {
  const c = globalData.cases.find(x => x.id === caseId)
  if (!c) return
  c.status = 'CLOSED'
  saveState()
  addLog('结案', 'S001', `结案"${c.title}"`, caseId)
  closeModal('close-case-modal')

  // 卡片变灰 + 水印 + 按钮禁用
  const card = document.getElementById('case-card-' + caseId)
  if (card) {
    card.style.transition = 'filter 0.5s'
    card.style.filter = 'grayscale(1)'
    card.style.position = 'relative'
    const watermark = document.createElement('div')
    watermark.style.cssText = 'position:absolute;top:50%;left:50%;transform:translate(-50%,-50%) rotate(-20deg);font-size:32px;color:rgba(0,0,0,0.12);font-weight:700;pointer-events:none;white-space:nowrap'
    watermark.textContent = '已结案'
    card.appendChild(watermark)
    card.querySelectorAll('button:not([data-action="modal-close"])').forEach(b => { b.disabled = true; b.style.opacity = '0.4' })
  }
  showToast('个案已结案', 'success')
}
```

### 6.7 异常提醒

```js
function handleAlert(alertId) {
  openModal('handle-alert-modal', `
    <div style="padding:24px">
      <div style="font-size:17px;font-weight:600;margin-bottom:16px">处理异常提醒</div>
      <textarea id="alert-note" placeholder="处理备注..." style="width:100%;height:80px;border:1px solid var(--ios-gray5);border-radius:10px;padding:10px;font-size:16px;resize:none;box-sizing:border-box"></textarea>
      <div style="display:flex;gap:10px;margin-top:16px">
        <button data-action="modal-close" data-target="handle-alert-modal"
          style="flex:1;height:50px;background:var(--ios-gray6);border:none;border-radius:999px;font-size:17px;cursor:pointer">取消</button>
        <button data-action="confirm-handle-alert" data-id="${alertId}"
          style="flex:1;height:50px;background:var(--ios-blue);color:white;border:none;border-radius:999px;font-size:17px;cursor:pointer">确认处理</button>
      </div>
    </div>`)
}

function confirmHandleAlert(alertId) {
  const alert = globalData.alerts.find(a => a.id === alertId)
  if (!alert) return
  alert.handled = true
  alert.handledNote = document.getElementById('alert-note')?.value || ''
  saveState()
  addLog('处理异常', 'S001', `处理异常提醒"${alert.title}"`, alertId)
  closeModal('handle-alert-modal')

  // 条目变灰（不删除）
  const item = document.getElementById('alert-item-' + alertId)
  if (item) {
    item.style.transition = 'opacity 0.4s'
    item.style.opacity = '0.45'
    const tag = document.createElement('span')
    tag.style.cssText = 'position:absolute;top:12px;right:12px;background:#8E8E93;color:white;border-radius:6px;padding:2px 8px;font-size:12px'
    tag.textContent = '已处理 ✓'
    item.style.position = 'relative'
    item.appendChild(tag)
    item.querySelectorAll('button').forEach(b => { b.disabled = true; b.style.opacity='0.4' })
  }

  // 更新侧边栏徽章
  const unhandled = globalData.alerts.filter(a => !a.handled).length
  const badge = document.getElementById('alert-badge')
  if (badge) badge.textContent = unhandled > 0 ? unhandled : ''
  showToast('已处理', 'success')
}
```

---

## 七、工具函数清单（必须实现）

```js
// UI工具
showToast(msg, type='info', duration=3000)
  // type: 'success'(绿) | 'warning'(橙) | 'error'(红) | 'info'(蓝)
  // 样式：圆角胶囊，顶部居中弹出，z-index:500
openModal(id, content)     // scale+opacity动画，生成遮罩
closeModal(id)
openSheet(id, content)     // 底部Sheet滑入
closeSheet(id)
showActionSheet(config)    // iOS底部ActionSheet，config:{title,actions:[{label,style,handler}]}
openDetailPanel(content)   // 后台右侧面板
closeDetailPanel()
shakeElement(el)           // 抖动校验动画（translateX ±4px，3次，0.3s）

// 数据工具
addLog(action, operatorId, detail, relatedId=null)
addNotification(userId, title, body, relatedId)
updatePoints(userId, delta, reason)
  // 同时更新 globalData.users[x].points
  // 调用 recalcRankings()
recalcRankings()
  // 合并users+volunteers积分，排序，更新globalData.rankings

// 状态工具
updateNeedStatus(needId, newStatus)
  // 含状态机校验，返回 true(成功) | false(不合法跳转)
  // 成功时：更新globalData，addLog，saveState，renderSection

// 时间工具
formatTime(ts)    // → "2025-01-15 09:30"
formatDate(ts)    // → "2025-01-15"
timeAgo(ts)       // → "刚刚" | "5分钟前" | "1小时前" | "1天前"

// 辅助工具
getCategoryIcon(cat)    // repair→🔧, move→📦, companion→💙, errand→🛒, emergency→🆘
getCategoryLabel(cat)   // repair→维修, ...
getVolName(volId)       // → "李志愿"
getResidentName(uid)    // → "张阿姨"
getCurrentVolunteerId() // 当前志愿者角色对应的志愿者ID（默认V001）
getCurrentUserAddress() // 当前用户地址
getUnreadCount(uid)     // 未读通知数

// 渲染工具
renderAll()       // 全量刷新
renderSection(section)  // 局部刷新：'home'|'tasks'|'notif'|'mine'|'publish'|'detail'
renderProgressBar(status) // 需求状态进度条HTML
renderStatusBadge(status) // 状态胶囊HTML

// 交互性验证（开发调试用）
function validateInteractivity() {
  // 扫描所有 button/[role="button"] 元素
  // 检查是否有 data-action 或 onclick
  // 对缺少的元素输出 console.warn
  document.querySelectorAll('button:not([disabled])').forEach(btn => {
    if (!btn.dataset.action && !btn.onclick) {
      console.warn('[交互验证] 发现无data-action的按钮:', btn.textContent.trim(), btn)
    }
  })
}
```

---

## 八、localStorage持久化

```js
const STORAGE_KEY = 'nearU_v7'

function saveState() {
  const data = {
    needs: globalData.needs,
    offers: globalData.offers,
    notifications: globalData.notifications,
    logs: globalData.logs.slice(0, 100),
    volunteers: globalData.volunteers.map(v => ({
      id:v.id, online:v.online, points:v.points, completedCount:v.completedCount, skills:v.skills
    })),
    users: globalData.users.map(u => ({ id:u.id, points:u.points, publishCount:u.publishCount })),
    rankings: globalData.rankings,
    cases: globalData.cases,
    alerts: globalData.alerts,
    sosState: localStorage.getItem('sos_state') || null,
    a11yMode: globalData.a11yMode || false
  }
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)) } catch(e) {}
}

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (!saved) return
    const data = JSON.parse(saved)
    if (data.needs) globalData.needs = data.needs
    if (data.offers) globalData.offers = data.offers
    if (data.notifications) globalData.notifications = data.notifications
    if (data.logs) globalData.logs = data.logs
    if (data.cases) globalData.cases = data.cases
    if (data.alerts) globalData.alerts = data.alerts
    if (data.a11yMode) globalData.a11yMode = data.a11yMode
    if (data.volunteers) {
      data.volunteers.forEach(v => {
        const vol = globalData.volunteers.find(x => x.id === v.id)
        if (vol) Object.assign(vol, v)
      })
    }
    if (data.users) {
      data.users.forEach(u => {
        const user = globalData.users.find(x => x.id === u.id)
        if (user) Object.assign(user, u)
      })
    }
  } catch(e) { localStorage.removeItem(STORAGE_KEY) }
}
```

---

## 九、动画参数表

| 场景 | 方式 | 参数 |
|------|------|------|
| 页面进入 | transform | translateX(100%)→0，var(--dur-normal)，ease-ios |
| 页面返回 | transform | translateX(0)→100%，同上 |
| 底部Sheet滑入 | transform | translateY(100%)→0，0.4s ease-ios |
| Modal弹出 | transform+opacity | scale(0.92)→1 + opacity 0→1，0.25s |
| Toast出现 | transform+opacity | translateY(20px)→0 + opacity 0→1，0.3s |
| SOS呼吸灯 | @keyframes box-shadow | 脉冲0→16px→0，2s infinite |
| SOS长按进度 | conic-gradient | 0%→100%，1.5s linear |
| SOS全屏闪光 | opacity | 0→0.25→0，0.3s |
| 心跳按钮（接单） | @keyframes scale | 1→1.03→1，1.2s ease-in-out infinite |
| Tab图标点击 | transform | scale(1)→1.25→1，0.25s spring |
| 数字计数 | setInterval | 16ms帧，线性递增，只触发一次 |
| 列表新项 | transform+opacity | translateY(-20px)→0 + opacity 0→1，0.4s |
| 列表删除 | max-height+opacity | max-height→0 + opacity→0，0.35s |
| 结案变灰 | filter | grayscale(0)→grayscale(1)，0.5s |
| 后台页切换 | opacity | 1→0（0.12s）→1（0.2s） |
| 右侧面板滑入 | transform | translateX(100%)→0，0.3s ease-ios |
| iOS开关 | transform+background | translateX spring弹性，0.2s |
| 输入框抖动校验 | @keyframes translateX | ±4px，3次，0.3s |
| 行高亮闪烁 | background | #EBF4FF→transparent，2次，0.4s |

---

## 十、代码结构

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <title>友邻 NearU</title>
  <style>
    /* === 1. CSS变量 & Reset === */
    /* === 2. iOS设计系统 === */
    /* === 3. 布局框架（z-index层级严格按规范）=== */
    /* === 4. SOS按钮（独立层，不受overflow影响）=== */
    /* === 5. 页面样式 === */
    /* === 6. Modal/Sheet/Toast/ActionSheet === */
    /* === 7. 老年人无障碍（字号≥18px，按钮≥56px）=== */
    /* === 8. @keyframes 动画 === */
    /* === 9. 媒体查询 === */
  </style>
</head>
<body>
  <!-- HTML结构 -->
  <script>
    /* === 1. 全局数据（globalData + STATUS_MAP + POINTS）=== */
    /* === 2. 工具函数 === */
    /* === 3. 状态机（updateNeedStatus）=== */
    /* === 4. SOS逻辑（handleSOSPressStart/End, triggerSOS, autoMatchSOS）=== */
    /* === 5. 渲染函数（renderHome, renderPublish, renderDetail, renderNotif, renderMine）=== */
    /* === 6. 事件委托（统一click + SOS长按）=== */
    /* === 7. localStorage（saveState, loadState）=== */
    /* === 8. 前后台同步（notifyBackend, storage事件监听）=== */
    /* === 9. 初始化 ===
      loadState()
      initNotifications()   // 生成5条历史通知
      initLogs()            // 生成8条历史日志
      recalcRankings()
      restoreSOSState()
      renderSOSButton('idle')  // 初始化SOS按钮（必须在DOMContentLoaded后）
      switchTab(globalData.currentRole === 'resident' ? 'home' : 'tasks')
      validateInteractivity()  // 开发阶段扫描交互完整性
    */
  </script>
</body>
</html>
```

---

## 十一、演示路径

### frontend.html（约6分钟）

```
【居民 — Step 1：确认完成，获得积分】
1. 首页可见多条需求卡片（不同状态颜色）
2. 点击「水龙头漏水维修(REQ002)」→ 进入详情（状态：待确认）
3. 点击绿色「✅ 确认完成」（高度60px，老年人易点）
4. 底部评价Sheet滑入 → 点击😊满意
5. 积分+15 → Sheet关闭 → Toast → 返回，卡片变绿

【居民 — Step 2：发布新需求】
6. 点底部「➕ 发布」Tab → 直接显示发布表单
7. 点击「💙 陪伴」类型（高度70px，易点击）
8. 输入描述 → 点击「发布需求」
9. AI分类动画1.2s → 推荐Sheet → 确认发布
10. 首页新卡片出现在顶部

【居民 — Step 3：SOS长按触发（演示重点）】
11. 首页右下角红色SOS按钮呼吸灯可见
12. 长按SOS按钮（桌面：鼠标按住，移动：手指长按）
13. 进度条弧形从0到100%（1.5s）→ 自动触发，无弹窗
14. 红色闪光 → 按钮变橙色「等待中」→ 首页新紧急卡片
15. 3s后自动匹配 → 按钮变绿「李志愿来了」→ 通知出现

【切换志愿者 — Step 4：接单闭环】
16. 导航栏右侧「居民 ⇄」→ 切换志愿者视图
17. 任务Tab → 点击「搬运旧家具(REQ003)」心跳接单按钮
18. 进入详情 → 点「▶ 开始服务」→ 点「📷 上传完成凭证」
19. 底部Sheet模拟上传 → 提交 → 状态变"待确认"

【志愿者我的 — Step 5】
20. 我的Tab → 拨动在线开关（弹性动画）→ 查看排行榜
```

### backend.html（约5分钟）

```
【Step 1：看板数字动画】
1. 进入看板，数字自动计数 → hover柱状图

【Step 2：手动分配（前后台联动重点）】
2. 切到「需求管理」→ 点REQ003「手动分配」
3. 选择「李志愿」→ 确认分配
4. 行状态变色闪烁，Toast提示
5. （切回frontend.html可见REQ003已有志愿者）

【Step 3：个案记录 + 结案】
6. 「个案管理」→ 展开CASE001 → 「+ 添加记录」
7. 输入内容 → 保存 → 新记录动画插入
8. 点「结案」→ 输入备注 → 确认 → 卡片变灰水印出现

【Step 4：处理异常（声音提醒）】
9. 「异常提醒」→ 右上角声音图标（演示可开关）
10. 点「处理」ALT001 → 输入备注 → 条目变灰，徽章-1

【Step 5：操作日志审计】
11. 「操作日志」→ 筛选「SOS触发」→ 查看REQ005相关记录
```

---

## 十二、验收清单

```
前台（frontend.html）
☑ iOS视觉：毛玻璃导航/Tab，白色卡片，正确圆角阴影
☑ 深色模式自动适配
☑ 安全区域适配（env safe-area-inset-bottom）
☑ 输入法弹起时Tab栏隐藏

☑ [关键] SOS按钮 z-index:999，独立于main-content之外的fixed定位
☑ [关键] SOS长按事件绑定在document层，1.5s后自动触发，无二次确认
☑ [关键] SOS按钮区域 pointer-events:auto，容器 pointer-events:none
☑ SOS倒计时持久化，刷新可恢复
☑ SOS 3s后自动匹配在线志愿者

☑ [关键] 所有按钮/可点击元素带 data-action，validateInteractivity()无警告
☑ [关键] 需求详情操作按钮随status+role动态变化，全状态覆盖无遗漏
☑ 按钮最小触控区域 min-height:56px（老年人适配）
☑ 联系志愿者弹Toast模拟通话

☑ 发布Tab直接显示表单（居民：需求表单，志愿者：帮助表单）
☑ 类型切换按钮有响应动画
☑ 表单校验：描述+类型必填，抖动动画
☑ 提交成功→清空表单→按钮恢复→跳首页→新卡片顶部出现

☑ 居民确认→评价Sheet→积分结算→排行榜更新→志愿者视图同步
☑ 志愿者接单→开始服务→上传凭证→状态WAITING_CONFIRM
☑ 角色切换：导航重渲染，Tab重置
☑ 通知未读红点，点击跳详情，详情有返回路径
☑ 所有按钮500ms防重复点击

后台（backend.html）
☑ [关键] 每个操作函数：修改globalData → addLog → 通知前台 → 刷新当前页
☑ [关键] 手动分配后：表格行实时变色，前台收到通知
☑ [关键] 志愿者在线开关：globalData同步，前台可见
☑ [关键] 结案后：卡片变灰水印，按钮全部禁用
☑ [关键] 处理异常后：条目变灰，侧边栏徽章-1

☑ 看板数字从globalData动态计算，计数动画只触发一次
☑ 手动分配Modal：志愿者列表选中态，确认分配动画
☑ 个案记录：新记录动画插入，手风琴展开用scrollHeight
☑ 异常处理Modal，声音提醒可开关
☑ 日志可筛选，8条预置，操作实时追加
☑ 删除二次确认（iOS Alert风格）

通用
☑ 所有状态变更符合状态机，不可跳步
☑ 所有操作实时写入logs
☑ 积分变动后recalcRankings()即时更新
☑ localStorage持久化，刷新状态恢复
☑ 零外部依赖，Chrome直接打开运行
☑ 纯CSS动画
☑ 老年人适配：字号≥18px，按钮≥56px高，高对比度
```

---

**请先生成 `frontend.html`，完整代码用markdown代码块包裹，不要截断。确认收到后再生成 `backend.html`。**
