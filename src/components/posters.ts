// Static vector artwork. Coordinates are in a shared 480 × 270 frame.
const ink='#111e43', paper='#fff9e5', gold='#ffda50', mint='#aff1d9', lilac='#cbb9ff', blue='#97dfff', coral='#ff9263';
const star='<path d="M0 -16Q1 -1 13 0Q1 1 0 16Q-1 1 -13 0Q-1 -1 0 -16Z"/>';
const flash='<path d="M-3-55H34L8-10H35L-23 58L-10 12H-37Z" fill="#ffda50"/>';
const part=(x:number,y:number,art:string,scale=1,tilt=0)=>`<g transform="translate(${x} ${y}) rotate(${tilt}) scale(${scale})">${art}</g>`;
const repeat=(n:number,draw:(i:number)=>string)=>Array.from({length:n},(_,i)=>draw(i)).join('');
const palette={orange:[gold,'#ff8c39'],ice:['#7dedf4','#3685df'],violet:[lilac,'#8565e6'],red:['#ff9572','#ff5436']};
function cube(color:keyof typeof palette){
  const [face,shade]=palette[color];
  return `<path d="M0-36L32-18V18L0 36L-32 18V-18Z" fill="${face}"/>
    <path d="M0 0L32-18V18L0 36Z" fill="${shade}"/>
    <path d="M0-36L32-18L0 0L-32-18Z" fill="${paper}"/>`;
}
function bot(color:string){
  return `<path d="M-55 0L-51-64L-19-43H20L51-64L55 0" fill="${color}"/>
    <rect x="-65" y="-38" width="130" height="89" rx="34" fill="${color}"/>
    <path d="M-49-23Q-43-30-30-30H-12" stroke="${paper}"/>
    <rect x="-50" y="-17" width="100" height="52" rx="24" fill="${ink}"/>
    <path d="M-27 1V13M27 1V13" stroke="${paper}" stroke-width="9"/>
    <path d="M-9 11Q-4 19 0 12Q5 19 9 11" stroke="${paper}" stroke-width="3"/>
    <path d="M-41 17H-35M41 17H35" stroke="#ff9563"/>`;
}
const sheet=`<rect x="-62" y="-80" width="124" height="160" rx="10" fill="${paper}"/>
  <path d="M-40-50H4M-40-27H38M-40-4H26M-40 19H39M-40 42H-2" stroke-width="7"/>`;
const loop=`<path d="M-102 21A104 104 0 0 1 41-95L52-112L69-62L16-52L28-71A79 79 0 0 0-79 21Z" fill="${gold}"/>`;
// Embedded SVGs inherit the site's color-scheme, including manual theme changes.
const nightPaper:Record<string,string>={
  [blue]:'#17395d',[mint]:'#104145',[lilac]:'#332f62',[gold]:'#4a3530',
  '#ffb392':'#4c2d39','#ffba91':'#502f38','#b6baff':'#2d345f'
};
function poster(bg:string,art:string){
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 270" width="960" height="540">
    <style>@media (prefers-color-scheme:dark){
      .paper{fill:${nightPaper[bg]??'#17395d'}} #dots circle{fill:#c5d3fc} .orbit{opacity:.56}
    }</style>
    <defs><pattern id="dots" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="1.6" fill="${ink}" opacity=".17"/></pattern></defs>
    <path class="paper" fill="${bg}" d="M0 0H480V270H0Z"/>
    <path fill="url(#dots)" d="M0 0H181L0 116ZM480 270H290L480 148Z"/>
    <ellipse class="orbit" cx="240" cy="135" rx="294" ry="81" transform="rotate(-21 240 135)" fill="none" stroke="${paper}" stroke-width="3" stroke-dasharray="14 9"/>
    <g fill="${paper}">${part(79,86,star,1.3)}${part(388,177,star,1.4)}${part(331,38,star,.65)}${part(115,213,star,.8)}</g>
    <g fill="${ink}">${part(65,179,star,.58)}${part(404,71,star,.75)}${part(144,33,star,.48)}${part(346,234,star,.45)}</g>
    <ellipse cx="246" cy="237" rx="94" ry="8" fill="${ink}" opacity=".13"/>
    <g fill="none" stroke="${ink}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">${art}</g>
  </svg>`;
}

export const posters:Record<string,string>={
  'redis-avalanche':poster(mint,part(232,132,`
    ${repeat(3,i=>part(0,48-i*43,`<path d="M-97-9V12L0 53L97 12V-9" fill="#e54134"/>
      <path d="M-97-9L0-50L97-9L0 32Z" fill="#ff7d54"/><path d="M0 32V53M-79-8L-22-33" stroke-width="4"/>`))}
    <path d="M-49-56L-4-74L46-54L0-34Z" fill="${paper}"/>`,.98,-7)+part(304,150,flash,1.18,8)),
  'jvm-gc':poster(lilac,part(245,146,`
    <path d="M-66-36H66L52 79H-52Z" fill="#62e5d1"/>
    <path d="M-45-14L-39 56M-18-14L-16 56M13-14L11 56M42-14L36 56"/>
    <path d="M-80-57H80V-33H-80Z" fill="${paper}"/>`,1,8)+
    part(181,72,cube('orange'),.93,-14)+part(258,51,cube('red'),.69,12)+part(324,82,cube('ice'),.62,24)),
  'thread-pool':poster(blue,part(228,138,`
    ${repeat(3,i=>part(-60,-53+i*53,`<path d="M-91 0H55" stroke-width="4"/>
      ${repeat(3,j=>part(-78+j*43,0,cube((['orange','red','violet'] as const)[i]),.55))}`))}
    ${repeat(4,i=>part(62,0,repeat(5,j=>`<path d="M${j*20-40}-65V-83" stroke-width="8"/>`),1,i*90))}
    <rect x="-4" y="-65" width="132" height="130" rx="12" fill="#576bea"/>
    <rect x="7" y="-56" width="108" height="109" rx="9" fill="${ink}"/>${part(61,2,bot(gold),.68)}`,1,-8)),
  saga:poster('#ffba91',part(240,135,loop+part(0,0,loop,1,180),1,-13)+
    part(238,134,sheet,.9,10)+`<circle cx="279" cy="179" r="34" fill="#63e6bc"/><path d="M263 178L275 190L297 166" stroke-width="8"/>`),
  'retry-storm':poster('#b6baff',part(240,135,loop+part(0,0,loop,1,180),1,25)+
    `<path d="M193 159A33 33 0 0 1 190 93A48 48 0 0 1 282 98A31 31 0 0 1 286 159Z" fill="${paper}"/>`+
    part(241,161,flash,.91)+`<path d="M135 140L121 162M160 157L145 180M329 104L342 82M355 119L368 97"/>`),
  attention:poster(gold,part(240,134,`
    <path d="M-132 0Q0-146 132 0Q0 146-132 0Z" fill="${paper}"/>
    <circle r="67" fill="#69dcff"/><circle r="47" fill="#5564d7"/><circle r="35" fill="${ink}"/>
    <g fill="${paper}" stroke="none">${part(-16,-17,star,1.8)}<circle cx="19" cy="9" r="8"/></g>
    <path d="M0-84V-103M-55-73L-66-92M55-73L66-92M0 84V103M-55 73L-66 92M55 73L66 92"/>`,1,-10)),
  rag:poster(mint,part(194,139,sheet,1,-17)+part(230,128,sheet,1,7)+
    `<path d="M304 158L362 213Q375 229 354 235L290 175Z" fill="#ff8450"/>
    <circle cx="266" cy="129" r="65" fill="${gold}"/><circle cx="266" cy="129" r="51" fill="#83eaff"/>
    <path d="M237 130H296M244 109H281M244 151H272" stroke-width="7"/><path d="M232 110Q241 93 258 91" stroke="${paper}"/>`),
  'react-agent':poster('#ffb392',part(215,136,bot(gold),1.49,-9)+part(310,150,`
    <path d="M-12-19A36 36 0 0 1-18-85V-53L0-42L18-53V-85A36 36 0 0 1 12-19L17 66A17 17 0 1 1-17 66Z" fill="#87ebf7"/>
    <circle cy="64" r="6" fill="${paper}"/>`,1,32)),
  'agent-team':poster(blue,`<path d="M235 78L123 180H359L235 78Z" stroke-dasharray="9 9"/>`+
    part(237,79,bot(gold),1)+part(136,184,bot('#ff9164'),.92,-13)+part(343,179,bot(lilac),.92,13)),
  'context-budget':poster(lilac,part(240,152,`
    <path d="M-124 39V0A124 124 0 0 1 124 0V39Q124 63 98 63H-98Q-124 63-124 39Z" fill="${paper}"/>
    <path d="M-98 0A98 98 0 0 1 98 0" stroke="#53ddad" stroke-width="27"/>
    <path d="M-48-85A98 98 0 0 1 98 0" stroke="${gold}" stroke-width="27"/>
    <path d="M66-73A98 98 0 0 1 98 0" stroke="#ff694a" stroke-width="27"/>
    ${repeat(9,i=>part(0,0,'<path d="M0-70V-83" stroke-width="4"/>',1,-90+i*22.5))}
    <path d="M-12-4L70-61L8 13Z" fill="#ff694a"/><circle r="16" fill="${ink}"/>
    ${repeat(5,i=>`<rect x="${i*26-61}" y="31" width="17" height="14" rx="2" fill="${i===4?paper:ink}" stroke-width="3"/>`)}`,1,-7))
};

// Keep article metadata and sharing images independent of the catalog artwork.
export function catalogCover(cover:string|undefined){
  if(cover==='stack')return '/orbits/takeoff.webp';
  const design=cover?.match(/^\/articles\/([a-z-]+)\.png$/)?.[1];
  return design && Object.hasOwn(posters,design) ? '/orbits/'+design+'.svg' : cover;
}
