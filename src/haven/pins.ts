// Enamel miniatures for the guidebook. Coordinates are local to each pin,
// so the large drawing and the little stamp always depict the same object.
const ink='#192449',milk='#fff7d2',red='#ff6845',blue='#70d4fb',jade='#5adcbf',
  royal='#5364be',gold='#ffca44',pink='#ff97a2',violet='#ae95f7';
const path=(d:string,fill='none',stroke=ink,width=3)=>'<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>';
const dot=(x:number,y:number,r:number,fill:string,edge=ink)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+edge+'"/>';
const star=(x:number,y:number,r:number,fill=gold)=>'<g transform="translate('+x+' '+y+') scale('+r/10+')">'+
  path('M0 -11Q1 -2 10 0Q2 1 0 11Q-1 2 -10 0Q-2 -1 0 -11Z',fill,ink,2)+'</g>';
const glint=(d:string)=>path(d,'none','#fff',3.8);
const shine=star(34,-26,8)+star(-38,15,5,milk);
const windowpane=(x:number)=>path('M'+x+' -13h10v11h-10Z',milk);
const wheel=(x:number,y:number)=>dot(x,y,10,royal)+dot(x,y,4,gold);
const plume=path('M-5 -24C-18 -26 -2 -31 -14 -35Q-5 -40 -3 -36Q2 -44 10 -39Q22 -43 24 -36Q28 -30 19 -29Q17 -23 10 -27Q4 -23 0 -26',milk);
const blossom=(x:number,y:number,s:number,color:string)=>
  '<g transform="translate('+x+' '+y+') scale('+s+')">'+
  path('M-5 -10C-1 -23 11 -17 10 -7C23 -7 20 6 11 7C15 18 2 21 -2 11C-11 21 -21 11 -13 3C-25 -3 -15 -16 -5 -10Z',color)+dot(0,0,5,gold)+'</g>';
const whale=(color:string)=>path('M-43 6Q-43 -21 -20 -22C1 -24 10 7 22 -2C20 -14 28 -24 39 -23Q40 -13 35 -7Q44 -7 47 2Q36 10 25 5C18 31 -43 41 -43 6Z',color)+
  path('M-42 10Q-16 22 20 12C6 30 -38 34 -42 10Z',milk,'none')+
  path('M-8 4Q-1 10 10 16Q-7 23 -11 9',color)+dot(-29,1,3,ink)+path('M-42 7Q-34 12 -30 8')+glint('M-32 -13Q-25 -19 -17 -17');
const moon=path('M23 -26C10 -12 12 14 39 17C19 51 -33 45 -39 8Q-44 -32 -6 -39Q13 -40 23 -26Z',gold)+
  path('M-33 13C-24 28 4 34 22 16L32 20C16 39 -17 43 -33 13Z','#f1943d','none')+
  path('M-26 -1Q-21 6 -16 0M-8 1Q-3 7 2 1')+glint('M-29 -15Q-23 -28 -10 -30')+star(32,-10,12,milk)+star(42,-34,6,blue);
const engine=plume+path('M-36 14V-22H-5V-9H26Q33 -7 33 1V14Z',red)+
  path('M-40 -20Q-39 -29 -32 -29H-8Q-1 -29 -1 -20Z',royal)+windowpane(-26)+
  path('M14 -9L11 -23H25L22 -9ZM9 -23V-28H27V-23Z',royal)+
  path('M-38 9H34L43 21H-38Z',gold)+path('M1 -6V6M23 -5V6','none',milk)+dot(33,1,5,gold)+
  wheel(-24,22)+wheel(0,22)+wheel(23,22)+path('M-25 22H22','none',milk,3)+star(39,-18,7);
const peak=path('M-45 30L-22 -20L-10 -10L7 -40L43 30Z',jade)+
  path('M-6 -17L7 -40L22 -10L11 -15L6 -10L0 -18Z',milk)+
  path('M-17 29V18A17 17 0 0 1 17 18V29Z',milk)+path('M-11 29V18A11 11 0 0 1 11 18V29Z',royal)+
  path('M-14 39L-4 24M14 39L4 24M-10 34H10')+dot(0,15,3,gold,'none')+
  path('M-33 27L-39 27L-33 14L-37 14L-30 -1L-22 14H-25L-20 27Z','#44a788')+star(-27,-29,9);
const post=path('M-34 32V-7L0 -34L34 -7V32Z',milk)+
  path('M-42 -9L-1 -42L43 -9L35 -2L-1 -29L-35 -2Z',red)+
  path('M-21 32V11H-6V32Z',royal)+dot(16,19,9,blue)+path('M-15 -12H15V6H-15ZM-15 -12L0 0L15 -12',gold)+
  path('M42 31H-42','none',ink,4)+star(32,-31,7);
const satellite='<g transform="rotate(-21)">'+path('M-45 -15H-18V15H-45ZM18 -15H45V15H18Z',royal)+
  path('M-36 -14V15M-27 -14V15M26 -14V15M36 -14V15M-44 0H-19M19 0H44','none',blue,2.5)+
  path('M-17 -14H17V14H-17ZM-10 -14V-22H10V-14Z',gold)+
  path('M-16 -37Q0 -32 16 -37Q12 -18 0 -21Q-12 -19 -16 -37Z',milk)+dot(0,0,8,blue)+path('M0 14V27')+dot(0,29,4,red)+'</g>'+star(-31,-19,8)+star(32,27,6);
const race=path('M-41 19L-38 -3L-26 -6L-15 -24H14L27 -7L41 0L44 18Z',red)+
  path('M-17 -6L-10 -18H11L21 -6Z',blue)+path('M2 -18V-6M-34 4H-21','none',milk)+
  path('M-10 0H14L6 5H14L-4 13L0 7H-10Z',gold,'none')+wheel(-25,18)+wheel(26,18)+dot(36,5,4,milk)+shine;
const tower=path('M-26 37L-4 -10H4L26 37H15L9 25H-9L-15 37Z',milk)+
  path('M-11 22L9 5M11 22L-9 5M0 -10V-19')+dot(0,-18,9,red)+
  [-1,1].map(x=>'<g transform="scale('+x+' 1)">'+path('M17 -31Q28 -18 17 -5M26 -39Q46 -18 26 3','none',ink,7)+
    path('M17 -31Q28 -18 17 -5M26 -39Q46 -18 26 3','none',jade,3)+'</g>').join('')+star(32,20,8);
const flowers=path('M-9 37Q-32 25 -26 7Q-8 12 -5 26M3 35Q6 9 28 8Q19 38 3 35Z',jade)+
  path('M0 36V-10M-19 2Q-14 18 0 36Q19 17 22 1')+blossom(-24,-2,.86,pink)+blossom(22,0,.84,blue)+blossom(0,-20,1,milk)+star(33,-22,6);
const lantern=path('M-14 -22V-29A14 14 0 0 1 14 -29V-22','none',ink,5)+
  path('M-23 -17H23L20 26H-20Z',gold)+path('M-27 -17L-20 -27H20L27 -17ZM-27 25H27V33H-27Z',red)+
  star(0,4,15,milk)+glint('M-15 -10L-13 10')+star(-37,-9,7)+star(34,18,8);
const ufo=path('M-26 2A26 26 0 0 1 26 2Z',jade)+glint('M-16 -10Q-12 -19 -2 -19')+
  path('M-24 -1Q-46 0 -45 10C-44 29 44 29 45 10Q46 0 24 -1Z','#ff9652')+
  [-30,-10,10,30].map(x=>dot(x,9,4,milk)).join('')+path('M-13 22Q0 38 13 22Z',blue)+shine;
const gravity=dot(0,0,32,red)+dot(0,0,26,'#23214b')+path('M-28 -1Q-58 16 -42 18Q-11 24 29 -2Q58 -24 27 -17L31 -12Q35 -14 38 -13Q5 7 -35 12L-26 5Z',gold)+star(-33,-23,7,milk)+star(28,28,9,pink);
const snow=dot(0,16,23,milk)+dot(0,-15,18,milk)+path('M-18 -17L-15 -32Q-10 -44 10 -37Q17 -32 18 -17Z',royal)+
  dot(9,-38,6,gold)+dot(-6,-10,2.2,ink)+dot(6,-10,2.2,ink)+
  path('M-21 -2Q-3 4 20 -3L20 6L14 8L20 21L12 26L5 9L-20 7Z',red)+dot(-2,19,2,ink)+dot(-2,29,2,ink)+shine;
const cloud=path('M-7 34L-5 -4H5L7 34ZM0 19L15 6M-2 14L-14 4',gold)+
  path('M-26 6C-44 2 -43 -20 -28 -22C-29 -37 -5 -46 4 -33C18 -41 33 -26 28 -18C48 -14 40 9 24 7Z',milk)+
  path('M-12 -11Q-8 -4 -4 -11M6 -11Q10 -4 14 -11')+path('M-25 37Q-15 24 1 33Q15 23 26 37Z',jade)+shine;
const sunset=path('M-24 35H2M-13 35V-15Q-13 -39 8 -38Q25 -37 22 -14','none',ink,7)+
  path('M-13 36V-15Q-13 -38 8 -38Q25 -37 22 -14','none',royal,3)+dot(19,2,17,gold)+
  path('M-2 -8L10 -20H28L40 -8Z',red)+glint('M10 1L11 6')+star(-34,-6,10)+star(31,31,6,milk);
const mushroom=path('M-25 34L-17 -8H-4L1 34Z',milk)+path('M-44 0C-41 -52 16 -50 18 0Z',violet)+
  dot(-26,-14,6,milk,'none')+dot(-7,-24,5,milk,'none')+path('M11 34L15 7H26L32 34Z',milk)+
  path('M0 13C-1 -20 40 -22 42 13Z',blue)+dot(16,3,4,milk,'none')+star(31,-27,10);
const flag=path('M-24 35V-34','none',ink,6)+dot(-24,-36,5,gold)+
  path('M-23 -30Q-7 -39 11 -28Q25 -19 39 -25L25 -10L33 6Q11 10 0 0Q-10 -7 -23 -2Z',red)+
  path('M-16 -21L17 -23L3 -9L-2 -16L-16 -21ZM-3 -15L17 -23',milk,ink,1.5)+
  path('M-39 36Q-34 23 -22 25Q-12 21 -3 36Z',jade)+star(17,24,11);
const pins:Record<string,string>={
  moon,'star-rail':engine,whale:peak,binary:post,galaxy:satellite,race,radio:tower,particles:flowers,
  hole:whale(blue)+path('M-13 -26Q-15 -37 -25 -32M-10 -25Q-6 -39 3 -37','none',ink,3),
  'gift-whales':whale(royal)+star(2,-23,10)+star(16,-34,5,milk)+star(-14,1,5,milk),
  'gift-blackout':lantern,'gift-ufo':ufo,'gift-gravity':gravity,'gift-snow':snow,
  cloud,light:sunset,rain:mushroom,plane:flag
};
export function pin(id:string){
  return '<svg viewBox="-52 -52 104 104" aria-hidden="true" fill="none" stroke-linejoin="round" stroke-linecap="round" stroke-width="3">'+pins[id]+'</svg>';
}
