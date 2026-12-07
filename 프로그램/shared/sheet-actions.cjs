/* 선택 셀 수정·내용 지우기와 PC 파일 저장을 기존 표에 연결한다. */
'use strict';
function sheetActions(source){
 const start=source.indexOf('/* SHEET_GRID_START */'),end=source.indexOf('/* SHEET_GRID_END */');let grid=source.slice(start,end);
 function replace(from,to){if(!grid.includes(from))throw Error('표 작업 버튼 연결 위치 확인 필요: '+from.slice(0,80));grid=grid.replace(from,()=>to);}
 replace("for(const {row,field,raw}of cells)","for(const {row,field,raw,clear=false}of cells)");
 replace("value=typed(raw,type)","value=clear&&row.sourceReference&&field==='sourceAmount'?'':typed(raw,type)");
 const clearModel=`function clearCells(sheet,cells){const edits=[],required=new Set(['number','name','kind','round','department']);let skipped=0;for(const {row,field}of cells){const path=pathFor(sheet,row,field),col=columns[sheet].find(c=>c[0]===field);if(field==='received'&&draft(row.recordId).data.claims.some(x=>Number(x.payment)>0)){skipped++;continue;}if(!path||required.has(field)||field==='gross'||sheet==='invoices'&&['amount','issued','due'].includes(field)||!row.sourceReference&&field==='claimDate'||['ledger','contracts'].includes(sheet)&&field==='amount'){skipped++;continue;}const money=col?.[2]==='money';edits.push({row,field,clear:true,raw:money&&!(row.sourceReference&&field==='sourceAmount')?'0':''});}if(edits.length)edit(sheet,edits);return{cleared:edits.length,skipped};}\n  `;
 replace("return{rows:valueRows,pathFor,edit,changes",clearModel+"return{rows:valueRows,pathFor,edit,clear:clearCells,changes");
 replace("let host,sheet='contracts'","let editError='',host,sheet='contracts'");
 replace("host.querySelector('[data-sheet-save]').disabled=busy||!m.hasPending()||!options.canEdit();","host.querySelector('[data-sheet-save]').disabled=busy||!options.canEdit();host.querySelector('[data-sheet-edit]').disabled=busy||!selection||!options.canEdit();host.querySelector('[data-sheet-clear]').disabled=busy||!selection||!options.canEdit();");
 replace("function apply(cells){if(busy||!options.canEdit())return status('조회 전용입니다.');try{m.edit(sheet,cells);paint();focusCell();}catch(error){paint();focusCell();status(error.message);options.toast(error.message);}}","function apply(cells){if(busy||!options.canEdit())return false;try{m.edit(sheet,cells);editError='';paint();focusCell();return true;}catch(error){editError=error.message;paint();focusCell();status(error.message);options.toast(error.message);return false;}}");
 replace("if(commit)apply([{row,field:col[0],raw:input.value}]);else{paint();focusCell();}};","if(commit)return apply([{row,field:col[0],raw:input.value}]);paint();focusCell();return true;};");
 replace("finish(true);save();return;","if(finish(true))save();return;");
 const save=/  async function save\(\)\{[^\r\n]+\}/.exec(grid);if(!save)throw Error('표 저장 함수를 확인하세요.');
 replace(save[0],`  async function save(){if(busy||!options.canEdit())return false;if(editError){const message=editError;editError='';options.toast(message);return false;}let message='';try{busy=true;status('PC 수정본을 저장하는 중…');if(m.hasPending()){const change=m.changes();await options.save(change);m.reset();paint();}if(!root.CsvTestPersistence?.download())throw Error('PC 저장 파일을 만들지 못했습니다. 다른 입력을 먼저 적용하세요.');options.toast('수정본 파일을 PC에 저장했습니다.');return true;}catch(error){message=error.message;options.toast(message);return false;}finally{busy=false;if(host?.isConnected)status(message);}}
  function clearSelected(){if(busy||!options.canEdit()||!selection)return;try{const b=range(),cells=[];for(let r=b.r0;r<=b.r1;r++)for(let c=b.c0;c<=b.c1;c++)cells.push({row:rows[r],field:cols[c][0]});const result=m.clear(sheet,cells);editError='';paint();focusCell();status(result.cleared+'셀 내용 지움'+(result.skipped?' · 필수값·계산값 '+result.skipped+'셀 유지':'')+' · 금액 입력 칸은 0으로 처리합니다.');}catch(err){options.toast(err.message);status(err.message);}}
  function editSelected(){if(!selection||busy)return;const td=host.querySelector('[data-r="'+selection.r+'"][data-c="'+selection.c+'"]');if(td)editCell(td);}`);
 replace("<button type=\"button\" data-sheet-copy>복사</button>","<button type=\"button\" data-sheet-edit>수정</button><button type=\"button\" data-sheet-clear title=\"선택한 입력 셀의 내용 지우기 · Delete · 실행 취소 가능\">내용 지우기</button><button type=\"button\" data-sheet-copy>복사</button>");
 replace(">변경 저장</button>",">저장</button>");
 replace("host.onclick=e=>{const tab=","host.onclick=e=>{if(e.target.closest('[data-sheet-edit]'))return editSelected();if(e.target.closest('[data-sheet-clear]'))return clearSelected();const tab=");
 replace("if(!selection)return;let r=selection.er,c=selection.ec;","if(!selection)return;if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();clearSelected();return;}let r=selection.er,c=selection.ec;");
 return source.slice(0,start)+grid+source.slice(end);
}
module.exports={sheetActions};
