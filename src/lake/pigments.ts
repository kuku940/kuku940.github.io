export const pigments=[
  {name:'琥珀金',thread:'#ffdf79',light:'#ffac4b'},
  {name:'极光青',thread:'#81ffe2',light:'#31ede3'},
  {name:'晚霞粉',thread:'#ffb6dc',light:'#ff64ab'}
] as const;

export type Artwork={lines:number[][][],name:string,ink:number};
