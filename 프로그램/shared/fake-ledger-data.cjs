'use strict';
const model=require('./csv-test-model.cjs'),M=require('./service-detail-model.js'),R=require('./ledger-rounds-model.js');
const iso=(year,month,day,offset=0)=>new Date(Date.UTC(year,month-1,day+offset)).toISOString().slice(0,10);
function build(count=240){if(!Number.isInteger(count)||count<201||count>1000)throw Error('가짜 자료는 201~1000개로 만듭니다.');
 const headers=['순번','계약번호','계약순번','관리번호','원계약번호','발주처','용역명','발주구분','공동도급지분율','주관부서명','업무담당자','계약일','착수일','중지일','해제일','준공일','총계약금액','총경호지분','수금총액','잔액','수금율(%)','기초금액','예정금액','낙찰금액','선금청구일'];
 for(const d of R.definitions){headers.push(d.label,d.label+'입금일');if(d.kind==='기성')headers.push(d.claimLabel);}headers.push('준공금','준공금신청일','준공금입금일');
 const rows=[];
 for(let i=1;i<=count;i++){const n=String(i).padStart(3,'0'),year=2025+i%2,month=1+i%6,day=1+i%20,amount=100000000+i*1000000,date=offset=>iso(year,month,day,offset),companyNames=['A','B','C'].map(s=>'가짜회사'+s+'_'+String(1+i%8).padStart(2,'0')),rates=[55,30,15];
  const values={'순번':String(i),'계약번호':'가짜-'+year+'-'+n,'계약순번':String(1+i%3),'관리번호':'가짜관리-'+n,'원계약번호':'가짜원계약-'+n,'발주처':'가상발주처_'+String(1+i%24).padStart(2,'0'),'용역명':'가짜 '+['도로설계','하천정비','도시계획','환경조사','상하수도','공원설계'][i%6]+' 용역 '+n,'발주구분':['예시 PQ','예시 일반','예시 협상'][i%3],'공동도급지분율':companyNames.map((s,j)=>s+': '+rates[j]+'%').join('\n'),'주관부서명':'가짜부서_'+String(1+i%5),'업무담당자':'가짜담당_'+String(1+i%12).padStart(2,'0'),'계약일':date(0),'착수일':date(7),'중지일':i%7===0?date(90):'','해제일':i%7===0?date(105):'','준공일':date(300),'총계약금액':String(amount),'총경호지분':String(amount*55/100),'기초금액':String(amount*12/10),'예정금액':String(amount*11/10),'낙찰금액':String(amount),'선금청구일':date(10)};
  let received=0;for(let a=1;a<=3;a++){if(a>1+i%3)continue;const value=amount*(a===1?10:5)/100;values['선금'+a+'회']=String(value);values['선금'+a+'회입금일']=date(15+a*7);received+=value;}
  const progress=1+i%10;for(let round=1;round<=progress;round++){const d=R.definitions.find(x=>x.kind==='기성'&&x.round===round);values[d.label]=String(amount*5/100);values[d.claimLabel]=date(35+round*14);const paid=round<progress||i%2===0;values[d.label+'입금일']=paid?date(40+round*14):'';if(paid)received+=amount*4/100;}
  values['수금총액']=String(received);values['잔액']=String(amount-received);values['수금율(%)']=(received/amount*100).toFixed(2);rows.push(headers.map(h=>values[h]??''));
 }
 const data=model.build({headers,rows,headerRow:1});
 for(const r of data.records){const c=r.data.contract;let companyIndex=0;c.serviceLedger=M.seed(r.data,()=>r.id+'-company-'+(companyIndex++));c.serviceLedger.companies.forEach((p,j)=>p.id=r.id+'-company-'+j);c.serviceLedger.bond={rate:2,unit:5000,basis:'claim',minContract:0,minBase:'gross'};c.partners=c.serviceLedger.companies.map(p=>({name:p.name,rate:p.rate}));c.partnerNeedsReview=false;
  const shares=M.allocate(c.amount,[55,30,15]);c.companyFirstLedger={version:1,rows:c.serviceLedger.companies.map((p,j)=>{const contractAmount=shares[j],advance=contractAmount/10,progress=contractAmount/20,settlement=contractAmount/100,advanceBond=Math.floor(advance*.02/5000)*5000,progressBond=Math.floor(progress*.02/5000)*5000,totalBond=Math.floor(contractAmount*.02/5000)*5000;return{id:r.id+'-manual-'+j,name:p.name,shareRate:p.rate,contractAmount,advance,progress,settlement,advanceBalance:advance-settlement,advanceBond,netReceived:progress-settlement,progressBond,totalBond,remainingBond:totalBond-advanceBond-progressBond,balance:contractAmount-progress};})};M.validate(r.data);
 }
 data.demo={fake:true,count,version:1,notice:'모든 용역·발주처·회사·담당자·금액은 연습용 가짜 자료입니다.'};return data;
}
module.exports={build};
