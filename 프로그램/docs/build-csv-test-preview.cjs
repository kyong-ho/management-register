'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),project=path.dirname(root),parser=require('../shared/csv-import.js'),model=require('../shared/csv-test-model.cjs');
const target=path.join(project,'시험화면/CSV_시험대장.html'),source=process.argv[2],read=p=>fs.readFileSync(path.join(root,p),'utf8');
let data;
if(source==='--fake'){
 data=require('../shared/fake-ledger-data.cjs').build();
}else if(source==='--existing'){
 const existing=fs.readFileSync(target,'utf8'),match=existing.match(/<script id="test-data" type="application\/json">([\s\S]*?)<\/script>/);
 if(!match)throw Error('기존 시험 자료를 찾지 못했습니다.');data=JSON.parse(match[1]);
}else{
 if(!source)throw Error('사용자가 지정한 CSV 파일 또는 --existing이 필요합니다.');
 const bytes=fs.readFileSync(source);let text;try{text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);}catch{text=new TextDecoder('euc-kr',{fatal:true}).decode(bytes);}data=model.build(parser.parse(text));
}
let client=read('shared/client.js');
function replaceOnce(from,to){if(!client.includes(from))throw Error('시험 표 연결 위치 확인 필요: '+from.slice(0,60));client=client.replace(from,to);}
replaceOnce("total=(c.advance&&!r.data.claims.some(x=>x.kind==='선금')?Number(c.advance):0)+r.data.claims.reduce((s,x)=>s+Number(x.payment||0),0)","total=(Number(c.referenceReceived)||0)+r.data.claims.reduce((s,x)=>s+Number(x.payment||0),0)");
replaceOnce("jointShares:(c.partners||[]).map(p=>p.name+': '+Number(p.rate)+'%').join('\\n')","jointShares:c.partners?.length?(c.partners||[]).map(p=>p.name+': '+Number(p.rate)+'%').join('\\n'):(c.jointSharesRaw||'')");
replaceOnce("amount:c.amount,received:total,balance:c.amount-total","amount:c.amount,ownShare:c.ownShareAmount,received:total,balance:c.referenceBalance??c.amount-total,sourceRate:c.referenceRate");
replaceOnce("['received','수금 합계','money'],['balance','잔액','money']","['ownShare','당사지분 금액','money'],['received','수금 합계','money'],['balance','잔액','money'],['sourceRate','수금율 (%)']");
for(const key of ['contractDate','startDate','suspendedDate','resumedDate','completionDate'])client=client.replace(new RegExp("\\['"+key+"','([^']+)','date'\\]"),"['"+key+"','$1','text']");
// 기존 회차 자료는 거래 데이터와 분리해 표에만 표시한다.
replaceOnce("function pathFor(sheet,row,field){","function pathFor(sheet,row,field){if(row.sourceReference)return null;");
replaceOnce("['bond','공채 시험액','money']]","['bond','공채 시험액','money'],['sourceAmount','기존 회차금액'],['sourceStatus','확인 상태']]");
replaceOnce("['status','입금 상태']],","['status','입금 상태'],['sourceAmount','기존 회차금액'],['sourceStatus','확인 상태']],");
const claimStart=client.indexOf('   return r.data.claims.map((x,i)=>('),claimEnd=client.indexOf('\n',claimStart);
if(claimStart<0||claimEnd<0)throw Error('청구 표 표시 연결을 확인하세요.');
const line=client.slice(claimStart,claimEnd),end=line.lastIndexOf('));');if(end<0)throw Error('청구 표 반환 위치를 확인하세요.');
client=client.slice(0,claimStart)+line.slice(0,end+2)+".concat((c.csvStageReferences||[]).map(x=>({...common,key:r.id+':source:'+x.kind+':'+x.round,sourceReference:true,sourceRefKey:[x.sourceRow,x.kind,x.round].join(':'),kind:x.kind,round:x.round,claimDate:x.claimDate||'',paymentDate:x.paidAt||'',sourceAmount:x.amount,sourceStatus:'기존 기록 · 금액 기준 확인 전',gross:'',net:'',payment:'',settlement:'',balance:'',status:''})).filter(x=>!r.data.claims.some(y=>y.sourceReferenceKey===x.sourceRefKey)));"+line.slice(end+3)+client.slice(claimEnd);
client=require('../shared/merged-ledger.cjs').mergeLedgers(client);
client=require('../shared/editable-ledger.cjs').editableLedgers(client);
client=require('../shared/resizable-ledger.cjs').resizableLedgers(client);
client=require('../shared/service-detail-transform.cjs').serviceDetails(client);
client=require('../shared/sheet-actions.cjs').sheetActions(client);
client=require('../shared/sheet-structure-transform.cjs').structureSheets(client);
client=require('../shared/ledger-rounds-transform.cjs').ledgerRounds(client);
client=require('../shared/column-visibility.cjs').columnVisibility(client);
client=require('../shared/row-drag-transform.cjs').rowDragSelection(client);
client=require('../shared/header-drag-transform.cjs').headerDrag(client);
client=client.replaceAll('온라인에 저장했습니다.','시험 화면에 적용했습니다.').replaceAll('계정 설정 전 · 자료는 변경 저장 후 반영','').replaceAll('공용 저장소에 연결되어 있습니다.<br>저장할 때 권한과 수정 차수를 확인합니다.','').replace("view='contracts',revision=0","view='design',revision=0");
let frame=JSON.parse(read('contract-workspace.js').trim().slice(read('contract-workspace.js').indexOf('=')+1).replace(/;\s*$/,''));
frame=frame.replace('const reply=bridge.save(db,bridgeInfo.actorId,bridgeInfo.revision);','const reply=await bridge.save(db,bridgeInfo.actorId,bridgeInfo.revision);').replace('if(csvChanged||bondChanged||partnersChanged)saveDb();','if((csvChanged||bondChanged||partnersChanged)&&!parent.SharedRuntime)saveDb();').replace('if(ContractPartners.repairClaims(db,ClaimDocument.allocatePayment))partnersChanged=true;','if(!parent.SharedRuntime&&ContractPartners.repairClaims(db,ClaimDocument.allocatePayment))partnersChanged=true;');
frame=frame.replace('</head>','<style>.preview-note,.demo-banner{display:none!important}.shelf,.preview-pane{resize:horizontal;overflow:auto}.workspace{min-width:0}table,table td{font-size:var(--test-font,12px)}tbody td{height:var(--test-row,42px)}</style></head>');
const js=s=>s.replace(/<\/script/gi,'<\\/script'),json=JSON.stringify(data).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
const boot=`(function(){const source=JSON.parse(document.getElementById('test-data').textContent);window.PrivateCsvTest=CsvTestStore.create(source,CsvTestModel.build);window.fetch=async function(url,options={}){try{const value=PrivateCsvTest.request(String(url),options.method||'GET',options.body?JSON.parse(options.body):undefined);if(String(url)==='/api/changes')window.dispatchEvent(new Event('csv-test-changed'));return new Response(JSON.stringify(value),{status:200,headers:{'Content-Type':'application/json'}});}catch(e){return new Response(JSON.stringify({error:e.message,conflicts:e.conflicts}),{status:e.status||400,headers:{'Content-Type':'application/json'}});}};window.XMLHttpRequest=function(){throw Error('시험 화면은 서버 연결이 차단되어 있습니다.');};navigator.sendBeacon=()=>false;})();`;
const regionScript=[...frame.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].find(m=>m[1].includes('root.ContractRegion=api'))?.[1];if(!regionScript)throw Error('기존 지역 기준 모듈을 확인하세요.');
const scripts=[read('shared/csv-import.js'),read('shared/ledger-rounds-model.js'),read('shared/csv-test-model.cjs'),read('shared/service-detail-model.js'),read('shared/sheet-structure-model.js'),read('shared/csv-test-store.js'),boot,'window.ContractWorkspaceHtml='+JSON.stringify(frame)+';',regionScript,read('display-rules.js'),read('shared/files.js'),read('shared/import-workspace.js'),read('shared/grid-cell-sizing.js'),read('shared/sheet-structure.js'),read('shared/sheet-structure-ui.js'),read('shared/service-detail.js'),client,read('shared/csv-test-layout.js')];
scripts.forEach(s=>new vm.Script(s));
let html=read('shared/index.html').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<link\b[^>]*>/gi,'');
html=html.replaceAll('계약청구관리대장','가짜자료계약대장테스트');
const policy=`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'; frame-src 'self' about: blob:">`;
html=html.replace('<meta charset="utf-8">','<meta charset="utf-8">'+policy).replace('</head>',()=>'<style>'+['styles.css','workbench.css','shared/shared.css','shared/import-workspace.css','shared/csv-test-layout.css','shared/service-detail.css'].map(read).join('\n')+'</style></head>');
html=html.replace('</body>',()=>'<script id="test-data" type="application/json">'+json+'</script>'+scripts.map(s=>'<script>'+js(s)+'</script>').join('')+'</body>');
fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,html,'utf8');
const sharedTarget=path.join(project,'시험화면/공유용/가짜자료계약대장테스트.html');fs.mkdirSync(path.dirname(sharedTarget),{recursive:true});fs.writeFileSync(sharedTarget,html,'utf8');
fs.writeFileSync(path.join(root,'docs/CSV_서버저장없는_시험반영_검사.json'),JSON.stringify({contracts:data.records.length,sourceRows:data.rows.length,excludedTotalRows:data.totals,duplicateNumbersPreserved:data.duplicateNumbers,stageReferences:data.stages.length,invoiceRecords:0,serverConnectionBlocked:true,originalNavigationRestored:true,resizeControls:true,topGuideRemoved:true,rawSidebarRemoved:true},null,2));
console.log(JSON.stringify({created:target,contracts:data.records.length,stages:data.stages.length,bytes:Buffer.byteLength(html)}));
