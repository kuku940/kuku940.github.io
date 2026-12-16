export const catalog = {
  json:{name:'JSON 格式化',group:'数据与文本',keywords:'校验 压缩 美化 缩进',modes:['格式化','压缩'],
    sample:'{"mission":"Orbit Lab","pilot":"xiaoyu","active":true,"orbit":{"altitude":408,"unit":"km"},"modules":["Sky","Mars","Night"]}'},
  yaml:{name:'YAML 互转',group:'数据与文本',keywords:'JSON 配置 yml',modes:['YAML → JSON','JSON → YAML'],
    sample:'mission: Orbit Lab\npilot: xiaoyu\nactive: true\nmodules:\n  - Sky\n  - Mars'},
  diff:{name:'文本对比',group:'数据与文本',keywords:'差异 比较 diff',modes:['按行','按字符'],
    sample:'Orbit Lab\nstatus: ready\naltitude: 408 km',second:'Orbit Lab\nstatus: in flight\naltitude: 420 km'},
  base64:{name:'Base64 编解码',group:'编码与摘要',keywords:'UTF-8 base64url',modes:['编码','解码'],sample:'你好，轨道实验室！'},
  url:{name:'URL 编解码',group:'编码与摘要',keywords:'URI percent encode decode',modes:['编码','解码'],sample:'不卜博客 / 轨道实验室'},
  hash:{name:'哈希摘要',group:'编码与摘要',keywords:'hash SHA-256 SHA-384 SHA-512',modes:['SHA-256','SHA-384','SHA-512'],sample:'Orbit Lab'},
  time:{name:'时间戳转换',group:'时间与生成',keywords:'Unix timestamp UTC 北京时间 日期',modes:['秒','毫秒','日期时间']},
  uuid:{name:'UUID 生成',group:'时间与生成',keywords:'随机 ID GUID v4 批量',modes:['小写','大写']},
  qr:{name:'二维码生成',group:'时间与生成',keywords:'QR code PNG',modes:['256 px','512 px','1024 px'],sample:'https://kuku940.github.io/'}
};
