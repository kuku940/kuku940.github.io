import type {FilmId} from './films';
import lantern from './lantern.svg?raw';
import saucer from './saucer.svg?raw';

// Standalone SVG prints, produced only by the static build. The landscape is
// shared across the five reels, like a set seen through different gels.
const skies:Record<FilmId,string[]>={
  whales:['#080f40','#284a99','#39c6c4','#ffbc7c'],
  blackout:['#040e23','#141c49','#4d4484','#f28252'],
  gravity:['#0c0a36','#381966','#ab4683','#ff8a65'],
  ufo:['#06193b','#145086','#1da698','#ffdd91'],
  snow:['#1d2057','#6859a2','#e495c9','#ffe0b4'],
};
const gold='#ffe699',ink='#11183e';
const round=(v:number)=>+v.toFixed(1);
const repeat=(n:number,f:(i:number)=>string)=>Array.from({length:n},(_,i)=>f(i)).join('');
function gradient(id:string,colors:string[]){
  return `<linearGradient id="${id}" x2="0" y2="1">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
}
function glow(id:string,color:string){
  return `<radialGradient id="${id}"><stop stop-color="${color}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;
}
function stars(){
  return [1.2,2.6,3.8].map((w,j)=>`<path fill="none" stroke="${['#ffe793','#fffcde','#cdfcff'][j]}" stroke-width="${w}" opacity=".85" d="${
    repeat([114,55,17][j],i=>'M'+(i*229+83*j)%718+' '+(i*i*13+i*47+5+167*j)%302+'h0')
  }"/>`).join('')+
    repeat(13,i=>`<use href="#star" transform="translate(${(i*167+50)%692} ${(i*41+66)%244+17}) scale(${round(.33+i%4*.19)})" fill="${i%3?gold:'#f3fffc'}"/>`);
}
function landscape(id:FilmId){
  const snow=id==='snow';
  return `
    <path fill="${snow?'#a0a4d7':'#384782'}" d="M0 261L35 247L74 265L155 223L204 275L271 298L379 271L409 282L550 218L587 233L646 203L720 246V420H0Z"/>
    <path fill="${snow?'#ffe8f2':'#b093b9'}" d="M91 256L155 223L195 265L160 247L136 251L143 240ZM490 245L550 218L587 233L561 230L570 243L534 231L517 246ZM593 230L646 203L686 227L654 217L640 223L643 214Z"/>
    <path fill="${snow?'#6a73a7':'#212d66'}" d="M0 216Q122 324 260 292T485 282Q554 286 720 224V420H0Z"/>
    <path fill="url(#water)" d="M0 310Q348 289 720 303V420H0Z"/>
    <path fill="none" stroke="#fff7bb" stroke-width="2.5" opacity=".6" d="${
      repeat(26,i=>'M'+(240+i*119%197)+' '+(302+i*23%75)+'h'+(4+i%4*9))
    }"/>
    <path fill="${snow?'#514981':'#111f4b'}" d="M0 263Q130 314 236 325L110 343L0 341ZM720 260L462 310Q679 320 720 310Z"/>
    <g fill="${snow?'#514981':'#111f4b'}">${repeat(16,i=>`<use href="#pine" transform="translate(${i<8?i*24:540+i%8*25} ${i<8?292+i*4:302-i%8*3}) scale(${round(.5+i*69%7*.07)})"/>`)}</g>
    <path fill="${snow?'#f6e9ff':'#0b1637'}" d="M0 328C116 289 266 411 411 365C557 317 576 382 720 305V420H0Z"/>
    <g fill="${snow?'#282c68':'#091531'}">${repeat(7,i=>`<use href="#pine" transform="translate(${[8,51,89,646,673,712,602][i]} ${347+i*33%32}) scale(${[1.95,1.4,.83,1.2,1.5,2.2,.7][i]})"/>`)}</g>
  `;
}
function whale(){
  return `
    <ellipse fill="url(#aqua)" opacity=".7" cx="356" cy="173" rx="323" ry="177"/>
    <path fill="none" stroke="#a2fff6" stroke-width="2.4" opacity=".6" d="M37 163Q226 -13 495 94T735 85M-40 190Q135 1 293 47"/>
    <g transform="translate(348 157) rotate(-9)" stroke="#86f8ff" stroke-linejoin="round" stroke-width="3">
      <path fill="url(#whale)" d="M-224 -5C-203 -82 -88 -103 30 -30C84 4 131 46 183 26Q172 -22 247 -49Q244 -4 205 27Q247 22 273 69Q204 84 182 45C94 93 10 40 -70 61C-165 88 -245 47 -224 -5Z"/>
      <path fill="#abf9ed" d="M-225 8Q-178 59 -55 26Q108 80 186 34Q104 73 14 54C-42 44 -121 100 -191 51Q-222 36 -225 8Z"/>
      <path fill="#2fa2ce" stroke="none" d="M-197 -28Q-113 -106 8 -35Q-123 -84 -197 -28Z"/>
      <path stroke="#43acce" stroke-width="2" fill="none" d="M-202 34Q-142 66 -65 35M-175 52Q-141 68 -93 49"/>
      <path d="M-58 19Q-40 106 48 115Q36 95 29 76Q12 34 -29 20" fill="url(#fin)"/>
      <path d="M-187 -1Q-179 8 -169 0" fill="none" stroke-width="5" stroke="#131945"/>
      <path d="M-166 -11L-120 -31L-58 -14L-17 -28L16 -7L65 22L128 35" fill="none" stroke="#fff7b6" stroke-width="1.5"/>
      <g stroke="none" fill="#ffe27f">${[[-166,-11],[-120,-31],[-58,-14],[-17,-28],[16,-7],[65,22],[128,35]].map(([x,y],i)=>`<use href="#star" transform="translate(${x} ${y}) scale(${i%2?.89:.5})"/>`).join('')}</g>
      <path fill="#a5faff" stroke="none" d="M-132 -64Q-163 -97 -185 -78Q-184 -116 -132 -64Q-93 -135 -87 -86Q-104 -106 -132 -64"/>
    </g>
    <g transform="translate(254 364) rotate(-8)" stroke="${ink}" stroke-width="4">
      <path fill="#fff5cd" d="M-34 10Q-25 -20 0 -19Q21 -17 25 12Q47 23 64 14Q79 4 78 17Q68 38 13 24Q-46 30 -34 10"/>
      <path fill="#fff6df" d="M-32 -35L-36 -64L-13 -51Q0 -55 15 -51L34 -65L31 -32Q27 -12 0 -13Q-29 -12 -32 -35Z"/>
      <path d="M-26 -21Q33 -5 51 -30L67 -23L62 -16Q30 -1 -26 -10Z" fill="#fc753a"/>
      <path d="M-9 -46V-36M1 -46V-36" stroke="#faab61" stroke-width="7"/>
    </g>
  `;
}

function blackout(){
  return `
    <path fill="#070f32" opacity=".56" d="M0 0H720V420H0Z"/>
    <ellipse cx="216" cy="231" rx="198" ry="163" fill="url(#lamp)" opacity=".86"/>
    <g stroke="${ink}" stroke-width="6" transform="translate(112 195) rotate(-13 110 54)">
      <path d="M-118 51Q-41 137 44 47M195 50Q311 29 353 79" stroke="#ffbb49" stroke-width="12" fill="none"/>
      <rect x="24" y="11" width="66" height="76" rx="17" fill="#ffda5d"/>
      <path d="M46 31V41M69 31V41M47 58Q56 69 66 58M113 37H148M113 58H149" fill="none"/>
      <path d="M144 15H184Q207 15 207 50Q207 83 182 83H144Z" fill="#ff794b"/>
      <path d="M163 27V70" stroke="#ffdf8e"/>
    </g>
    <path fill="#fff7bf" opacity=".33" d="M501 347L215 310L112 147L505 319Z"/>
    <g fill="#ffec79">${repeat(13,i=>`<use href="#star" transform="translate(${120+i*91%285} ${103+i*71%212}) scale(${round(.45+i%4*.22)})"/>`)}</g>
    ${lantern.replace('<svg ','<svg x="365" y="68" width="370" height="352" ')}
  `;
}
function ufo(){
  return `
    <ellipse cx="365" cy="165" rx="234" ry="190" fill="url(#aqua)"/>
    <path d="M325 132L198 391Q364 442 529 391L404 132Z" fill="#8ffbcc" opacity=".43"/>
    <path d="M333 145L270 390L367 404L345 133M401 132L482 375L427 370L380 131Z" fill="#c4fc91" opacity=".4"/>
    ${saucer.replace('<svg ','<svg x="224" y="14" width="282" height="167" ')}
    <g transform="translate(360 254) rotate(15)" stroke-linejoin="round" stroke-linecap="square" fill="none">
      <circle r="87" fill="url(#lamp)"/>
      <path d="M-6 -43V42M8 -16L45 6" stroke="${ink}" stroke-width="28"/>
      <path d="M-6 -43V42M8 -16L45 6" stroke="#ffe672" stroke-width="16"/>
    </g>
    <path fill="none" d="M18 294Q199 388 159 297C116 263 72 298 113 322Q180 359 218 270" stroke="#fff3c8" stroke-width="4" stroke-dasharray="4 13"/>
    <g transform="translate(119 198) scale(1.25) rotate(-13)" stroke="${ink}" stroke-linejoin="round" stroke-width="4">
      <path d="M4 23L106 4L68 71L48 46L27 63L29 39Z" fill="#fff5d1"/>
      <path d="M29 39L106 4L45 45L27 63Z" fill="#ff824a"/>
      <path d="M48 46L68 71L85 42" fill="#ffc846"/>
    </g>
  `;
}
function gravity(){
  return `
    <g transform="translate(360 183) rotate(-16)">
      <circle r="233" fill="url(#flare)"/>
      <ellipse rx="285" ry="100" fill="none" stroke="#f8b4e7" stroke-width="2" stroke-dasharray="45 5 3 16"/>
      <ellipse rx="231" ry="49" fill="#f86655" stroke="#ffb766" stroke-width="7"/>
      <circle r="112" fill="#ff814b"/><circle r="101" fill="#ffce5e"/><circle r="91" fill="#fff2aa"/>
      <circle r="83" fill="#090c28"/>
      <path d="M-249 -10Q-222 9 24 -1Q228 -2 249 -12C215 89 -201 91 -249 -10" fill="#ff7249"/>
      <path d="M-245 -13Q-211 37 245 -10Q223 31 21 44C-192 53 -243 0 -245 -13" fill="#ffcb64"/>
      <path d="M-217 -1Q-21 46 208 1M-105 -85Q-44 -145 30 -124M-187 67Q-132 91 -72 84" stroke="#fff5b3" stroke-width="5" fill="none"/>
      <g fill="#fff7af"><use href="#star" transform="translate(-192 -60) scale(1.6)"/><use href="#star" transform="translate(143 88) scale(2)"/></g>
    </g>
    <g stroke="${ink}" stroke-width="5" stroke-linejoin="round">
      <g transform="translate(180 48) rotate(26)"><path fill="#f97480" d="M-20 -25H20V26L0 14L-20 26Z"/><use href="#star" fill="#fff7b3" stroke="none"/></g>
      <g transform="translate(550 250) rotate(-27)"><rect fill="#fff8dd" x="-32" y="-23" width="64" height="46" rx="5"/><path d="M-31 -20L0 4L31 -20" fill="#ffe265"/><circle fill="#ff7458" r="8"/></g>
    </g>
  `;
}
function snow(){
  return `
    <circle cx="246" cy="119" r="148" fill="url(#lamp)"/>
    <circle cx="246" cy="119" r="68" fill="#fff7c0"/>
    <path d="M0 371Q157 298 342 347T720 338V420H0Z" fill="#faf3ff"/>
    <g fill="#9db6ec" transform="translate(177 410) rotate(18)">
      ${repeat(5,i=>`<g transform="translate(${i*27} ${-i*20+(i%2)*15}) scale(${round(1-i*.12)})"><ellipse rx="12" ry="8"/><circle cx="-10" cy="-10" r="4"/><circle cy="-14" r="4"/><circle cx="10" cy="-10" r="4"/></g>`)}
    </g>
    <g transform="translate(446 260) rotate(-9)" stroke-linejoin="round">
      <ellipse rx="114" ry="14" cy="109" fill="#aeace7"/>
      <path d="M-52 19L-120 -45L-116 -67M-120 -45L-147 -52M68 35L119 3L129 -20M119 3L144 9" stroke="#4c2f54" stroke-width="9" fill="none"/>
      <g fill="#c1e7ff" stroke="${ink}" stroke-width="5"><circle cy="27" r="79"/><circle cy="-75" r="61"/></g>
      <circle cy="18" cx="-9" r="67" fill="#fff9ec"/><circle cy="-80" cx="-7" r="52" fill="#fff9ec"/>
      <path fill="#ff7049" stroke="${ink}" stroke-width="5" d="M-50 -43Q-18 -24 48 -41L67 -22Q90 -18 126 -37L153 -7Q104 23 64 10L69 39L34 44L30 -12Q-14 0 -53 -15Z"/>
      <path d="M-52 -33L-23 -25M43 19L64 16M115 -27L136 -3" stroke="#ffcd54" stroke-width="8"/>
      <g fill="${ink}"><circle cy="-83" cx="-40" r="5"/><circle cy="-83" cx="5" r="5"/><circle cy="22" cx="-14" r="7"/><circle cy="55" cx="-14" r="7"/></g>
      <path fill="#ff9634" stroke="${ink}" stroke-width="4" d="M-19 -76L-67 -69L-18 -61Q-8 -68 -19 -76Z"/>
      <path fill="#ffbcbd" d="M8 -66h12" stroke="#ffaeae" stroke-width="8"/>
    </g>
    <path stroke="#fff" stroke-width="7" d="${repeat(53,i=>'M'+(i*131%720)+' '+(i*i*69%402)+'h0')}"/>
  `;
}
const scenes={whales:whale,gravity,ufo,snow,blackout};
export function illustrate(id:FilmId){
  const palette=skies[id];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 420" stroke-linecap="round">
    <defs>
      ${gradient('sky',palette)}
      ${gradient('water',[palette[3],palette[1]])}
      ${gradient('whale',['#5882f0','#2545ad','#70cfdd'])}
      ${gradient('fin',['#77f5dc','#4380cd'])}
      ${glow('aqua','#53fbff')}${glow('lamp','#ffde79')}${glow('flare','#ff5c67')}
      <path id="pine" d="M0 -79L-16 -44L-7 -46L-23 -24L-12 -26L-29 -4L-3 -9V10H3V-9L29 -4L12 -26L23 -24L7 -46L16 -44Z"/>
      <path id="star" d="M0 -15Q1 -1 12 0Q1 1 0 15Q-1 1 -12 0Q-1 -1 0 -15Z"/>
    </defs>
    <path d="M0 0H720V420H0Z" fill="url(#sky)"/>
    ${stars()}${landscape(id)}${scenes[id]()}
  </svg>`.replace(/>\s+</g,'><');
}
