export const products = [
  { id: 'float', name: '无重力汽水', hint: '小心，整页都要飘起来了。' },
  { id: 'sunset', name: '一罐黄昏', hint: '开往傍晚六点半的列车，即将进站。' },
  { id: 'rain', name: '便携式雨季', hint: '雨来了，店员也醒了。' },
  { id: 'moon', name: '月亮碎片', hint: '在屏幕上划一划，带月亮去散步。' },
  { id: 'cats', name: '猫咪罐头', hint: '请往后站，下一班车全是猫。' },
  { id: 'crt', name: '昨天', hint: '信号接通，欢迎回到 1998 年。' },
  { id: 'odd', name: '不明物质', hint: '每次打开，宇宙都会出点小岔子。' }
] as const;

export type Effect = typeof products[number]['id'];
