'use strict';
function ledgerRounds(source){const start=source.indexOf('/* SHEET_GRID_START */'),end=source.indexOf('/* SHEET_GRID_END */');let grid=source.slice(start,end);
 function replace(from,to){if(!grid.includes(from))throw Error('금액·회차표 연결 위치 확인 필요: '+from.slice(0,80));grid=grid.replace(from,()=>to);}
 replace('columns.receipts=columns.claims;',`columns.receipts=columns.claims;
 for(const [field,label]of Object.entries(root.LedgerRounds.bidFields))columns.ledger.push([field,label,'optionalMoney']);columns.ledger.push(['awardRate','낙찰율(%)','percent']);columns.contracts=columns.ledger;
 columns.rounds=[['number','계약번호'],['name','용역명'],...root.LedgerRounds.fields.map(f=>[f.key,f.label,f.type])];`);
 replace("const titles={ledger:'계약대장',claims:'청구·수금대장',invoices:'세금계산서'};","const titles={ledger:'계약대장',rounds:'청구·수금대장',claims:'청구 건별 내역',invoices:'세금계산서'};");
 replace('function typed(raw,type){',"function typed(raw,type){if(type==='optionalMoney'||type==='stageMoney'){if(String(raw??'').trim()==='')return '';return typed(raw,'money');}");
 replace("   if(sheet==='ledger'||sheet==='contracts')return[{","   if(sheet==='rounds')return[root.LedgerRounds.values(r)];\n   if(sheet==='ledger'||sheet==='contracts')return[{baseAmount:c.baseAmount??'',plannedAmount:c.plannedAmount??'',awardAmount:c.awardAmount??'',awardRate:root.LedgerRounds.rate(c),");
 replace('function pathFor(sheet,row,field){',"function pathFor(sheet,row,field){if(sheet==='rounds'){if(field==='name')return ['data','contract','service_name'];const record=draft(row.recordId);return record?root.LedgerRounds.binding(record.data,field):null;}if(['ledger','contracts'].includes(sheet)&&Object.hasOwn(root.LedgerRounds.bidFields,field))return ['data','contract',field];");
 replace("if(sheet==='invoices'&&['paid','paidAt'].includes(field))", "if(sheet==='rounds'&&path[1]==='claims'&&path[3]==='paymentDate'){const ix=base.data.invoices.findIndex(i=>i.claimId===base.data.claims[path[2]].id);if(ix>=0)assign(['data','invoices',ix,'paidAt'],value);}\n    if(sheet==='invoices'&&['paid','paidAt'].includes(field))");
 replace("if(!path||required.has(field)","if(sheet==='rounds'&&path?.[1]==='claims'&&['amount','claimDate'].includes(path[3])){skipped++;continue;}if(!path||required.has(field)");
 replace("type==='money'||type==='number'?Number(value).toLocaleString('ko-KR'):String(value)","type==='percent'?Number(value).toLocaleString('ko-KR',{minimumFractionDigits:2,maximumFractionDigits:4}):['money','number','optionalMoney','stageMoney'].includes(type)&&Number.isFinite(Number(String(value).replaceAll(',','')))?Number(String(value).replaceAll(',','')).toLocaleString('ko-KR'):String(value)");
 grid=grid.replaceAll("col[2]==='money'||col[2]==='number'","['money','number','optionalMoney','stageMoney','percent'].includes(col[2])").replaceAll("c[2]==='money'&&", "['money','optionalMoney','stageMoney'].includes(c[2])&&");
 replace("['money','number'].includes(cols[c]?.[2])","['money','number','optionalMoney','stageMoney'].includes(cols[c]?.[2])");
 replace("initialSheet=initialSheet==='contracts'?'ledger':initialSheet==='receipts'?'claims':initialSheet;","initialSheet=initialSheet==='contracts'?'ledger':initialSheet==='receipts'?'rounds':initialSheet;");
 replace('Object.entries(titles).map(',"Object.entries(titles).filter(([id])=>id!=='claims').map(");
 replace("(sheet===id)","(sheet===id||id==='rounds'&&sheet==='claims')");
 replace("col[0]==='jointShares'?'회사별 지분 정보", "col[0]==='awardRate'?'낙찰금액 ÷ 예정금액 × 100 (자동 계산)':col[0]==='jointShares'?'회사별 지분 정보");
 replace("String(rows[r][cols[c][0]]??'');status();", "(cols[c][0]==='awardRate'?'낙찰금액 ÷ 예정금액 × 100 = '+display(rows[r].awardRate,'percent')+(rows[r].awardRate!==''?'%':' (예정금액·낙찰금액 확인)'):String(rows[r][cols[c][0]]??''));status();");
 replace('<div class="sheet-toolbar">',`<div class="sheet-toolbar">'+(['rounds','claims'].includes(sheet)?'<button type="button" data-sheet-tab="rounds" aria-pressed="'+(sheet==='rounds')+'">회차별 가로표</button><button type="button" data-sheet-tab="claims" aria-pressed="'+(sheet==='claims')+'">청구 건별 내역</button>':'')+'`);
 replace("function deleteRowsSelected(){if(busy||!selection||!options.canEdit())return;", "function deleteRowsSelected(){if(busy||!selection||!options.canEdit())return;if(sheet==='rounds')return options.toast('청구 건별 내역에서 삭제할 회차를 선택하세요. 용역 전체 삭제는 계약대장에서 할 수 있습니다.');");
 replace("host.querySelector('[data-sheet-delete-rows]').disabled=busy||!selection||!options.canEdit();","host.querySelector('[data-sheet-delete-rows]').disabled=busy||!selection||!options.canEdit()||sheet==='rounds';");
 const helper=require('node:fs').readFileSync(require('node:path').join(__dirname,'ledger-rounds-model.js'),'utf8');
 grid=grid.replace('/* SHEET_GRID_START */','/* SHEET_GRID_START */\nif(!window.LedgerRounds){'+helper+'}\n');
 return source.slice(0,start)+grid+source.slice(end);
}
module.exports={ledgerRounds};
