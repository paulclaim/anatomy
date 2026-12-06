# Anatomy Atelier

## 学习页面

- **系统**：按人体系统浏览现有模型，再打开 3D 探索或对应课程。顶部提供「互动小实验游乐场」与「今日好奇心小任务」，直达 5 大互动实验并支持任务朗读。「器官协同讲解」提供 9 门路线课，涵盖心肺循环、消化与营养、视触觉与动作、心肾协作与尿液形成、两餐之间的血糖调节、跑步时的体温调节、皮肤与脊髓快速反射、胃胆胰脂肪消化，以及耳脑肌听声辨位。课程含分步图、语音朗读和排序题（中文、英文，其余语言回退英文）。当前步骤和排序答案保存在当前浏览器，刷新或切换语言后可以继续。排序答对后，课程卡片会显示「已完成」。系统页也可打开覆盖 18 个器官的正反面人体地图和定位练习。
- **课程**：18 个器官各有认识器官、寻找位置和了解全部结构三个步骤，以及两道随堂测验。课程目录顶部设有「互动小实验游乐场」，下方显示进行中与已完成成绩状态，并可继续最近未完成的课程；完成两道测验后展示贴纸点亮庆祝卡片。心脏、眼睛、耳、肺、骨骼和肌肉课程及 3D 探索页均可直达对应的交互实验或专题图谱。
- **咚咚心跳小实验、瞳孔小实验与耳朵听觉小实验**：分别从心脏、眼球或耳课程、3D 探索页及游乐场进入，先预测，再切换运动状态（睡觉 65 BPM / 散步 92 BPM / 奔跑 136 BPM）或调节光线、音调/音量滑杆实时观察变化并解锁信号路线讲解。心跳实验与听觉实验内置基于 Web Audio API 的温和节拍声/音调声效开关（无 `AudioContext` 时安全静默），支持中文和英文朗读，其余语言回退英文。
- **人体地图练习**：在正反面地图上定位器官。每题答对后进入下一题，完成时显示首次答对的题数和答错过的器官，可只重练这些器官，也可重做全部十八题。进行中的题目、正反面、作答状态和最近一次完成的成绩保存在当前浏览器。刷新或切换语言后可继续；暂停时可查看「上次成绩」。
- **肺的分层图谱**：从人体地图点选肺后打开。可逐级查看肺、支气管、肺泡，点图中编号或结构列表查看说明。返回人体地图时仍选中肺。图谱提供中英文，其余语言回退英文。支气管和肺泡插图来自 NIH BioArt，由 NIAID 提供，均为公有领域作品。[支气管图](https://bioart.niaid.nih.gov/bioart/231) · [肺泡图](https://commons.wikimedia.org/wiki/File:Alveoli_(NIH_BioArt_15).png)
- **弯手肘拿杯子**可在「系统」中打开。拖动图中的前臂或使用屈肘滑杆，观察骨头绕肘关节转动、肌肉形状改变和杯子抬起。可以切换肘关节、骨头、两组肌肉和肌腱的说明。提供中英文，其余语言回退英文。
- **错题复习**在「课程」页。结构标注、人体定位和路线排序的新错题会在次日进入今日复习，每次最多显示五道，优先混合各类题。复习答对后从错题本移除，答错则留到下一天。已经保存的人体定位错题和路线排序的错误答案会带入复习。复习会保留原测验的进度和成绩。
- **资料库**：可以按系统筛选，也可以查找器官、局部结构、组织名称、拉丁名称和相关疾病。
- **笔记**：每个器官一页。同一标签页刷新或切换语言时会保留草稿。点击保存后，笔记长期保留在当前浏览器和站点中。
- **学习记录备份**在右上角的学习者档案中。导出会下载一份 JSON 文件，包含显示名称、收藏、已保存的笔记、器官课程、路线课程、人体地图练习及错题。导入会合并缺少的记录。记录内容冲突时保留当前浏览器里的版本，收藏与不同错题可以合并。提供中英文，其余语言回退英文。

- **心脏标注**：在 3D 模型上观察主动脉弓，在剖面示意图上识别主动脉、四个心腔和二尖瓣。心脏标注测验使用同一张剖面图。示意图参考 [NHLBI 心脏血流资料](https://www.nhlbi.nih.gov/health/heart/blood-flow)。
- **2D 降级**：3D 加载失败时可重试，也可用剖面图或器官插图和结构说明继续学习及答题。触屏平板默认直接展示可旋转的 3D 器官模型，仅在浏览器开启节省流量模式（`saveData`）时优先显示 2D 图解。

- **器官对比**：对比卡片和弹窗使用同一对器官，全部 18 个器官默认配有双器官水彩对照插图；对比弹窗支持自由选择任意其他器官并排对比系统、功能、大小、重量、位置与血液供应。
- **功能动画**：十八个器官各有三步功能示意，支持每步 3.2 秒自动步进与语音同步朗读，可播放、暂停、从头播放、单步朗读或点击任一步。过程参考 [NHLBI 心脏](https://www.nhlbi.nih.gov/health/heart/blood-flow)、[NHLBI 肺](https://www.nhlbi.nih.gov/health/lungs/breathing-benefits)、[NIDDK 消化系统](https://www.niddk.nih.gov/health-information/digestive-diseases/digestive-system-how-it-works)、[NIDDK 肾脏](https://www.niddk.nih.gov/health-information/kidney-disease/kidneys-how-they-work)、[NEI 眼睛](https://www.nei.nih.gov/eye-health-information/healthy-vision/how-eyes-work)和 [NINDS 大脑](https://www.ninds.nih.gov/health-information/public-education/brain-basics)。
- **档案、收藏与小小身体探险家收集册**：档案可保存本机浏览器中的显示名称，并汇总器官课程、协同路线课、人体地图练习成绩与收藏；同时基于现有学习与路线进度派生「小小身体探险家收集册」，展示 4 级探险称号、5 大超级小队勋章与 18 枚器官水彩贴纸墙（点击贴纸可直达对应器官探索），无需额外存储键即可随 JSON 备份同步。器官库每行可收藏或取消收藏，顶部书签按钮打开收藏清单。
- **3D 测验**：用方向键旋转模型，圆点编号与可通过 Tab 访问的作答按钮对应。按 Enter 作答，Esc 退出并把焦点返回测验入口。
- **开源 3D 模型来源与协议署名**：
  - **胃（`stomach.glb`）**：改编自 [organui/stomach-3d](https://github.com/organui/stomach-3d)（原数据来自 [BodyParts3D](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html), © DBCLS, [CC BY-SA 2.1 JP](https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en)），保留胃、食管下段与十二指肠并剔除邻近无关结构。
  - **耳（`ear.glb`）**：源自 [organui/ear-3d](https://github.com/organui/ear-3d)（基于 [Z-Anatomy](https://github.com/LluisV/Z-Anatomy) 与 BodyParts3D，[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)）。
  - **膀胱（`bladder.glb`）**：改编自 [organui/bladder-3d](https://github.com/organui/bladder-3d)（BodyParts3D, © DBCLS, [CC BY-SA 2.1 JP](https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en)），保留膀胱本体、左右输尿管与尿道，剔除周边盆腔肌群与非目标脏器。
  - **脾脏（`spleen.glb`）**：改编自 [organui/spleen-3d](https://github.com/organui/spleen-3d)（BodyParts3D, © DBCLS, [CC BY-SA 2.1 JP](https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en)），保留脾脏与脾动静脉并剔除邻近脏器。
  - **脊髓（`spinal-cord.glb`）**：改编自 [organui/spinal-cord-3d](https://github.com/organui/spinal-cord-3d)（BodyParts3D, © DBCLS, [CC BY-SA 2.1 JP](https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en)），仅保留延髓、脊髓本体、马尾与臂丛/神经根，剔除椎骨、椎间盘与血管以便无遮挡观察。
  - **甲状腺（`thyroid.glb`）**：源自 [organui/thyroid-3d](https://github.com/organui/thyroid-3d)（BodyParts3D, © DBCLS, [CC BY-SA 2.1 JP](https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en)）。
  - **胆囊（`gallbladder.glb`）**：改编自 [organui/gallbladder-3d](https://github.com/organui/gallbladder-3d)（BodyParts3D, © DBCLS, [CC BY-SA 2.1 JP](https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en)），保留胆囊、胆囊管及肝管节点，剔除周边脏器与肝内散碎分支。
  - **骨骼（`skeleton.glb`）**：源自 [organui/skeleton-3d](https://github.com/organui/skeleton-3d)（BodyParts3D, © DBCLS, [CC BY-SA 2.1 JP](https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en)）。
  - **肌肉（`muscles.glb`）**：源自 [organui/muscles-3d](https://github.com/organui/muscles-3d)（BodyParts3D, © DBCLS, [CC BY-SA 2.1 JP](https://creativecommons.org/licenses/by-sa/2.1/jp/deed.en)）。

## 语音与儿童讲解

- 点击器官库中的器官、3D 器官本身或结构圆点，会自动朗读对应说明；再次点击同一结构可以重听。首次打开页面保持安静，点击后开始。人体地图、肺分层图谱、弯手肘拿杯子、系统页与资料库均已接入全场景语音朗读与「听讲解」控制。
- 中文和英文提供全部 18 个器官、71 个结构的儿童版解释，并为 18 个器官配备「身体奇妙小问号」与 3 条「身体小卫士 · 保护好习惯」卡片；可在页面上方切换“儿童讲解 / 标准讲解”。儿童模式下探索页与资料库隐藏或默认折叠成人医学疾病详情，切回标准讲解后完整恢复；其他语言朗读现有的本地化说明。
- 朗读栏支持暂停、继续、重听、停止，以及 0.7×、0.85×、1×、1.2× 语速。切换对象会立即取消上一段朗读。
- 关闭“点击自动朗读”后，仍可使用“开始朗读”和“重听”。讲解方式、自动朗读开关和语速会保存在当前浏览器。
- 测验会朗读题目、答题反馈和成绩，题目旁的喇叭按钮可以重读题目。答题后点击“下一题”继续，避免听到一半自动跳题。
- 语音使用浏览器的 Web Speech API，优先选择当前语言的设备本地语音，无需 API 密钥。不支持朗读或缺少语音时会显示提示，文字讲解和测验仍可使用。具体音色、联网需求取决于设备安装的语音。

语音逻辑与内容检查：`node --import tsx --test tests/narration.test.mjs`。

## Starter setup

A clean full-stack starter running on
[vinext](https://github.com/cloudflare/vinext), with optional Cloudflare D1 and
Drizzle support.

## Prerequisites

- Node.js `>=22.13.0`

## Quick Start

```bash
npm install
npm run dev
npm run build
```

This starter does not use `wrangler.jsonc`.

## Included Shape

- edit site code under `app/`
- `.openai/hosting.json` declares optional Sites D1 and R2 bindings
- `vite.config.ts` simulates declared bindings for local development
- `db/schema.ts` starts intentionally empty
- `examples/d1/` contains an optional D1 example surface
- `drizzle.config.ts` supports local migration generation when needed

## Workspace Auth Headers

OpenAI workspace sites can read the current user's email from
`oai-authenticated-user-email`.

SIWC-authenticated workspace sites may also receive
`oai-authenticated-user-full-name` when the user's SIWC profile has a non-empty
`name` claim. The full-name value is percent-encoded UTF-8 and is accompanied by
`oai-authenticated-user-full-name-encoding: percent-encoded-utf-8`.

Treat the full name as optional and fall back to email when it is absent:

```tsx
import { headers } from "next/headers";

export default async function Home() {
  const requestHeaders = await headers();
  const email = requestHeaders.get("oai-authenticated-user-email");
  const encodedFullName = requestHeaders.get("oai-authenticated-user-full-name");
  const fullName =
    encodedFullName &&
    requestHeaders.get("oai-authenticated-user-full-name-encoding") ===
      "percent-encoded-utf-8"
      ? decodeURIComponent(encodedFullName)
      : null;

  const displayName = fullName ?? email;
  // ...
}
```

## Optional Dispatch-Owned ChatGPT Sign-In

Import the ready-to-use helpers from `app/chatgpt-auth.ts` when the site needs
optional or required ChatGPT sign-in:

- Use `getChatGPTUser()` for optional signed-in UI.
- Use `requireChatGPTUser(returnTo)` for server-rendered pages that should send
  anonymous visitors through Sign in with ChatGPT.
- Use `chatGPTSignInPath(returnTo)` and `chatGPTSignOutPath(returnTo)` for
  browser links or actions.
- Pass a same-origin relative `returnTo` path for the destination after sign-in
  or sign-out. The helper validates and safely encodes it.
- Mark protected pages with `export const dynamic = "force-dynamic"` because
  they depend on per-request identity headers.

Dispatch owns `/signin-with-chatgpt`, `/signout-with-chatgpt`, `/callback`, the
OAuth cookies, and identity header injection. Do not implement app routes for
those reserved paths. Routes that do not import and call the helper remain
anonymous-compatible.

SIWC establishes identity only; it does not prove workspace membership. Use the
Sites hosting platform's access policy controls for workspace-wide restrictions,
or enforce explicit server-side membership or allowlist checks.

Use SIWC for account pages, user-specific dashboards, saved records, and write
actions tied to the current ChatGPT user. Leave public content anonymous.

## Useful Commands

Static VPS deployment and its GitHub Actions configuration are documented in
[deploy/README.md](deploy/README.md).

- `npm run dev`: start local development
- `npm run build`: verify the vinext build output
- `npm test`: build the app and verify narration behavior, content coverage, and rendered pages
- `npm run test:narration`: verify narration behavior and content without rebuilding
- `npm run db:generate`: generate Drizzle migrations after schema changes

## Learn More

- [vinext Documentation](https://github.com/cloudflare/vinext)
- [Drizzle D1 Guide](https://orm.drizzle.team/docs/get-started/d1-new)
