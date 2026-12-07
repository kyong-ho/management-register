'use strict';
function resizableLedgers(source){
 const start=source.indexOf('/* SHEET_GRID_START */'),end=source.indexOf('/* SHEET_GRID_END */');let grid=source.slice(start,end);
 function replace(from,to){if(!grid.includes(from))throw Error('셀 크기 연결 위치 확인 필요: '+from.slice(0,70));grid=grid.replace(from,()=>to);}
 replace("JSON.stringify({widths,hidden})","JSON.stringify({...JSON.parse(localStorage.getItem(prefsKey)||'{}'),widths,hidden})");
 replace("rows.map((row,r)=>'<tr><th class=\"sheet-rownum\"","rows.map((row,r)=>'<tr data-size-key=\"'+esc(row.key)+'\"><th class=\"sheet-rownum\"");
 replace("Math.max(80,Math.min(600,initial+event.clientX-start))","Math.max(40,Math.min(1600,initial+event.clientX-start))");
 const tableWidth="   host.querySelector('table').style.width=(43+cols.reduce((sum,c)=>sum+(colWidth(c)),0))+'px';";
 replace(tableWidth,tableWidth+"\n   root.GridCellSizing.attach(host.querySelector('table'),{host,prefsKey,columns:cols,widths,rows,getRange:range,defaultWidth:colWidth,save:storePrefs});");
 return source.slice(0,start)+grid+source.slice(end);
}
module.exports={resizableLedgers};
