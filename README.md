# Arcade

在 GitHub Pages 里选择 **Deploy from a branch → main → /(root)**。

## 添加游戏

1. 把可以独立运行的静态网页放在 `games/<游戏名>/`，以 `index.html` 为入口。
2. 游戏内部使用相对资源路径，使它能在 GitHub Pages 的仓库子路径下打开。
3. 在根目录 `index.html` 的游戏列表中添加一张卡片，将链接指向新游戏目录。
4. 提交前在手机尺寸下试一下触控、横竖屏和首屏加载。

## 离线游玩

在 iPhone 或 iPad 的 Safari 中打开游戏厅，选择 **分享 → 添加到主屏幕**。
联网从主屏幕打开一次。等首页显示 **可离线游玩** 后，就可以断网玩。

修改页面、游戏代码或素材后，运行 `python3 scripts/generate-precache.py` 并提交生成的 `precache.js`。
游戏目录下的素材会自动加入清单。首页恢复到前台时会自动检查，也可以点「检查更新」。新版下载完成后，点「应用更新」即可切换并重载首页。
