/* 독립 시험 화면: 원격 서버로 연결하는 코드는 두지 않는다. */
(function(root){'use strict';
const structure=typeof module==='object'&&module.exports?require('./sheet-structure-model.js'):root.SheetStructureData;
const rounds=typeof module==='object'&&module.exports?require('./ledger-rounds-model.js'):root.LedgerRounds;
const copy=x=>JSON.parse(JSON.stringify(x)),detailModel=typeof module==='object'&&module.exports?require('./service-detail-model.js'):root.ServiceDetailModel;
function create(source,build){
 let data=copy(source),audit=[],requests=new Map(),metaRequests=new Map(),sequence=0;
 const user={id:'csv-test-user',username:'csv-test',name:'시험 사용자',role:'editor_all',version:1};
 const departments=[{id:'csv-test',name:'시험 자료',active:true},{id:'contract-team',name:'시험 입력',active:true}];
 function decorate(){for(const r of data.records){rounds.hydrate(r.data.contract,data.headers,data.rows);r.data.contract.csvStageReferences=data.stages.filter(s=>s.recordId===r.id).map(copy);r.data.contract.department=r.data.contract.department||'시험 자료';}}
 function state(){return copy({user,departments,records:data.records});}
 function fail(message,status=400,extra={}){throw Object.assign(Error(message),{status,...extra});}
 function applyRecords(body){
  if(!body?.requestId||!Array.isArray(body.changes))fail('시험 변경 요청을 확인하세요.');
  const fingerprint=JSON.stringify(body.changes),prior=requests.get(body.requestId);if(prior){if(prior.fingerprint!==fingerprint)fail('같은 요청 번호의 내용이 바뀌었습니다.',409);return copy(prior.result);}
  const next=copy(data.records),nextRows=copy(data.rows),nextStages=copy(data.stages),seen=new Set(),saved=[];
  for(const change of body.changes){if(seen.has(change.id))fail('같은 용역이 중복되었습니다.');seen.add(change.id);const existing=next.find(r=>r.id===change.id);if((existing?.version||0)!==change.expectedVersion)fail('시험 화면에서 먼저 적용된 변경이 있습니다.',409,{conflicts:[{id:change.id}]});if(!change.data?.contract||!Array.isArray(change.data.claims)||!Array.isArray(change.data.invoices))fail('용역 자료 구조를 확인하세요.');
   const c=change.data.contract;if(!Number.isSafeInteger(c.amount)||c.amount<0)fail('계약금액을 확인하세요.');detailModel?.validate(change.data);
   const r={id:change.id,number:change.number??existing?.number??change.importNumber??'시험-'+(++sequence),kind:change.kind,departmentId:change.departmentId,version:(existing?.version||0)+1,data:copy(change.data)};
   if(typeof r.number!=='string'||!r.number.trim()||r.number.length>100)fail('계약번호는 1~100자로 입력하세요.');if(!['설계','감리','일반'].includes(r.kind))fail('업무 구분을 확인하세요.');
   r.data.contract.number=r.number;r.data.contract.contract_code=r.number;r.data.contract.serviceKind=r.kind;
   rounds.sync(r,nextStages,nextRows,data.headers);
   if(existing)next[next.indexOf(existing)]=r;else next.push(r);
   if(Number.isInteger(c.sourceIndex)&&nextRows[c.sourceIndex]){const raw=nextRows[c.sourceIndex],mapping={...data.map,...rounds.bidFields,number:'계약번호',amount:'총계약금액',ownShareAmount:'총경호지분',referenceReceived:'수금총액',referenceBalance:'잔액',referenceRate:'수금율(%)'};for(const [key,label]of Object.entries(mapping)){const i=data.headers.findIndex(h=>h.replace(/\s/g,'')===label);if(i>=0)raw[i]=String(key==='number'?r.number:c[key]??'');}}
   for(const ref of c.csvStageReferences||[]){const stage=nextStages.find(s=>s.recordId===r.id&&s.kind===ref.kind&&s.round===ref.round);if(!stage)continue;for(const [field,indexField]of [['amount','amountIndex'],['claimDate','claimIndex'],['paidAt','dateIndex']]){stage[field]=String(ref[field]??'');if(stage[indexField]>=0&&nextRows[stage.sourceIndex])nextRows[stage.sourceIndex][stage[indexField]]=stage[field];}}
   saved.push({id:r.id,number:r.number,version:r.version});
  }
  data.records=next;data.rows=nextRows;data.stages=nextStages;for(const s of data.stages){const r=next.find(r=>r.id===s.recordId);if(r){s.name=r.data.contract.service_name;s.number=r.number;}}decorate();
  for(const r of saved)audit.unshift({id:'local-'+(++sequence),at:new Date().toISOString(),actorName:user.name,action:'contract-update',fields:['시험 화면 적용'],version:r.version});
  const result={saved};requests.set(body.requestId,{fingerprint,result:copy(result)});return result;
 }
 function apply(body){const structural=!!(body?.rowDeletes?.length||body?.tableSchemas?.length);if(!structural){const result=applyRecords(body);if(body.changes.length)data.lastStructureUndo=[];return result;}const fingerprint=JSON.stringify(body),prior=metaRequests.get(body.requestId);if(prior){if(prior.fingerprint!==fingerprint)fail('같은 저장 요청의 삭제 내용이 바뀌었습니다.',409);return copy(prior.result);}if(requests.has(body.requestId))fail('새 저장 요청 번호를 사용하세요.',409);const before=copy(data),oldAudit=copy(audit),oldRequests=new Map(requests),oldSequence=sequence;try{const result=applyRecords(body);data=structure.apply(data,before,body.rowDeletes||[],body.tableSchemas||[],()=>root.crypto?.randomUUID?.()||'trash-'+Date.now()+'-'+(++sequence));structure.validate(data,detailModel);decorate();result.deleted=copy(data.lastStructureUndo);metaRequests.set(body.requestId,{fingerprint,result:copy(result)});return result;}catch(error){data=before;audit=oldAudit;requests=oldRequests;sequence=oldSequence;throw error;}}
 function restoreRows(ids){const result=structure.restore(data,ids);structure.validate(result.data,detailModel);data=result.data;decorate();return state();}
 function schemaState(){return copy({version:data.structureVersion||0,schemas:data.tableSchemas||{}});}
 function trash(){return(data.recycleBin||[]).filter(e=>!e.restored).map(e=>({id:e.id,kind:e.kind,title:e.title,deletedAt:e.deletedAt,fields:e.labels||[],recordId:e.recordId,itemLabel:e.kind==='claim'?e.item.kind+' '+e.item.number+'회':e.kind==='reference'?e.item.kind+' '+e.item.round+'회':e.kind==='invoice'?'세금계산서':''}));}
 function editSource(index,values){
  if(!data.rows[index])fail('가져온 행이 없습니다.');const nextRows=copy(data.rows);nextRows[index]=copy(values);const rebuilt=build({headers:data.headers,rows:nextRows,headerRow:data.headerRow});
  const next=rebuilt.records.find(r=>r.data.contract.sourceIndex===index),old=data.records.find(r=>r.data.contract.sourceIndex===index);if(!next||!old)fail('번호와 용역명을 확인하세요.');
  next.version=old.version+1;next.kind=old.kind;next.departmentId=old.departmentId;next.data.contract.serviceKind=old.kind;next.data.contract.department=old.data.contract.department;next.data.claims=copy(old.data.claims);next.data.invoices=copy(old.data.invoices);
  if(old.data.contract.assignments)next.data.contract.assignments=copy(old.data.contract.assignments);for(const key of ['serviceLedger','serviceFiles','companyFirstLedger'])if(old.data.contract[key])next.data.contract[key]=copy(old.data.contract[key]);
  for(const key of Object.keys(rounds.bidFields))if(!Object.hasOwn(next.data.contract,key)&&Object.hasOwn(old.data.contract,key))next.data.contract[key]=old.data.contract[key];
  detailModel?.validate(next.data);
  for(const previous of data.stages.filter(s=>s.sourceIndex===index)){let stage=rebuilt.stages.find(x=>x.recordId===previous.recordId&&x.kind===previous.kind&&x.round===previous.round);const missing=[['amountIndex','amount'],['dateIndex','paidAt'],['claimIndex','claimDate']].filter(([field])=>previous[field]<0);if(!stage&&missing.some(([,field])=>previous[field])){stage={...copy(previous),amount:'',paidAt:'',claimDate:''};rebuilt.stages.push(stage);}if(stage)for(const [,field]of missing)stage[field]=previous[field];}
  data.rows=nextRows;data.records[data.records.indexOf(old)]=next;data.stages=data.stages.filter(s=>s.sourceIndex!==index).concat(rebuilt.stages.filter(s=>s.sourceIndex===index));data.issues=rebuilt.issues;decorate();return state();
 }
 function request(url,method='GET',body){const route=String(url).split('?')[0];if(route==='/api/status')return{deferredLogin:true,setupRequired:false,adminConfigured:false};if(route==='/api/session'||route==='/api/preview/session')return{user:copy(user),csrf:'local-only'};if(route==='/api/state')return state();if(route==='/api/revisions')return data.records.map(r=>({id:r.id,version:r.version}));if(route==='/api/changes'&&method==='POST')return apply(body);if(route==='/api/audit')return copy(audit);if(route==='/api/demo/bond-cases')return[];if(/^\/api\/contracts\/[^/]+\/attachments$/.test(route)&&method==='GET')return[];fail('이 시험본에서 지원하지 않는 작업입니다. 온라인 서버에는 연결하지 않았습니다.',400);}
 function restore(value){if(value.format!=='private-csv-test-v1'||JSON.stringify(value.headers)!==JSON.stringify(data.headers)||!Array.isArray(value.rows)||!Array.isArray(value.records)||!Array.isArray(value.stages))fail('이 시험 화면에서 내보낸 파일을 선택하세요.');const next={...data,...copy(value)};for(const r of next.records)detailModel?.validate(r.data);data=next;requests.clear();metaRequests.clear();decorate();}
 decorate();return{state,request,editSource,schemaState,trash,restoreRows,canUndoStructure:()=>!!data.lastStructureUndo?.length,undoStructure:()=>restoreRows(data.lastStructureUndo||[]),snapshot:()=>copy(data),restore,export:()=>({...copy(data),format:'private-csv-test-v1',exportedAt:new Date().toISOString()})};
}
if(typeof module==='object'&&module.exports)module.exports={create};else root.CsvTestStore={create};
})(typeof window==='object'?window:globalThis);
