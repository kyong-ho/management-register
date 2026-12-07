/* 서버 모델과 분리된 원본 보존형 CSV 시험 자료. 실제 자료는 이 소스에 넣지 않는다. */
(function(root){'use strict';
const csv=typeof module==='object'&&module.exports?require('./csv-import.js'):root.CsvLedgerImport;
const rounds=typeof module==='object'&&module.exports?require('./ledger-rounds-model.js'):root.LedgerRounds;
const norm=s=>String(s??'').replace(/\s/g,'');
function build(parsed){
 const headers=parsed.headers,find=name=>headers.findIndex(h=>norm(h)===name),get=(row,name)=>row[find(name)]||'';
 const money=v=>{const s=String(v).replace(/[,\s원₩]/g,'');return /^\d+$/.test(s)&&Number.isSafeInteger(Number(s))?Number(s):null;};
 const records=[],stages=[],issues=[],totals=[];
 const map={ledgerSerial:'순번',contract_seq:'계약순번',management_no:'관리번호',originalContractNumber:'원계약번호',client:'발주처',service_name:'용역명',procurementType:'발주구분',jointSharesRaw:'공동도급지분율',leadDepartment:'주관부서명',assignee:'업무담당자',contractDate:'계약일',startDate:'착수일',suspendedDate:'중지일',resumedDate:'해제일',completionDate:'준공일'};
 parsed.rows.forEach((row,index)=>{
  const sourceRow=index+(parsed.headerRow||1)+1,number=get(row,'계약번호');
  if(/^(총계|합계|소계)$/.test(number.trim())&&!get(row,'순번')){totals.push(sourceRow);return;}
  if(!number.trim()&&!get(row,'관리번호').trim()){issues.push({row:sourceRow,field:'계약번호',message:'번호가 없어 원본 전체에서 확인 필요'});return;}
  const id='csv-row-'+index,c={id,sourceIndex:index,sourceRow,amount:money(get(row,'총계약금액'))??0,advance:0,partners:[],partnerNeedsReview:true,sourceImport:true,number,contract_code:number,department:'시험 자료',serviceKind:'설계',ownShareAmount:money(get(row,'총경호지분'))??0,referenceReceived:money(get(row,'수금총액')),referenceBalance:money(get(row,'잔액')),referenceRate:get(row,'수금율(%)')};
  for(const [key,label]of Object.entries(map))c[key]=get(row,label);
  for(const label of ['계약일','착수일','중지일','해제일','준공일']){const v=get(row,label);if(v)try{csv.date(v);}catch{issues.push({row:sourceRow,field:label,message:'날짜로 바꾸지 않고 원문 보존'});}}
  if(c.jointSharesRaw&&c.jointSharesRaw.split(/\r?\n/).filter(Boolean).some(s=>!/^.+?[:：]\s*\d+(\.\d+)?%\s*$/.test(s.trim())))issues.push({row:sourceRow,field:'공동도급 지분율',message:'설명·변경 이력 포함: 지분 계산에 사용하지 않고 원문 보존'});
  rounds.hydrate(c,headers,parsed.rows);
  records.push({id,number,kind:'설계',departmentId:'csv-test',version:1,data:{contract:c,claims:[],invoices:[]}});
  const definitions=[['선금',1,'선금1회','선금1회입금일','선금청구일'],['선금',2,'선금2회','선금2회입금일',''],['선금',3,'선금3회','선금3회입금일',''],['준공',1,'준공금','준공금입금일','준공금신청일'],...Array.from({length:10},(_,i)=>['기성',i+1,(i+1)+'차기성',(i+1)+'차기성입금일',(i+1<=4?(i+1)+'차기성청구일':i===6?'7기성신청일':(i+1)+'차기성신청일')])];
  for(const [kind,round,amountLabel,dateLabel,claimLabel]of definitions){const amountIndex=find(amountLabel),dateIndex=find(dateLabel),claimIndex=find(claimLabel),amount=row[amountIndex]||'',paidAt=row[dateIndex]||'',claimDate=row[claimIndex]||'';if(!amount.trim()&&!paidAt.trim()&&!claimDate.trim())continue;stages.push({recordId:id,sourceIndex:index,sourceRow,number,name:c.service_name,kind,round,amount,paidAt,claimDate,amountIndex,dateIndex,claimIndex,status:'원본 기록 · 금액 기준 확인 전'});}
 });
 const duplicateNumbers=records.length-new Set(records.map(r=>r.number)).size;
 return{headers,rows:parsed.rows,headerRow:parsed.headerRow||1,records,stages,issues,totals,map,duplicateNumbers};
}
if(typeof module==='object'&&module.exports)module.exports={build};else root.CsvTestModel={build};
})(typeof window==='object'?window:globalThis);
