# 果冻方块岛 · Jelly Island

[在线试玩](https://jay2002-whu.github.io/jelly-island/) · [下载完整源码](https://github.com/Jay2002-whu/jelly-island/archive/refs/heads/main.zip) · [反馈问题](https://github.com/Jay2002-whu/jelly-island/issues)

一个 7 × 7 的离线益智游戏。所有图形、样式与逻辑都在 index.html 中，无外部资源、后端、安装步骤或联网要求。

## 运行

解压后用 Edge、Chrome 或 Firefox 打开 index.html。Windows 上可直接双击。只复制这个文件也能玩。若手机文件管理器只显示源码，请选择用浏览器打开。

- 鼠标拖动，或先点选方块，再点棋盘上对应的左上角。
- 填满整行或整列即可消除，不限颜色。用完三个方块自动补充。
- 每格 5 分，消除奖励为 50 × 同时消除线数的平方 × 当前连击次数。
- 初始一星，每消一线增加一星。四星可使用一次 3 × 3 爆破。每局可撤回一次。
- 所有剩余方块都放不下且没有可用爆破时结束。

最高分和未完局面保存在浏览器 localStorage。浏览器限制本地文件存储时仍可游玩，但可能无法续玩。更换设备、文件路径或浏览器不会同步记录。

## 开发与测试

直接编辑 index.html 后刷新。测试需要 Node.js 20 或更高版本，不用安装 npm 依赖。

    node --test tests/game.test.cjs

测试使用简化的 DOM 和存储对象运行游戏逻辑。手工验收时，开启飞行模式后打开文件，将绿色横条放在第一行第 3 至 5 格，得 65 分。再将紫色方块放在最后两行第 4 至 5 列，累计 485 分并集满四星。刷新页面确认续玩，撤回后应为 65 分。

## 参与贡献

欢迎提交 Issue 或 Pull Request。反馈问题时请附浏览器、设备和复现步骤。修改游戏规则时请同步更新测试和玩法说明。

## 开源许可

本项目采用 [MIT License](LICENSE)。分发单文件游戏时请保留 HTML 中的许可声明。
