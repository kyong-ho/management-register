'use strict';
function serviceDetails(source){
 const start=source.indexOf('/* SHEET_GRID_START */'),end=source.indexOf('/* SHEET_GRID_END */');let grid=source.slice(start,end);
 const from='esc(display(row[col[0]],col[2]))';if(!grid.includes(from))throw Error('용역명 팝업 연결 위치를 확인하세요.');
 grid=grid.replace(from,()=>"(col[0]==='name'?'<button type=\"button\" class=\"service-name-link\" data-service-detail=\"'+esc(row.recordId)+'\">'+esc(display(row[col[0]],col[2]))+'</button>':esc(display(row[col[0]],col[2])))");
 const key="host.onkeydown=e=>{if(editing||!e.target.closest('[data-cell]'))return;";if(!grid.includes(key))throw Error('용역명 키보드 연결을 확인하세요.');grid=grid.replace(key,"host.onkeydown=e=>{const service=e.target.closest('[data-service-detail]');if(service&&['Enter',' '].includes(e.key)){e.preventDefault();e.stopPropagation();root.ServiceDetail.open(service.dataset.serviceDetail);return;}if(editing||!e.target.closest('[data-cell]'))return;");
 source=source.slice(0,start)+grid+source.slice(end);
 const open="openRecord:id=>{if(sheets.isBusy()";if(!source.includes(open))throw Error('상세 화면 열기 연결을 확인하세요.');
 return source.replace(open,"openRecord:id=>{if(window.ServiceDetail&&!sheets.isBusy()&&!assignments.isBusy()){window.ServiceDetail.open(id);return;}if(sheets.isBusy()");
}
module.exports={serviceDetails};
