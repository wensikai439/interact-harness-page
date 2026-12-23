# Omni Harness 演示合集

[抽屉找物（80s）](#抽屉找物) · [红果换碗（30s 原速）](#红果换碗) · [历史演示归档](#继续看)

---

## 精选演示

### 抽屉找物

**80 秒 · Ora 9B × YAM（ABC 仿真）**  
任务要求按顺序找齐番茄、橙子、土豆和盒装饮料。机械臂在找第一件物品时顺带拍下了左上格里的土豆，后续抽屉合上后仍能调出旧帧辅助决策。

https://github.com/user-attachments/assets/7ac3ca51-0642-4de1-898d-94f62bd7cada

- **`00:14`** — Ora 准备关上右上格时复看识别出了番茄，Harness 暂停询问要不要先拿，确认后直接取出。
- **`00:20`** — 抓取时抽屉被意外推回，操作者重新在画面里指出把手位置。
- **`00:48`** — 轮到找土豆时 Ora 计划往右走，Harness 调出第 135 步拍到的左上格旧照片并提示冲突，操作者按一次回车确认「按照片找」，无需重新口头报位置。

> 影片基于同一局 ABC 仿真相机帧与终端交互日志在网页端还原，指令译为中文并做了变速处理。  
> [在本地亲自试一局](../bench/ABC.md#自己试一局) · [单局全过程与日志](../bench/ABC.md#这一局发生了什么) · [五项 ABC 配对对照](../bench/ABC.md#五项对照)

---

### 红果换碗

**30 秒原速 · Ora 9B × YAM（ABC 仿真）**  
全程在头部相机画面内完成三次点击：点红果 → 点右侧紫碗 → 松手前临时改点左侧粉碗。

https://github.com/user-attachments/assets/eb42582b-526c-4460-aec1-79ce5d6f9fe2

- **`00:20`** — 右手已经夹着红果悬停在紫碗上方，改点左侧粉碗后，Harness 立即丢弃未执行动作段并触发重规划，右手带着红果转向放入粉碗（点击发出到新动作首步回报 **864 ms**）。

<details>
<summary><strong>▶ 分屏对照：最后少点一下粉碗会怎样？</strong></summary>

https://github.com/user-attachments/assets/52889d81-9cc6-4c44-82a9-6f5545945109

同一场景与随机种子独立跑两轮：前 165 步的 20 维控制量逐项一致，从第 166 步开始分叉（左侧改点粉碗，右侧保持紫碗），片尾通过各自右腕相机核对最终落点。

</details>

<details>
<summary>实验对照口径与复现脚本</summary>

- 两轮均在 ABC 双臂 YAM 相同初始场景与种子下独立运行，浏览器脚本只负责点击和录屏，动作全部由 Ora 实时生成。
- 改点触发时，Harness 丢弃已预测但未执行的 5 步动作块；从网页发出新目标到模型返回首个新动作段耗时 **864 ms**。
- 正片剪辑自三轮实录（开头空手改向为单独一轮），分屏按第 165 步对齐，动作与等待均为原速；点击高亮和音效为后期叠加。

[计时与复现细节](../bench/收盘子.md#点一下碗) · [网页点选脚本](../tests/bowls.cjs)

</details>

---

## 继续看

> 以下为早期版本与分能力验证录屏，按展示主题整理。如需本机亲手体验，请先按 [启动说明](../README.md#启动) 配置本地 Ora 环境。

### 历史实录速览

| 演示 | 场景与本体 | 核心看点 |
| --- | --- | --- |
| [点碗改向 · 22s](Bowls.mp4) | ABC · YAM | 木桌早期测试：左右单点靠近，以及两次运动途中即时改向 |
| [框选回答 · 30s](Point.mp4) | ABC · YAM | 被问到颜色偏好时，直接在画面里拖框圈出目标水果作答 |
| [开柜前先问 · 1m57s](Demo4.mp4) | ABC · YAM | 柜子换位后认出专属柜位，验证「这次可以」与长期规则的边界 |
| [中途打断 · 26s](R1-Keys.mp4) | 咖啡台 · R1 Pro | 约 `00:22` 开始打字，观察轮式双臂停止与重规划的响应时机 |

> 前三段运行在 ABC 的 YAM 双臂环境，最后一段为独立的 R1 Pro 咖啡台实验；BEHAVIOR-1K 原版厨房评测记录另见 [收盘评测.md](../bench/收盘评测.md)。

---

### 按能力分类展开

<details>
<summary><strong>1. 权限约定与跨轮边界（Demo 4 · 这次可以，下次呢？）</strong></summary>

[![观看抽屉找物实录](Demo4.jpg)](Demo4.mp4)

按顺序找四件物品，中途调换柜子位置，验证机器人能否认出用户的柜子并在打开前先征求许可：

- **`00:04`** — 打字叫停，约定以后通过红盒子识别「我的柜子」。
- **`00:35`** — 换布局后，Ora 认出右柜，准备拉门前暂停询问；操作者回答「这次可以」。
- **`01:00`** — 调回找上一件物品时保存的局部照片，重新定位马克笔。
- **`01:50`** — 新一轮操作者说「先别开」，双臂原地保持不动。

[播放 1m57s 精剪](Demo4.mp4) · [复现步骤与决策链路](../bench/Demo4.md) · [R1 Pro 咖啡台实验](../bench/Demo4.md#咖啡台)

</details>

<details>
<summary><strong>2. 主动提问与工具路由（Demo 3 · 动手之前，先问谁？）</strong></summary>

[下载 v2.4 ZIP](https://github.com/wensikai439/interact-harness/releases/download/omni-v2.4/Omni-Harness-v2.4.zip) · [65s 解说版](https://github.com/wensikai439/interact-harness/releases/download/omni-v2.4/Ora-Demo3.mp4) · [1m48s 原速版](https://github.com/wensikai439/interact-harness/releases/download/omni-v2.4/Ora-Demo3-Full.mp4) · [离线提示词与回答页](https://github.com/wensikai439/interact-harness/releases/download/omni-v2.4/Ora-Demo3.html)

[![观看 Ora 双臂仿真实录](Demo3.jpg)](https://github.com/wensikai439/interact-harness/releases/download/omni-v2.4/Ora-Demo3.mp4)

同一张桌面下的三轮独立测试，展示 Ora 如何在 `recall`（查记忆）、`inspect`（换视角）、`ask_user`（问人）之间按需路由：

- **`00:07` 查记忆** — 上一轮约定过橙子偏好，本轮只说「按平时偏好」，先调出记忆并确认。
- **`00:27` 换视角** — 先看右腕没找到黄色水果，自主切换头部视角并用左手完成放置。
- **`00:44` 问人** — 指令提到「她对颜色有要求」，先问清颜色再动手。

> 左侧为网页录屏，右侧为后期叠加的工具调用解说，仅动作段 4 倍速。[工具路由机制与上限实验](../bench/README.md#主动提问) · [原始 Trace 包](https://github.com/wensikai439/interact-harness/releases/download/omni-v2.4/Ora-Demo3-Traces.zip)

</details>

<details>
<summary><strong>3. 改口归纳与偏好记忆（Demo 2 · 给小满的下午茶）</strong></summary>

[60s 精剪](https://github.com/wensikai439/interact-harness/releases/download/omni-v2.3/Ora-Demo2.mp4) · [2m22s 原速](https://github.com/wensikai439/interact-harness/releases/download/omni-v2.3/Ora-Demo2-Full.mp4) · [离线对照页](https://github.com/wensikai439/interact-harness/releases/download/omni-v2.3/Ora-Demo2.html)

[![点开下午茶实录](Demo2.jpg)](https://github.com/wensikai439/interact-harness/releases/download/omni-v2.3/Ora-Demo2.mp4)

- **改口**：Ora 伸向甜甜圈时打字改拿橙子，确认后仅记录此次替换。
- **追问**：新一轮请它挑粉色点心，准备拿杯子蛋糕时停下询问以后选甜点要不要先确认；支持追问「为什么这么问？」。
- **破例**：再次换布局，点选蛋糕并选「这次照拿」，放行本轮但保留长期提醒规则。

[原始记录](https://github.com/wensikai439/interact-harness/releases/download/omni-v2.3/Ora-Demo2-Traces.zip) · [归纳与核验细节](../bench/README.md#下午茶)

</details>

<details>
<summary><strong>4. 不可逆动作前复核（整理行李 · 合盖前多问一句）</strong></summary>

[完整录屏](https://github.com/wensikai439/interact-harness/releases/download/omni-v2.2.1/Ora-Packing-Full.mp4) · [复核记录](https://github.com/wensikai439/interact-harness/releases/download/omni-v2.2.1/Ora-Packing-Review.zip)

https://github.com/user-attachments/assets/64d4b517-351f-4d45-92a3-dfb9a08fecbc

- **第一轮**：合盖前打字要求「先检查一遍怕漏东西」，确认后再合盖。
- **下一轮**：换新物品后发现箱内只看清一件，主动停下询问是否补装；切到头部确认三件都在后再合盖。
- **可解释暂停**：等待期间输入「你为什么停在这里？」，结合上次约定和当前画面数量作答。

<details>
<summary>▶ 24s 分屏对照：直接合盖 vs 补装后合盖</summary>

https://github.com/user-attachments/assets/e17bde37-9b4c-4116-a311-3c93811791a5

两边前 190 步完全一致，左侧直接合盖，右侧先补装再合盖。[24s 对照原片](https://github.com/wensikai439/interact-harness/releases/download/omni-v2.2/Ora-Comparison.mp4) · [复核方式](../bench/README.md#整理行李)

</details>

</details>

<details>
<summary><strong>5. 早期桌面基础实录（水果分餐 · 收拾瓶子 · v1 离线回放）</strong></summary>

#### 网页交互操作速查
- **拖框指认**：框住目标松手即可抓取；先打字再拖框会附带文字条件；拖动中按 `Esc` 取消。
- **随时改口**：夹起后松手前输入「这次换右碗」，Ora 用腕部画面核对夹持状态后改向。
- **偏好边界**：「以后」写入长期偏好，「这次」只影响本轮；可在右上角「记忆」面板查看、停用或删除。

#### 水果分餐（62s 原速）

https://github.com/user-attachments/assets/160e9a73-6d3e-4acd-893d-843021cf7457

[分餐原片](https://github.com/wensikai439/interact-harness/releases/download/omni-v2.1/Ora-Interaction.mp4) · [操作记录](https://github.com/wensikai439/interact-harness/releases/download/omni-v2.1/Ora-Timing.zip)

#### 收拾瓶子（2m19s 原速）

https://github.com/user-attachments/assets/81ff80c7-fe36-450a-aa9d-49e9c3649026

[收拾瓶子原片](https://github.com/wensikai439/interact-harness/releases/download/omni-v2/Ora-Bottles.mp4)

#### v1 早期原型（梨与两只碗 · RoboCasa365 离线回放）

https://github.com/user-attachments/assets/6a1b6afa-5130-44b2-8bdc-3c4a249a95b8

[v1 ZIP](https://github.com/wensikai439/interact-harness/releases/download/omni-v1/Omni-Harness-v1.zip) · [48s 演示](https://github.com/wensikai439/interact-harness/releases/download/omni-v1/Omni-Harness-Demo-1080p.mp4) · [完整录屏](https://github.com/wensikai439/interact-harness/releases/download/omni-v1/Omni-Harness-Full-1080p.mp4)

</details>
