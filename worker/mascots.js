/* Original, self-contained, stylized miniature office for the task dashboard.
   No licensed artwork or external asset dependencies. All motion is tied to supplied state. */
const hqMascotRoster=[
 {name:'Оркестратор',role:'Координация',kind:'wide',shell:'#a57d50',shadow:'#314739',highlight:'#e0b97b',visor:'#426b4a',color:'#63856a',accent:'#d5b778',prop:'desk'},
 {name:'Архитектор',role:'Архитектор',kind:'tall',shell:'#45566b',shadow:'#1a2939',highlight:'#8799a0',visor:'#95e5df',color:'#526c81',accent:'#d3b374',prop:'blueprint'},
 {name:'Дизайнер',role:'Дизайнер',kind:'tower',shell:'#d8a13e',shadow:'#8b4e29',highlight:'#ffde91',visor:'#dcf9cb',color:'#c08b4c',accent:'#61aa8a',prop:'palette'},
 {name:'Тестировщик',role:'Тестировщик',kind:'round',shell:'#daba74',shadow:'#857047',highlight:'#fff0b8',visor:'#c6f3e4',color:'#659284',accent:'#6d9682',prop:'check'},
 {name:'Маркетолог',role:'Маркетолог',kind:'oval',shell:'#c07754',shadow:'#6e3e36',highlight:'#efb58d',visor:'#ffe3b4',color:'#97705d',accent:'#e9bf6e',prop:'growth'},
 {name:'Редактор',role:'Копирайтер',kind:'book',shell:'#9bacaa',shadow:'#405e5d',highlight:'#e8e9d6',visor:'#bdfae1',color:'#679d94',accent:'#cfa66f',prop:'write'},
 {name:'Аналитик',role:'Аналитик-монтажёр',kind:'wide',shell:'#83955e',shadow:'#425839',highlight:'#d1d79a',visor:'#d1faea',color:'#81987d',accent:'#b4bfd1',prop:'timeline'}
];
let hqMascotSerial=0;
function hqMascotSpec(index){const n=Number(index)||0;const base=hqMascotRoster[n]||hqMascotRoster[0];return {...base,kind:officePrefs.characters[n]?.kind||base.kind}}
function hqMascotState(state){
 const s=String(state||'').toLowerCase();
 if(['working','in_progress','active','running','в работе','работает'].includes(s))return 'work';
 if(['idle','available','free','филонит','отдыхает'].includes(s))return 'idle';
 if(['done','complete','completed','готово'].includes(s))return 'done';
 if(['waiting','review','needs_input','ожидание','проверка'].includes(s))return 'wait';
 if(['paused','blocked','queued','scheduled','отложено'].includes(s))return 'pause';
 return 'unknown';
}
function hqMascotAction(action,r,state){
 if(state!=='work')return 'still';
 const a=String(action||'').toLowerCase();
 if(/ищ|поиск|search|research|исслед|browse|сбор/.test(a))return 'search';
 if(/дума|план|think|архитект|plan|проектир/.test(a))return 'think';
 if(/дизайн|design|визуал|арт|рису|макет|анимац/.test(a))return 'design';
 if(/тест|провер|test|qa|verify|audit|валид/.test(a))return 'test';
 if(/копира|текст|write|редактир|писа|writing/.test(a))return 'write';
 if(/анализ|аналит|монтаж|edit|analy|metric/.test(a))return 'analyze';
 if(/маркет|контент|marketing|promotion/.test(a))return 'market';
 return ['type','think','design','test','market','write','analyze'][hqMascotRoster.indexOf(r)]||'type';
}
function hqMascotDefs(id,r){return `<defs>
 <linearGradient id="${id}wall" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#dcd1b5"/><stop offset=".68" stop-color="#c5be9f"/><stop offset="1" stop-color="#aba68a"/></linearGradient>
 <linearGradient id="${id}wallSide" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#9fac8b"/><stop offset="1" stop-color="#77876f"/></linearGradient>
 <linearGradient id="${id}floor" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#f6e5c2"/><stop offset="1" stop-color="#caa67c"/></linearGradient>
 <linearGradient id="${id}wood" x1="0" y1="0" x2=".2" y2="1"><stop stop-color="#d5af79"/><stop offset=".45" stop-color="#b68b59"/><stop offset="1" stop-color="#926e47"/></linearGradient>
 <linearGradient id="${id}woodDark" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#a47c51"/><stop offset="1" stop-color="#6f5038"/></linearGradient>
 <radialGradient id="${id}light"><stop stop-color="#fff6c8" stop-opacity=".85"/><stop offset="1" stop-color="#ffdfa4" stop-opacity="0"/></radialGradient>
 <linearGradient id="${id}shell" x1=".1" y1="0" x2=".9" y2="1"><stop stop-color="${r.highlight}"/><stop offset=".32" stop-color="${r.shell}"/><stop offset="1" stop-color="${r.shadow}"/></linearGradient>
 <linearGradient id="${id}body" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="${r.highlight}"/><stop offset=".42" stop-color="${r.color}"/><stop offset="1" stop-color="${r.shadow}"/></linearGradient>
 <linearGradient id="${id}screen" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#1e3636"/><stop offset=".55" stop-color="#263c38"/><stop offset="1" stop-color="#132b2a"/></linearGradient>
 <radialGradient id="${id}cheek"><stop stop-color="#e7a471" stop-opacity=".8"/><stop offset="1" stop-color="#e7a471" stop-opacity="0"/></radialGradient>
 <linearGradient id="${id}skin" x1=".2" y1="0" x2=".7" y2="1"><stop stop-color="#f7d2a0"/><stop offset=".7" stop-color="#d29568"/><stop offset="1" stop-color="#a76a49"/></linearGradient>
 <linearGradient id="${id}hair" x1=".1" y1="0" x2="1" y2="1"><stop stop-color="#775037"/><stop offset=".45" stop-color="#3f3029"/><stop offset="1" stop-color="#221d20"/></linearGradient>
 <linearGradient id="${id}jacket" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#a0b17a"/><stop offset=".6" stop-color="#64815e"/><stop offset="1" stop-color="#3c5745"/></linearGradient>
 </defs>`;}
function hqUrl(id,name){ return 'url(#'+id+name+')'; }
function hqRobotHead(id,r){
 const fill=hqUrl(id,'shell'), screen=hqUrl(id,'screen'), eye=r.visor;
 const shapes={
  tall:{head:'M-21-20Q0-26 21-20L25-11 23 13Q21 22 0 22T-23 13L-25-11Z',screen:'M-18-13Q0-18 18-13L20-5 17 12Q0 16-17 12L-20-5Z',eyes:[-8,8],mouth:'M-6 10Q0 8 6 10',antenna:'<path d="M-2-23v-7m-6 0h12" stroke="#8ea5a3" stroke-width="3" stroke-linecap="round"/><circle cx="-2" cy="-30" r="3" fill="#d1b777"/>'},
  tower:{head:'M-19-21Q-15-29 0-28T19-21L23 7Q22 24 0 24T-23 7Z',screen:'M-17-10Q-15-18 0-18T17-10L19 4Q18 13 0 14T-19 4Z',eyes:[-7,7],mouth:'M-5 10Q0 14 6 9',antenna:'<path d="M0-29v-8m4 2-4-2-4 1" stroke="#9c783c" stroke-width="2.5" stroke-linecap="round"/><circle cy="-37" r="3" fill="#8dc4ad"/>'},
  round:{head:'M-25 0C-25-19-14-25 1-25S25-13 25 1 13 26-1 26-25 15-25 0Z',screen:'M-19-5C-18-15-8-18 0-18S19-13 19-3 14 13 0 13-20 6-19-5Z',eyes:[-8,8],mouth:'M-7 7Q0 16 7 7',antenna:'<path d="M0-25l-3-7" stroke="#917845" stroke-width="3" stroke-linecap="round"/><circle cx="-3" cy="-33" r="3.5" fill="#bad5bb"/>'},
  oval:{head:'M-22-14C-22-24-8-27 0-27 15-27 24-15 24 1S11 25-2 24-25 15-22-14Z',screen:'M-17-11Q0-20 16-11L19 1Q17 13 0 13T-18 0Z',eyes:[-7,7],mouth:'M-5 9Q1 5 7 8',antenna:'<path d="M-1-25v-7l8-3" fill="none" stroke="#936a5f" stroke-width="3" stroke-linecap="round"/><circle cx="7" cy="-35" r="3.5" fill="#ffe4aa"/>'},
  book:{head:'M-21-18Q-18-26 0-26T22-18L24 12Q22 23 0 22T-24 12Z',screen:'M-18-12Q-12-18 0-17T18-12L19 10Q0 16-19 10Z',eyes:[-7,7],mouth:'M-6 10h12',antenna:'<path d="M-15-22l-5-7m35 6 5-7" stroke="#6e9a96" stroke-width="3" stroke-linecap="round"/><circle cx="-20" cy="-29" r="3" fill="#d2c5a0"/><circle cx="20" cy="-30" r="3" fill="#d2c5a0"/>'},
  wide:{head:'M-28-7Q-28-24 0-24T28-7L28 7Q25 21 0 22T-28 7Z',screen:'M-23-7Q-23-16 0-16T23-7L23 7Q0 16-23 7Z',eyes:[-10,10],mouth:'M-5 10q5 4 10 0',antenna:'<path d="M-14-22v-7m28 7v-7" stroke="#a7b67a" stroke-width="3" stroke-linecap="round"/><circle cx="-14" cy="-30" r="3" fill="#e5cf97"/><circle cx="14" cy="-30" r="3" fill="#e5cf97"/>'}
 };
 const s=shapes[r.kind]||shapes.round;
 return `<g class="mq-head">
 <ellipse cx="0" cy="23" rx="23" ry="8" fill="#26372f" opacity=".22"/>
 ${s.antenna}
 <rect x="-29" y="-4" width="8" height="17" rx="3" fill="${r.shadow}" stroke="${r.highlight}" stroke-width="1"/>
 <rect x="21" y="-4" width="8" height="17" rx="3" fill="${r.shadow}" stroke="${r.highlight}" stroke-width="1"/>
 <path d="${s.head}" fill="${fill}" stroke="${r.shadow}" stroke-width="1.2"/>
 <path d="M-16-20Q0-25 15-20" fill="none" stroke="#fff9de" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/>
 <path d="${s.screen}" fill="${screen}" stroke="${r.shadow}" stroke-width="1.5"/>
 <path d="M-12-11q12-3 24 0" stroke="#eaf7e0" stroke-opacity=".15" stroke-width="2.5" stroke-linecap="round" fill="none"/>
 <g class="mq-eyes">
 ${s.eyes.map(x=>`<rect x="${x-2.8}" y="-4" width="5.6" height="8" rx="2.8" fill="${eye}"/>`).join('')}
 </g>
 <path d="${s.mouth}" stroke="${eye}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
 <circle cx="18" cy="15" r="1.3" fill="#f5d89d"/>
 </g>`;
}
function hqHumanHead(id){
 const hair=hqUrl(id,'hair'),skin=hqUrl(id,'skin');
 return `<g class="mq-head">
 <path d="M-24 9C-37-1-32-27-14-31 13-42 35-17 30 3 37 15 24 25 14 23L-13 29Q-29 24-24 9Z" fill="${hair}" stroke="#29241f" stroke-width=".9"/>
 <path d="M-21-18C-27-9-27 6-20 12M-16-26Q-8-32-1-28M9-30Q21-25 23-15M25-8Q32 5 26 13" stroke="#b58a61" stroke-opacity=".45" stroke-width="2.2" fill="none" stroke-linecap="round"/>
 <g fill="none" stroke="#43332a" stroke-width="3" stroke-linecap="round"><path d="M-27-7q-10 6-2 12t0 10M26-8q10 8 1 15t1 10M-14-25q-4-8 5-8M13-25q8-6 10 1"/></g>
 <ellipse cx="-18" cy="3" rx="5" ry="7" fill="#bd865e"/><ellipse cx="18" cy="3" rx="5" ry="7" fill="#bd865e"/>
 <path d="M-14-17Q0-22 14-13L19-1Q18 17 8 21L0 23Q-13 20-18 9L-19-6Z" fill="${skin}" stroke="#9b624b" stroke-width=".7"/>
 <path d="M-19-7Q-24-10-20-19-14-27-3-24L10-21Q19-18 19-4 15-14 8-15L2-12Q-7-12-12-7-14-3-19-7Z" fill="${hair}"/>
 <path d="M-12-5q4-3 9-1M4-6q5-2 9 1" stroke="#48352b" stroke-width="1.7" stroke-linecap="round" fill="none"/>
 <g class="mq-eyes" fill="#302b22"><ellipse cx="-7" cy="0" rx="2.8" ry="3.3"/><ellipse cx="8" cy="0" rx="2.8" ry="3.3"/><circle cx="-6.4" cy="-1" r=".8" fill="#fff6df"/><circle cx="8.7" cy="-1" r=".8" fill="#fff6df"/></g>
 <path d="M1 1-1 7H2" fill="none" stroke="#ac6d4c" stroke-width="1" stroke-linecap="round"/>
 <ellipse cx="-11" cy="8" rx="5.5" ry="3" fill="${hqUrl(id,'cheek')}"/><ellipse cx="11" cy="8" rx="5.5" ry="3" fill="${hqUrl(id,'cheek')}"/>
 <path d="M-5 13Q0 17 6 12" stroke="#8f4c45" stroke-width="1.7" fill="none" stroke-linecap="round"/>
 <g fill="none" stroke="#b77b31" stroke-width="3"><ellipse cx="-19" cy="11" rx="4.2" ry="6"/><ellipse cx="19" cy="11" rx="4.2" ry="6"/></g>
 <g fill="none" stroke="#fbd990" stroke-width="1.2"><path d="M-20 5q-5 4-1 10M18 5q-5 4-1 10"/></g>
 </g>`;
}
function hqRobotBody(id,r){
 const fill=hqUrl(id,'body'), w=r.kind==='wide'?27:r.kind==='round'?23:r.kind==='tall'?18:21, h=r.kind==='tall'?38:r.kind==='round'?29:33;
 return `<g class="mq-body"><path d="M-${w-2} 0Q0-11 ${w-2} 0L${w} ${h-5}Q0 ${h+7} -${w} ${h-5}Z" fill="${fill}" stroke="${r.shadow}" stroke-width="1.1"/>
 <path d="M-12 7Q0 2 12 7V20Q0 25-12 20Z" fill="#263d38" fill-opacity=".72" stroke="#f5e9bb" stroke-opacity=".5"/>
 <path d="M-7 11h14M-5 15h10" stroke="${r.visor}" stroke-opacity=".8" stroke-width="1.4" stroke-linecap="round"/>
 <circle cx="0" cy="21" r="1.6" fill="${r.accent}"/>
 <rect x="-4" y="-9" width="8" height="13" rx="3" fill="${r.shadow}"/>
 </g>`;
}
function hqHumanBody(id){
 return `<g class="mq-body"><path d="M-23 6Q-18-8-6-9H6Q21-7 25 6L22 36H-24Z" fill="${hqUrl(id,'jacket')}" stroke="#485d40" stroke-width="1.4"/>
 <path d="M-7-8V-15H7V-8L2 6H-2Z" fill="${hqUrl(id,'skin')}"/><path d="M-8-5 0 12 8-5 9 35H-10Z" fill="#ead9b6"/>
 <path d="M-14-6-5 1-9 12-2 33M15-6 5 1 10 12 3 33" stroke="#4e6a4b" stroke-width="1.6" fill="none"/>
 <path d="M-20 17h7M14 17h7" stroke="#b8c09a" stroke-width="1.5"/><circle cx="-3" cy="14" r="2" fill="#bd995d"/>
 </g>`;
}
function hqArm(id,r,side){
 const x=side==='left'?-21:21, dir=side==='left'?-1:1, h=r.kind==='human', fill=h?hqUrl(id,'jacket'):hqUrl(id,'body');
 return `<g transform="translate(${x},0)"><g class="mq-arm mq-arm-${side}">
 <circle r="5.6" fill="${fill}" stroke="${h?'#445c43':r.shadow}" stroke-width="1"/>
 <path d="M0 2L${dir*8} 15Q${dir*11} 19 ${dir*7} 23L${dir*2} 25" stroke="${h?'#5b7552':r.color}" stroke-width="9" stroke-linecap="round" fill="none"/>
 <path d="M${dir*2} 4L${dir*9} 15" stroke="${h?'#9da777':r.highlight}" stroke-opacity=".65" stroke-width="1.7" stroke-linecap="round"/>
 <g transform="translate(${dir*4},25)" class="mq-hand"><rect x="-5.5" y="-4.5" width="11" height="10" rx="4.5" fill="${h?hqUrl(id,'skin'):hqUrl(id,'shell')}" stroke="${h?'#a87254':r.shadow}" stroke-width=".8"/><path d="M-2 0h4" stroke="${h?'#bb896c':r.highlight}" stroke-width="1" stroke-linecap="round"/></g>
 </g></g>`;
}
function hqAvatarHead(id,r){return r.kind==='human'?hqHumanHead(id):hqRobotHead(id,r)}
function hqRoomBackdrop(id,r){
 return `<path d="M0 0H240V142H0Z" fill="${hqUrl(id,'wall')}"/>
 <path d="M0 0L35 18V109L0 140Z" fill="${hqUrl(id,'wallSide')}"/>
 <path d="M240 0L207 18V109L240 140Z" fill="#a8a98d"/>
 <path d="M35 18H207V109H35Z" fill="${hqUrl(id,'wall')}"/>
 <path d="M35 19L207 19" stroke="#ecdfb9" stroke-width="2.5"/>
 <path d="M0 122L35 104H207L240 122V172H0Z" fill="${hqUrl(id,'floor')}"/>
 <path d="M0 151L240 151M0 164H240M35 105L20 172M83 106L78 172M159 106L163 172M207 106L230 172" stroke="#976d47" stroke-opacity=".25" stroke-width="1"/>
 <path d="M0 122L35 103H207L240 121" stroke="#b08b65" stroke-width="3"/>
 <path d="M4 0H236V8H4Z" fill="${hqUrl(id,'woodDark')}"/>
 <path d="M10 6L37 22V26L10 11Z M230 6L204 22V26L230 11Z" fill="#8f7353" opacity=".7"/>
 <ellipse cx="120" cy="68" rx="100" ry="74" fill="${hqUrl(id,'light')}"/>
 <g aria-hidden="true" transform="translate(32 27)">
 <rect width="48" height="43" rx="4" fill="#9d7b55" stroke="#72573d" stroke-width="2.5"/>
 <rect x="3.5" y="4" width="41" height="35" rx="2" fill="#667c72"/>
 <path d="M4 28Q14 17 24 25T44 16V39H4Z" fill="#8bab8b"/><path d="M4 32Q14 26 26 31T44 23V39H4Z" fill="#adc89e"/><circle cx="34" cy="11" r="6.7" fill="#f1dab0"/>
 <path d="M24 4v35M4 22h41" fill="none" stroke="#c6b591" stroke-width="2"/>
 <path d="M-3 43h54" stroke="#78583c" stroke-width="3" stroke-linecap="round"/>
 </g>
 <g transform="translate(163 34)">
 <rect x="0" y="-7" width="51" height="39" rx="3" fill="#ac885e" stroke="#96724d"/>
 <rect x="3" y="-4" width="45" height="32" fill="#677765"/>
 <rect x="5" y="3" width="6" height="10" rx="1" fill="#bec092"/><rect x="12" y="1" width="5" height="12" rx="1" fill="#d08f5c"/><rect x="18" y="4" width="6" height="9" rx="1" fill="#9caa8e"/><rect x="25" y="0" width="6" height="13" rx="1" fill="#e4c59a"/><rect x="34" y="4" width="10" height="9" rx="2" fill="#9cb6a0"/>
 <path d="M3 15h45M3 29h45" stroke="#7d5d40" stroke-width="2.5"/>
 <rect x="6" y="19" width="15" height="8" rx="2" fill="#d8b57f"/><rect x="23" y="17" width="8" height="10" rx="1" fill="#91a78a"/><rect x="34" y="21" width="10" height="6" rx="2" fill="#b8845c"/>
 </g>
 <g transform="translate(99 9)"><path d="M20 0v16" stroke="#7b6d50" stroke-width="2"/><path d="M10 17Q20 9 30 17L35 26H5Z" fill="#ab8856" stroke="#8f7148"/><path d="M6 25h28" stroke="#ffe4a8" stroke-width="2.4" stroke-linecap="round"/><ellipse cx="20" cy="28" rx="23" ry="22" fill="${hqUrl(id,'light')}"/></g>
 <g transform="translate(15 101)">
 <path d="M12 19Q14 5 13-4M13 4Q3 5 3-5Q13-8 13 4M14 3Q25-2 24-9Q14-10 14 3M12 10Q6 8 2 14Q10 17 12 10" fill="#5c865f" stroke="#416447" stroke-width="1.4"/>
 <path d="M3 16H23L20 31H7Z" fill="#bd7d54" stroke="#8a5639" stroke-width="1.5"/><path d="M2 16h22v4H2Z" fill="#d7a16b"/>
 </g>`;
}
function hqProp(id,r){
 const wood=hqUrl(id,'woodDark'), scr=hqUrl(id,'screen');
 const variants={
 desk:`<g class="mq-prop"><rect x="171" y="96" width="47" height="28" rx="3.6" fill="#524e40" stroke="#77725c" stroke-width="2"/><rect x="175" y="100" width="39" height="20" rx="2" fill="#304a41"/><path d="M179 105h22M179 110h13M179 115h17" stroke="#a4d0a8" stroke-width="1.5" stroke-linecap="round"/><rect x="192" y="124" width="6" height="6" rx="1" fill="#575b4b"/><path d="M184 130h22" stroke="#575b4b" stroke-width="3" stroke-linecap="round"/></g>`,
 blueprint:`<g class="mq-prop"><path d="M170 100l43-4 5 26-43 4z" fill="#587e91" stroke="#3c5966" stroke-width="1.5"/><path d="M176 105l30-3 3 15-30 3zM192 103l1 15m-15-8 30-3" stroke="#d6ebde" stroke-width="1" fill="none"/><path d="M170 127h48" stroke="#846d4f" stroke-width="2"/></g>`,
 palette:`<g class="mq-prop"><rect x="170" y="98" width="47" height="27" rx="4" fill="#c9b89a" stroke="#8c795f" stroke-width="1.7"/><rect x="174" y="102" width="39" height="18" rx="2" fill="#2e4944"/><g fill="#e1ae6d"><rect x="177" y="105" width="8" height="11" rx="1"/></g><rect x="187" y="105" width="10" height="11" rx="1" fill="#91b789"/><rect x="199" y="105" width="11" height="11" rx="1" fill="#bc8f80"/><path d="M172 125h43" stroke="#8c795f" stroke-width="2.5" stroke-linecap="round"/></g>`,
 check:`<g class="mq-prop"><rect x="175" y="95" width="35" height="35" rx="3" fill="#e9dec2" stroke="#867254" stroke-width="1.5"/><rect x="184" y="92" width="17" height="7" rx="2" fill="#709782"/><path d="M180 105l3 3 5-5m-8 11 3 3 5-5m-8 11 3 3 5-5" fill="none" stroke="#639381" stroke-width="1.8" stroke-linecap="round"/><path d="M191 106h13m-13 9h13m-13 9h13" stroke="#ab997a" stroke-width="1.8" stroke-linecap="round"/></g>`,
 growth:`<g class="mq-prop"><rect x="172" y="97" width="44" height="30" rx="3" fill="#eadcc0" stroke="#927753" stroke-width="1.5"/><path d="M178 121v-15m0 15h31" stroke="#a68f69" fill="none"/><rect x="181" y="115" width="6" height="6" rx="1" fill="#c07d57"/><rect x="190" y="110" width="6" height="11" rx="1" fill="#92ae80"/><rect x="199" y="105" width="6" height="16" rx="1" fill="#cf9e62"/><path d="M180 113l9-5 8 1 9-10" stroke="#517a61" fill="none" stroke-width="1.7"/></g>`,
 write:`<g class="mq-prop" transform="rotate(-4 191 116)"><rect x="174" y="95" width="39" height="32" rx="2.5" fill="#efe4c6" stroke="#9ca28a" stroke-width="1.5"/><path d="M180 103h25m-25 6h20m-20 6h25m-25 6h14" stroke="#949a86" stroke-width="1.8" stroke-linecap="round"/><path d="M176 94v34" stroke="#547a6c" stroke-width="2"/><path class="mq-pencil" d="M205 119l11-22 2 1-11 23-4 3z" fill="#ca9957" stroke="#7d5c40" stroke-width=".8"/></g>`,
 timeline:`<g class="mq-prop"><rect x="171" y="95" width="49" height="32" rx="3.8" fill="#53645a" stroke="#81917c" stroke-width="1.7"/><rect x="174" y="98" width="43" height="25" rx="2" fill="${scr}"/><g fill="#d9aa75"><rect x="178" y="112" width="11" height="3" rx="1"/><rect x="190" y="112" width="15" height="3" rx="1"/></g><rect x="178" y="117" width="24" height="3" rx="1" fill="#9ebd91"/><rect x="178" y="102" width="17" height="7" rx="1" fill="#90af8e"/><path d="m198 105 4-2v4z" fill="#f0d3a5"/><path d="M210 111v10" stroke="#f8ebba" stroke-width="1.5" class="mq-playhead"/></g>`
 };
 return variants[r.prop]||variants.desk;
}
function renderMascot(index,state,action){
 const r=hqMascotSpec(index), id='mq'+(++hqMascotSerial)+'-', st=hqMascotState(state), act=hqMascotAction(action,r,st);
 const human=r.kind==='human', headY=human?68:r.kind==='tall'?64:r.kind==='tower'?65:r.kind==='round'?76:70;
 const bodyY=headY+(human?32:25);
 return `<svg class="hq-mascot mq-${st} mq-action-${act}" viewBox="0 0 240 172" data-room="${Number(index)%4}" role="img" aria-label="${r.name}, ${r.role}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">
 ${hqMascotDefs(id,r)}
 <g class="mq-room-fallback">${hqRoomBackdrop(id,r)}</g>
 <ellipse cx="120" cy="143" rx="92" ry="17" fill="#8c724b" opacity=".18"/>
 <g transform="translate(119 102)"><path d="M-27 4Q-32-22-25-45Q0-53 25-45L26 6Z" fill="#567360" stroke="#425743" stroke-width="2"/><path d="M-20-40Q0-45 20-40" stroke="#9eaf83" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>
 <g transform="translate(114 ${bodyY}) scale(1.22)"><g class="mq-torso">${human?hqHumanBody(id):hqRobotBody(id,r)}</g></g>
 <g transform="translate(114 ${headY-3}) scale(1.23)">${hqAvatarHead(id,r)}</g>
 <g class="mq-zzz" transform="translate(144 44)" font-family="system-ui,sans-serif" fill="#466b51" font-weight="800"><text x="0" y="12" font-size="10">z</text><text x="8" y="5" font-size="13">Z</text><text x="18" y="-3" font-size="17">Z</text></g>
 <g class="mq-thought" transform="translate(147 50)" fill="#f4dec0" stroke="#967c59" stroke-width="1.2"><circle cx="1" cy="17" r="2"/><circle cx="9" cy="10" r="3"/><rect x="15" y="-2" width="24" height="16" rx="8"/><circle cx="22" cy="6" r="1.2" fill="#60856a"/><circle cx="27" cy="6" r="1.2" fill="#60856a"/><circle cx="32" cy="6" r="1.2" fill="#60856a"/></g>
 <g class="mq-search" transform="translate(163 63)" fill="none" stroke="#547e6a" stroke-width="2.2"><circle r="7" fill="#d6e4cd" opacity=".8"/><path d="M5 5l7 7" stroke-linecap="round"/></g>
 <g transform="translate(0 0)">
 <path d="M44 135L63 122H204L224 136 210 148H53Z" fill="${hqUrl(id,'wood')}" stroke="#8a6946" stroke-width="1.3"/>
 <path d="M53 145H211V151H53Z" fill="${hqUrl(id,'woodDark')}"/><path d="M54 149h7v18h-7m145-18h7v18h-7" fill="#947147" stroke="#755639" stroke-width="1"/>
 <path d="M63 126H202M51 138H215" stroke="#f0cb99" stroke-opacity=".48" stroke-width="1.6"/>
 <path d="M95 130l33-2 8 7-36 3z" fill="#eaddba" stroke="#a38c64" stroke-width="1"/>
 <path d="M100 132l26-2m-24 4 26-2" stroke="#998a6f" stroke-width="1" stroke-linecap="round"/>
 <path d="M63 127h16l-3 9H66Z" fill="#879d77" stroke="#5d7856" stroke-width="1.4"/><path d="M78 128q7-1 4 5l-5 1" stroke="#688463" stroke-width="1.6" fill="none"/>
 <ellipse cx="71" cy="127" rx="8" ry="2.4" fill="#e9d9b4" stroke="#647c59" stroke-width="1"/>
 <path d="M70 121q5-3 1-6" stroke="#ffedd3" stroke-width="1.8" stroke-linecap="round" fill="none" opacity=".7"/>
 ${hqProp(id,r)}
 </g>
 <g transform="translate(114 ${bodyY-1}) scale(1.1)"><g class="mq-limbs">${hqArm(id,r,'left')}${hqArm(id,r,'right')}</g></g>
 </svg>`;
}
function avatarMarkup(index){
 const r=hqMascotSpec(index),id='mqa'+(++hqMascotSerial)+'-';
 return `<svg class="hq-avatar" viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><radialGradient id="${id}bg"><stop stop-color="#f8ecce"/><stop offset="1" stop-color="#b8b694"/></radialGradient><clipPath id="${id}clip"><circle cx="40" cy="40" r="39"/></clipPath></defs>${hqMascotDefs(id,r)}<circle cx="40" cy="40" r="39" fill="url(#${id}bg)"/><g clip-path="url(#${id}clip)"><g transform="translate(40 56) scale(1.08)">${r.kind==='human'?hqHumanBody(id):hqRobotBody(id,r)}</g><g transform="translate(40 35) scale(1.05)">${hqAvatarHead(id,r)}</g></g><circle cx="40" cy="40" r="39" fill="none" stroke="#fff1d0" stroke-width="1.4"/></svg>`;
}
