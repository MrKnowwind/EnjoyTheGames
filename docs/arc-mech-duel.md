# 械术对决开发交接

## 源码与发布目录

- 平台项目在 `D:/xzh/enjoythegames`，游戏 ID 为 `arc-mech-duel`。[线上玩家入口](https://mrknowwind.github.io/EnjoyTheGames/play.html?game=arc-mech-duel)
- 可编辑的 H5 战斗源码在 `D:/xzh/native-games-web/clash/`。`Breeds.kt` 定义单位、费用和初始技力，`Clash.kt` 处理战斗、AI 和技能，`AttackArea.kt` 负责范围判定，`Host.kt` 导出浏览器所需的状态和事件，`HornRun.kt` 负责阵容抽取和金币结算。
- `games/arc-mech-duel/engine.mjs` 是 Kotlin/JS 构建产物。在本地源码修改战斗规则后重新打包。画面、音效事件、单位卡和中文文案直接维护在 `games/arc-mech-duel/`。素材原稿及像素图集脚本位于 `D:/xzh/native-games-web` 的 `art/` 和 `clash-*.py`。
- `game.mjs` 中的 `skills`、`summaries`、`traits` 和 `traitSummaries` 分别提供详细和简约文案。阵容列表用放大镜提示可查看，点开后在头像旁显示本轮开场的单位面板。简约模式突出机制，详细模式显示技能倍率和数值，两种描述均显示已有的单位故事。

## 当前战斗约定

- 阵容按双方各自浮动的费用预算抽取，通常每边最多三种单位、两名首领。单位总人数没有固定上限。各档单位有强弱差异，配对时通过单位费用和构成控制差距。费用和倍率保留在模拟内部，玩家界面只显示阵容和金币。
- 技力条驱动常规技能。缓回单位每秒恢复 5 点，攻回单位每次普攻恢复 1 点。技能详情按技能显示初动、开启需求或独立冷却。科技预警用蓝色，魔法用紫色，中立危险用红色。战斗到 30 秒提升攻击，45 秒开始缩圈。毒圈只造成圈外伤害，单位继续根据敌人与场地走位。一方全灭后立即结算。
- 可移动的远程单位被逼近场地边缘或遭到夹击时，会找空地绕行，必要时穿过敌方阵线后继续战斗。
- 守祷圣徒寻找施法位置时只按其他兵种计算聚集程度。祈祷期间每 0.5 秒按施法者最大生命的 3% 为附近友军叠盾，单个友军最多累积到施法者最大生命的 11%。破盾伤害以护盾持有者为中心，每位持有者各有 2 秒内置冷却。
- 战场工程师每座炮塔消耗 70 技力，初始技力为 51。蜂巢机师首次部署需要 38 技力，后续需要 60。两者都能在召唤物仍在场时继续充能。新增招式优先用程序化像素动画，角色姿态无法自然复用时再生成并检查专用原图。
- 每局共十轮，金币耗尽也会结束该局。HUD 显示当前连胜。第 4 轮起可以使用 ALL IN，前两轮均猜中时第 3 轮即可使用。首次入场和开启新局时，门合拢后随机抽取场地，下一局从其他三张图中抽取。雷区每场在可走区域随机撒布 5–12 枚地雷，并避开开局阵容。地面单位进入半径 9 时触发，0.7 秒后清空半径 24 内双方地面单位的护盾，并造成目标最大生命的 14% 加 12 点真实伤害。遗迹中的障碍阻挡远程视线和直射弹道。
- 雾场视野为 32 场地单位，以单位脚下渐隐的光晕表示。攻击者命中后仅向受击单位暴露 1.5 秒。单位开战初期向对方方向搜索，之后没有目标时改选全场的巡逻点。狮鹫先找到可见敌人才升空，同时预备俯冲的狮鹫会错开目标。

## 构建和验证

在 `D:/xzh/native-games-web` 运行，编译脚本使用现有 Java 及 `D:/xzh/twisty-cordelora-web/toolchain` 下的 Kotlin 工具链。

```powershell
./compile.ps1 clash
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm exec --yes --package=esbuild@0.25.12 -- esbuild out/clash/js/game.mjs --bundle --minify --format=esm --target=es2022 --legal-comments=eof --outfile=D:/xzh/enjoythegames/games/arc-mech-duel/engine.mjs
```

在平台根目录运行 `node --test tests/arc-mech-duel.test.mjs`，提交前运行 `node --test`。阵容抽取与战斗共用随机数源，调整战斗会改变部分后续回合的固定种子出场结果。若用例缺少目标阵容，找一个仍能触发原机制的种子和回合，保留行为断言。

本地预览使用 `python -m http.server 8000 --bind 127.0.0.1`，从 `http://127.0.0.1:8000/play.html?game=arc-mech-duel` 进入。修改浏览器模块或样式时，更新相应的 `?v=` 引用。向平台的 `main` 推送后，GitHub Pages 会跑测试、生成最新推荐并部署。平台只提交可公开的 H5 产物、运行资源和必要说明，源码留在本地开发目录或私有仓库。

## 建议使用的技能

- 代码改动使用 `karpathy-guidelines`，玩法回归使用 `tdd`。
- 需要变更小型单位牌或 HUD 时参考 `game-ui-ux`。制作原创姿态帧时使用 `imagegen` 和 `create-game-assets`。
