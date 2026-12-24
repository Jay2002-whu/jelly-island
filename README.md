# 果冻方块岛 · Jelly Island

<p align="center">
  <a href="https://jay2002-whu.github.io/jelly-island/"><img src="./preview.svg" width="100%" alt="果冻方块岛 · 7×7 单文件离线果冻消除游戏预览"></a>
</p>

<p align="center">
  <a href="https://jay2002-whu.github.io/jelly-island/"><strong>▶ 在线试玩 · Play Online</strong></a>　·　<a href="https://github.com/Jay2002-whu/jelly-island/archive/refs/heads/main.zip">下载离线版 · Offline ZIP</a>　·　<a href="https://github.com/Jay2002-whu/jelly-island/issues">反馈与榜单 · Issues</a>
</p>

一款 **7 × 7** 单文件果冻消除益智游戏。核心玩法、矢量图形与 Web Audio 合成音效全部内嵌在单个 `index.html`（约 35 KB）中，双击即可完全离线畅玩；仅查看与提交每日全球榜时需要联网。

> **Single-file offline puzzle:** Drag a jelly piece (automatically lifted above your finger on touchscreens) or tap to place it on the 7 × 7 board. Clear rows and columns, chain combos, charge 4 stars for a 3 × 3 Star Blast, and share spoiler-free daily results or verified public replays via GitHub Issues.

## 三种模式

| 模式 | 规则与目标 |
| --- | --- |
| **经典** | 不限步数，自由挑战个人最高纪录 |
| **每日挑战** | 全球按 UTC 日期统一生成开局与发牌序列（北京时间 `08:00` 换题），20 步完赛，支持一键复制战报或提交可回放核验的全球榜 |
| **群岛闯关** | 共 9 关，每关 22 步；分数达标立即解锁下一关，仍可用完剩余步数冲击本关纪录（星星爆破不消耗步数） |

累计解锁 **8 项成就**，在获得 **1、3、6** 项成就时依次解锁 **蜜桃湾、葡萄星云、青柠森林** 三套主题皮肤。音效（原生 Web Audio 和弦合成，不打断手机后台听歌）与震动可独立开关。各模式独立存档，通关、成就和历史最高分不会因撤回而取消。

## 玩法与操作

- **触屏 / 鼠标拖拽**：按住下方候选果冻拖入棋盘（手机触屏拖拽时方块会自动上浮至指尖上方，不遮挡落点视线）。绿色描边提示即将消除的整行/整列，红色虚线提示无法放置。
- **点选 / 键盘操作**：先点选候选方块再点棋盘落点；电脑端支持 `1` / `2` / `3` 选择方块、方向键移动预览、`Enter` / `Space` 落子、`B` 切换星星爆破、`Z` 撤回。
- **发牌可解性保证**：每次发牌均通过搜索保证当前棋盘**至少存在一种顺利用完三块**的摆法（可包含中途消行腾出空间），考验先后顺序与落点规划。
- **计分、星星爆破与撤回**：
  - 放置每格得 `5` 分，消除奖励为 `50 × 同时消除线数² × 当前连击数`。
  - 初始 `1` 星，每消一线得 `1` 星；集满 `4` 星可释放一次 **3 × 3 星星爆破**。每局可撤回一次。
  - 当剩余方块均无法放置且未集满四星爆破（或步数耗尽）时本局结束。

## 安装与离线运行

- **桌面 / 手机 PWA 安装**：用浏览器打开[在线版](https://jay2002-whu.github.io/jelly-island/)，首次加载后即可从「设置」或浏览器菜单安装到桌面（iOS Safari 点击分享 →「添加到主屏幕」）。Service Worker 采用本地缓存秒开 + 后台静默更新策略，弱网与断网均可秒开。
- **单文件离线运行**：解压后用 Edge、Chrome、Firefox 或 Safari 直接打开 `index.html`（只复制这一个文件也能完整运行）。记录保存在当前浏览器的 `localStorage` 中，跨设备或不同文件路径不自动同步。

## 每日全球榜与战报分享

每日挑战完赛后，既可一键**复制纯文本 Emoji 战报**分享给好友，也可自愿点击全球榜跳转到预填好的 GitHub Issue 页面公开提交对局步序（无需在游戏内输入任何密码或令牌，游戏不会代发请求）。

GitHub Actions 会在每日 UTC 零点及新挑战记录提交时自动更新公开快照；前端与构建脚本均**从零逐步回放落子序列**重算得分，绝不信任声明分数或执行外部 HTML。公共接口受速率限制，回放仅校验走法合法性，榜单仅供娱乐交流。

## 开发与测试

直接编辑 `index.html` 后刷新浏览器即可调试。单元测试仅依赖 Node.js 22+ 内置测试运行器，零 `npm` 依赖：

```bash
node --test tests/game.test.cjs
```

手工离线验收：开启飞行模式后打开 `index.html`，将绿色横条放在第 1 行第 3–5 格（得 `65` 分），再将紫色方块放在最后两行第 4–5 列（累计 `485` 分并集满四星）；刷新页面确认续玩存档，点击撤回后应恢复为 `65` 分。

## 参与贡献与开源许可

欢迎提交 Issue 或 Pull Request（反馈问题时请附上设备、浏览器版本与复现步骤；修改核心规则时请同步更新 `tests/game.test.cjs`）。本项目采用 [MIT License](LICENSE)，分发单文件 `index.html` 时请保留文件头部的许可声明。
