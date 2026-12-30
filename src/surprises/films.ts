// The screening room is a second entrance to the existing five encounters.
// Slugs match the original preview links and keepsake keys.
export const films=[
  {
    id:'whales',title:'鲸落星河',length:11,tint:'#80e9ed',gift:'星鲸',
    story:'小猫把海画在天上。夜里，一头鲸鱼游过屋顶，背上还挂着没擦干净的星星。',
    hint:'等鲸鱼游近，轻点它的背。',
    alt:'一头背负星座的蓝鲸跃过山谷，湖边的小猫仰头看它。'
  },{
    id:'blackout',title:'谁关了星星',length:9,tint:'#ffce68',gift:'小提灯',
    story:'营地突然停电了。小猫拎着灯沿电线找过去，发现插头正在草丛里装萤火虫。',
    hint:'跟着手电筒找一找，接上插头。',
    alt:'小猫举起手电筒，光束照亮草丛里一对分开的插头。'
  },{
    id:'ufo',title:'借走一个字',length:8,tint:'#91f3b6',gift:'小飞碟',
    story:'飞碟少了一根天线，顺手借走了「卜」。邮差折了一架纸飞机，追到云层上面去讨。',
    hint:'趁飞碟还没跑远，敲敲驾驶舱。',
    alt:'绿色的光束托起一个卜字，纸飞机从侧面赶来。'
  },{
    id:'gravity',title:'黑洞的喷嚏',length:6,tint:'#ffa18a',gift:'袖珍黑洞',
    story:'引力把书签、信封和星星卷进了同一个口袋。里面有根羽毛，挠得黑洞鼻子发痒。',
    hint:'轻点画面中央的黑洞，给它挠痒。',
    alt:'一圈发亮的粉色星尘环绕黑洞，书签和星星被卷了进去。'
  },{
    id:'snow',title:'雪地上的来信',length:10,tint:'#dbc3ff',gift:'围巾雪人',
    story:'雪把山谷铺成了一张信纸。小猫一脚一脚地写，雪人读到最后，才知道那是一句早安。',
    hint:'点点空白的雪地，留下一串爪印。',
    alt:'戴红围巾的雪人站在月光下，一串猫爪印通向远山。'
  }
] as const;
export type FilmId=typeof films[number]['id'];
