/* PC 시험본의 중복 표를 통합한다. 자료·요청 경로는 바꾸지 않는다. */
'use strict';
function mergeLedgers(source){
 const start=source.indexOf('/* SHEET_GRID_START */'),end=source.indexOf('/* SHEET_GRID_END */');
 let grid=start>=0?source.slice(start,end):source;
 function replace(from,to){if(!grid.includes(from))throw Error('대장 통합 연결 위치를 확인하세요: '+from.slice(0,70));grid=grid.replace(from,()=>to);}
 const title=/const titles=\{ledger:[^\r\n]+?\};/.exec(grid);
 if(!title)throw Error('대장 탭 정의가 없습니다.');
 replace(title[0],"const titles={ledger:'계약대장',claims:'청구·수금대장',invoices:'세금계산서'};\n const union=(a,b)=>{const seen=new Set();return a.concat(b).filter(col=>!seen.has(col[0])&&seen.add(col[0]));};\n columns.ledger=union(columns.ledger,columns.contracts);columns.contracts=columns.ledger;columns.claims=union(columns.claims,columns.receipts);columns.receipts=columns.claims;");
 const ledger=/   if\(sheet==='ledger'\)return\[(\{[^\r\n]+\})\];/.exec(grid),contract=/   if\(sheet==='contracts'\)return\[(\{[^\r\n]+\})\];/.exec(grid);
 if(!ledger||!contract)throw Error('계약·업무 항목 연결을 확인하세요.');
 replace(ledger[0],"   if(sheet==='ledger'||sheet==='contracts')return[{...("+ledger[1]+"),...("+contract[1]+")}];");
 replace(contract[0],'');
 replace("if(sheet==='ledger'){const fields={","if(sheet==='ledger'||sheet==='contracts'){const fields={external:'externalNumber',");
 replace("function mount(target,initialSheet='contracts'){","function mount(target,initialSheet='contracts'){\n   initialSheet=initialSheet==='contracts'?'ledger':initialSheet==='receipts'?'claims':initialSheet;");
 replace("Object.entries(titles).filter(([id])=>id!=='ledger'||options.isLedger?.())","Object.entries(titles)");
 replace("(options.ledgerTitle?.()||'업무대장'):'엑셀형 업무 대장'","(options.ledgerTitle?.()||'계약대장').replace(/업무대장/g,'계약대장'):(titles[sheet]||'대장')");
 replace("sheet==='receipts'&&c[0]==='balance'","['claims','receipts'].includes(sheet)&&c[0]==='balance'");
 return start>=0?source.slice(0,start)+grid+source.slice(end):grid;
}
module.exports={mergeLedgers};
