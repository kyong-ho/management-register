'use strict';
function headerDrag(source){const start=source.indexOf('/* SHEET_GRID_START */'),end=source.indexOf('/* SHEET_GRID_END */');let grid=source.slice(start,end);function replace(from,to){if(!grid.includes(from))throw Error('열 제목 드래그 연결 위치 확인 필요: '+from.slice(0,70));grid=grid.replace(from,()=>to);}
 replace('  const letters=i=>',"  const headerSelector=root.HeaderDragSelection.create({host:()=>host,columns:()=>cols,select:(anchor,end)=>{if(!rows.length)return;selection={r:0,c:anchor,er:rows.length-1,ec:end};select(rows.length-1,end,true);}});\n  const letters=i=>");
 replace("host.onclick=e=>{", "host.onclick=e=>{if(e.target.closest('[data-sort]')&&headerSelector.consumeClick()){e.preventDefault?.();return;}");
 replace("host.onpointerdown=e=>{if(busy)return;", "host.onpointerdown=e=>{if(busy)return;if(!e.target.closest('[data-cellsize-row],[data-cellsize-column],[data-resize]')){const green=e.target.closest('[data-column]'),letter=e.target.closest('.sheet-letters th');if((green||letter)&&rows.length){const index=green?cols.findIndex(c=>c[0]===green.dataset.column):[...letter.parentElement.children].indexOf(letter)-1;if(index>=0){if(editing)editing.blur();headerSelector.begin(e,index,e.shiftKey&&selection?selection.c:index);return;}}}");
 replace('host.onpointerover=e=>{','host.onpointerover=e=>{if(headerSelector.active())return;');
 replace('rowSelector.stop();host=target;','rowSelector.stop();headerSelector.stop();host=target;');
 replace("host.querySelector('[data-sheet-address]').textContent=", "host.querySelectorAll('[data-column]').forEach(th=>{const cc=cols.findIndex(col=>col[0]===th.dataset.column);th.classList.toggle('sheet-column-selected',cc>=b.c0&&cc<=b.c1&&b.r0===0&&b.r1===rows.length-1);});host.querySelector('[data-sheet-address]').textContent=");
 const helper=require('node:fs').readFileSync(require('node:path').join(__dirname,'header-drag.js'),'utf8');grid=grid.replace('/* SHEET_GRID_START */','/* SHEET_GRID_START */\nif(!window.HeaderDragSelection){'+helper+'}\n');return source.slice(0,start)+grid+source.slice(end);
}
module.exports={headerDrag};
