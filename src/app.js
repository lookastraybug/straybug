import {feeding} from './feeding.js';
import {mines} from './mines.js';
import {music} from './music.js';
import {mountCRT} from './crt.js';

mountCRT(document.querySelector('#world'));

const experiments={feeding,mines,music};
const names=Object.keys(experiments);
// Arrival is the only transition. No routes, menus, or collection UI.
let saved;
try{saved=JSON.parse(localStorage.getItem('strangebug.arrivals.v2')||'null')}catch{saved=history.state?.strangebug}
const last=saved?.last;
let pool=Array.isArray(saved?.remaining)?[...new Set(saved.remaining)].filter(n=>names.includes(n)&&n!==last):[];
if(!pool.length)pool=names.filter(n=>n!==last);
const choice=pool.splice(Math.floor(Math.random()*pool.length),1)[0],visit={last:choice,remaining:pool};
try{localStorage.setItem('strangebug.arrivals.v2',JSON.stringify(visit))}catch{try{history.replaceState({...history.state,strangebug:visit},'')}catch{}}
const dispose=experiments[choice](document.querySelector('#world'));
window.addEventListener('pagehide',event=>{if(!event.persisted)dispose?.()});
