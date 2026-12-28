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

“版本更新”页的 Axhub 图表插件会尝试从外部 CDN 加载脚本。断网时仍可查看原型页面，动态图表可能不可用。
