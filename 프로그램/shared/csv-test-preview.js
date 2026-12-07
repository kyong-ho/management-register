(function(){'use strict';
 const payload=JSON.parse(document.getElementById('test-data').textContent),initial=JSON.stringify(payload),copy=x=>JSON.parse(JSON.stringify(x)),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let rows=copy(payload.rows),records=copy(payload.records),stages=copy(payload.stages),view='ledger',page=0,query='',dirty=false,applied=0,rawDraft=new Map(),workspace;
 const host=document.getElementById('main'),note=document.getElementById('test-status'),fieldIndex=name=>payload.headers.findIndex(h=>h.replace(/\s/g,'')===name);
 function status(s){note.textContent=s||'시험 화면 · 서버 연결 없음';}
 function render(){
  document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===view));
  document.getElementById('counts').textContent=records.length+'개 원본 행 · 관리번호별 유지 · 서버 전송 0건';
  if(view==='ledger'||view==='contracts'){
   workspace=ContractSheets.workspace({records:()=>records,canEdit:()=>true,userKey:()=> 'private-csv-test',isLedger:()=>true,ledgerTitle:()=> '설계 업무대장 · CSV 시험',ledgerNote:()=> 'CSV 원문 기준 · 수정 후 「시험 화면에 적용」 · 온라인 저장 없음',save:async change=>{const next=copy(records),nextRows=copy(rows);for(const c of change.changes){const r=next.find(r=>r.id===c.id);if(!r||r.version!==c.expectedVersion)throw Error('시험 화면의 최신 값을 다시 확인하세요.');r.data=copy(c.data);r.version++;for(const [key,label]of Object.entries(payload.map)){const i=fieldIndex(label);if(i>=0)nextRows[r.data.contract.sourceIndex][i]=String(r.data.contract[key]??'');}}records=next;rows=nextRows;syncStages();applied+=change.changes.length;dirty=false;status('시험 화면에만 반영했습니다 · 서버 전송 0건 · 닫기 전에 시험본 내보내기로 보관할 수 있습니다.');},onDirty:v=>dirty=v,toast:s=>status(s.replaceAll('저장했습니다','시험 화면에 적용했습니다')),openRecord:id=>openSource(id),openAssignments:id=>openSource(id),openAssignment:id=>openSource(id)});
   workspace.mount(host,view);
   // 이 시험본에는 검증되지 않은 청구를 생성하지 않는다. 회차별 원문은 별도 메뉴로 확인한다.
   host.querySelector('.sheet-tabs').hidden=true;
   host.querySelector('[data-new-contract]')?.remove();
   host.querySelector('[data-sheet-add-assignment]')?.remove();
   host.querySelector('[data-sheet-assignments]')?.remove();
   host.querySelector('[data-sheet-detail]').textContent='선택 용역 원본 보기';
   host.querySelector('[data-sheet-save]').textContent='시험 화면에 적용';
   host.querySelector('.sheet-help').textContent='기존 표와 같은 복사·붙여넣기·필터·정렬·F2 수정 · Ctrl+S도 시험 화면에만 반영됩니다. 청구·수금·지분의 원문은 왼쪽 메뉴에서 확인하세요.';
   return;
  }
  renderReference();
 }
 function syncStages(){for(const s of stages){const r=records.find(r=>r.id===s.recordId);s.name=r.data.contract.service_name;s.number=r.number;s.amount=rows[s.sourceIndex][s.amountIndex]||'';s.paidAt=rows[s.sourceIndex][s.dateIndex]||'';s.claimDate=rows[s.sourceIndex][s.claimIndex]||'';}}
 function openSource(id){if(dirty&&!confirm('아직 적용하지 않은 셀 수정은 취소됩니다. 원본을 열까요?'))return;const r=records.find(r=>r.id===id);query=r?.data.contract.management_no||r?.number||'';view='raw';page=0;rawDraft.clear();dirty=false;render();}
 function columnsAndRows(){
  if(view==='raw'){const cols=payload.headers.map((h,i)=>[i,h]).filter(([i,h])=>h||rows.some(r=>r[i]));return{cols,list:rows.map((r,i)=>({sourceIndex:i,sourceRow:i+payload.headerRow+1,values:r}))};}
  if(view==='issues')return{cols:[['field','항목'],['message','확인 내용']],list:payload.issues.map(i=>({sourceRow:i.row,values:i}))};
  if(view==='invoices')return{cols:[],list:[]};
  if(view==='general'){const labels=['계약번호','관리번호','용역명','분장유무','수행회사','분장지분율','분장수행금액','분장지급금액','분장담당자연락처','약정서발송및수령'];return{cols:labels.map(x=>[fieldIndex(x),x]),list:records.filter(r=>['분장유무','수행회사','분장수행금액'].some(k=>rows[r.data.contract.sourceIndex][fieldIndex(k)]?.trim())).map(r=>({sourceIndex:r.data.contract.sourceIndex,sourceRow:r.data.contract.sourceRow,values:rows[r.data.contract.sourceIndex]}))};}
  const cols=[['number','계약번호'],['name','용역명'],['kind','종류'],['round','회차'],['amount','원본 회차 금액'],['claimDate','청구·신청일 원문'],['paidAt','입금일 원문'],['status','검토 상태']];
  return{cols,list:stages.filter(s=>view==='stages'||s.kind===view).map(s=>({sourceIndex:s.sourceIndex,sourceRow:s.sourceRow,stage:s,values:s}))};
 }
 function cellPath(item,key){if(view==='raw'||view==='general')return Number(key);if(item.stage)return({amount:item.stage.amountIndex,paidAt:item.stage.dateIndex,claimDate:item.stage.claimIndex})[key];return null;}
 function renderReference(){
  const {cols,list:all}=columnsAndRows(),list=all.filter(r=>!query||Object.values(r.values).some(v=>String(v).toLowerCase().includes(query.toLowerCase()))),pages=Math.max(1,Math.ceil(list.length/40));page=Math.min(page,pages-1);
  const titles={raw:'CSV 원본 전체 · 모든 열',stages:'청구·수금 회차별 원문',선금:'선금 원문',기성:'기성 원문',준공:'준공 원문',general:'일반대장 · 분장 원문 연결',invoices:'세금계산서',issues:'확인할 항목'};
  host.innerHTML='<section class="ref"><h1>'+titles[view]+'</h1><p class="explain">'+(view==='invoices'?'이 CSV에는 세금계산서 번호·발행일·발행금액 열이 없어 계산서를 임의로 만들지 않았습니다.':view==='issues'?'설명과 변경 이력은 원문에 보존했습니다. 계약 번호가 같은 원본 행도 관리번호별로 유지했습니다.':view==='raw'?'총계 행을 포함한 원본을 보존합니다. 변경한 칸은 시험 화면에 적용해야 다른 대장에도 연결됩니다.':view==='general'?'설계 원본의 같은 행을 참조합니다. 분장 지분·약정 이력을 임의의 신규 계약이나 청구로 바꾸지 않았습니다.':'회차별 금액·입금일을 원문 그대로 연결했습니다. 청구액과 수금액의 구분 및 전체/당사지분 기준 확인 전이므로 확정 거래나 계산서로 자동 생성하지 않았습니다.')+'</p><div class="ref-tools"><input id="search" placeholder="계약번호·관리번호·용역명 찾기" value="'+esc(query)+'"><button id="apply">시험 화면에 적용</button><button id="prev">이전</button><span>'+list.length+'행 · '+(page+1)+' / '+pages+'</span><button id="next">다음</button></div><div class="ref-scroll"><table><thead><tr><th>CSV 행</th>'+cols.map(([key,label])=>'<th>'+esc(label)+'</th>').join('')+'</tr></thead><tbody>'+list.slice(page*40,(page+1)*40).map((r,ri)=>'<tr><td>'+r.sourceRow+'</td>'+cols.map(([key])=>{const col=cellPath(r,key),editable=col!=null&&col>=0,rawKey=r.sourceIndex+':'+col,value=rawDraft.has(rawKey)?rawDraft.get(rawKey):r.values[key];return'<td '+(editable?'tabindex="0" data-item="'+ri+'" data-key="'+esc(key)+'" class="editable" title="두 번 클릭 또는 F2로 원문 수정"':'')+'>'+esc(value)+'</td>';}).join('')+'</tr>').join('')+'</tbody></table></div></section>';
  document.getElementById('search').oninput=e=>{query=e.target.value;page=0;const pos=e.target.selectionStart;renderReference();const s=document.getElementById('search');s.focus();s.setSelectionRange(pos,pos);};
  document.getElementById('prev').onclick=()=>{page=Math.max(0,page-1);renderReference();};document.getElementById('next').onclick=()=>{page=Math.min(pages-1,page+1);renderReference();};
  function edit(td){if(!td||td.querySelector('textarea'))return;const item=list[page*40+Number(td.dataset.item)],col=cellPath(item,td.dataset.key),key=item.sourceIndex+':'+col,input=document.createElement('textarea');input.value=rawDraft.get(key)??rows[item.sourceIndex][col]??'';td.textContent='';td.append(input);let done=false;function finish(cancel){if(done)return;done=true;if(!cancel){rawDraft.set(key,input.value);dirty=true;status('시험용 수정 대기 · 서버 전송 없음');}renderReference();}input.onblur=()=>finish(false);input.onkeydown=e=>{if(e.key==='Escape')finish(true);if((e.ctrlKey||e.metaKey)&&e.key==='Enter')finish(false);};input.focus();}
  host.ondblclick=e=>edit(e.target.closest('[data-item]'));host.onkeydown=e=>{if(e.key==='F2'){e.preventDefault();edit(e.target.closest('[data-item]'));}};
  document.getElementById('apply').onclick=()=>{for(const [key,value]of rawDraft){const [r,c]=key.split(':').map(Number);rows[r][c]=value;const record=records.find(x=>x.data.contract.sourceIndex===r);if(!record)continue;for(const [field,label]of Object.entries(payload.map))if(fieldIndex(label)===c)record.data.contract[field]=value;const numeric=label=>{const v=Number(String(rows[r][fieldIndex(label)]||'').replaceAll(',',''));return Number.isFinite(v)?v:0;};record.number=rows[r][fieldIndex('계약번호')];record.data.contract.amount=numeric('총계약금액');record.data.contract.ownShareAmount=numeric('총경호지분');record.data.contract.referenceReceived=numeric('수금총액');record.data.contract.referenceBalance=numeric('잔액');record.data.contract.referenceRate=rows[r][fieldIndex('수금율(%)')];record.version++;}applied+=rawDraft.size;rawDraft.clear();dirty=false;syncStages();renderReference();status('시험 화면에만 반영했습니다 · 서버 전송 0건');};
 }
 document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{if(dirty&&!confirm('적용하지 않은 수정은 취소하고 이동할까요?'))return;rawDraft.clear();dirty=false;view=b.dataset.view;page=0;query='';render();});
 document.getElementById('export-test').onclick=()=>{if(dirty)return status('먼저 시험 화면에 적용한 뒤 내보내세요.');const data={format:'private-csv-test-v1',headers:payload.headers,rows,records,stages,exportedAt:new Date().toISOString()},a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));a.href=url;a.download='CSV_시험수정본.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);status('시험 수정본을 PC 파일로 내보냈습니다 · 서버 저장 없음');};
 document.getElementById('restore-test').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const d=JSON.parse(await f.text());if(d.format!=='private-csv-test-v1'||JSON.stringify(d.headers)!==JSON.stringify(payload.headers)||!Array.isArray(d.rows)||!Array.isArray(d.records)||!Array.isArray(d.stages))throw Error('이 시험 화면에서 내보낸 파일을 선택하세요.');if(dirty&&!confirm('아직 적용하지 않은 수정을 취소하고 불러올까요?'))return;rows=copy(d.rows);records=copy(d.records);stages=copy(d.stages);rawDraft.clear();dirty=false;render();status('PC의 시험 수정본을 불러왔습니다 · 서버 전송 없음');}catch(err){status(err.message);}};
 window.addEventListener('beforeunload',e=>{if(dirty||applied){e.preventDefault();e.returnValue='';}});
 window.CsvTestPreview={snapshot:()=>copy({rows,records,stages}),serverRequests:0};
 status('시험 자료 반영 완료 · 서버 연결 차단 · 수정은 이 화면에서만 적용됩니다.');render();
})();
