'use strict';
function rowDragSelection(source){const start=source.indexOf('/* SHEET_GRID_START */'),end=source.indexOf('/* SHEET_GRID_END */');let grid=source.slice(start,end);function replace(from,to){if(!grid.includes(from))throw Error('행 드래그 연결 위치 확인 필요: '+from.slice(0,70));grid=grid.replace(from,()=>to);}
 replace('  const letters=i=>',"  const rowSelector=root.RowDragSelection.create({host:()=>host,rows:()=>rows,select:(anchor,end)=>{selection={r:anchor,c:0,er:end,ec:cols.length-1};select(end,cols.length-1,true);}});\n  const letters=i=>");
 replace("if(index>=0){if(e.shiftKey&&selection){selection.c=0;select(index,cols.length-1,true);}else{select(index,0);select(index,cols.length-1,true);}}return;", "if(index>=0)rowSelector.begin(e,index,e.shiftKey&&selection?selection.r:index);return;");
 replace('host.onpointerover=e=>{','host.onpointerover=e=>{if(rowSelector.active())return;');
 replace('host=target;sheet=initialSheet;','rowSelector.stop();host=target;sheet=initialSheet;');
 replace("host.querySelector('[data-sheet-address]').textContent=", "host.querySelectorAll('tbody .sheet-rownum').forEach(th=>{const rr=rows.findIndex(row=>row.key===th.closest('tr').dataset.sizeKey);th.classList.toggle('sheet-row-selected',rr>=b.r0&&rr<=b.r1&&b.c0===0&&b.c1===cols.length-1);});host.querySelector('[data-sheet-address]').textContent=");
 const helper=require('node:fs').readFileSync(require('node:path').join(__dirname,'row-drag.js'),'utf8');grid=grid.replace('/* SHEET_GRID_START */','/* SHEET_GRID_START */\nif(!window.RowDragSelection){'+helper+'}\n');return source.slice(0,start)+grid+source.slice(end);
}
module.exports={rowDragSelection};
