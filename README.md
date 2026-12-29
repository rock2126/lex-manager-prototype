# LEX Manager 交易后台原型

这是 LEX 交易后台的 Axure 离线原型。页面展示演示数据，不连接交易服务。请勿输入真实账号或密码。

## 本地预览

在仓库根目录运行以下命令。

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

打开[站点地图](http://127.0.0.1:8765/index.html)，从左侧选择页面。也可以直接打开[登录页](http://127.0.0.1:8765/index.html?p=登录&g=1&id=vmk39x)。

请通过 HTTP 访问，浏览器可能会限制本地文件的 iframe 和 Ajax 请求。按 `Ctrl+C` 停止服务。

## 导出内容

[页面目录](pages.json)记录页面路径和 ID。[导出清单](export_manifest.json)记录 Axure 运行时版本和本地资源。保留 `_assets/`、`_runtime/`、`data/`、`files/`、`plugins/` 和 `resources/` 的相对路径。

示例域名以 `.example` 结尾，原有内部文档链接已替换为演示地址。页面中的第三方产品名用于说明接口或兼容性。

“版本更新”页的两张图表使用本地 Axhub 脚本。断网时仍可查看，G2 的使用统计已关闭。

## 构建与发布

在 Git 工作区用 Node.js 运行 `node build.mjs`。构建会重建 `dist/`，把可点击的目录和样式放进入口页，合并子页面的公共脚本，并把页面、脚本、图片和样式放进按内容生成的版本目录。入口页每次检查更新，版本目录的浏览器缓存期为一年。播放器下载期间可以展开目录和选择页面，加载完成后会打开所选页面。新增原型资源需要先加入 Git 索引。

更新已上线的站点时，可从线上入口页的 `<base href>` 读取旧版本目录。构建时运行 `node build.mjs v/<旧版本号>`，把旧版本路径重定向到新版本，兼容尚未刷新的标签页。

用 `python3 -m http.server 8765 --bind 127.0.0.1 --directory dist` 可在本地检查打包后的首页和菜单。Cloudflare 的缓存响应头和重定向由托管环境处理。

在仓库根目录使用 Cloudflare CLI 发布到 [prototype.vtstrade.com](https://prototype.vtstrade.com/)。先执行 `cf deploy dist --dry-run`，核对 Worker 为 `lex-manager-prototype`，再执行 `cf deploy --prebuilt`。发布后刷新已打开的标签页，以切换到新版本。
