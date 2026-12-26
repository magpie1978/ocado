const defaults={basic:13.96,evening:1.12,sunday:1.40,sunday_evening:3.49,day_ot:17.45,evening_ot:18.57,weekly_limit:40,period_anchor:'2026-11-16'};
const categories=[['basic','Basic pay','#6550c9'],['evening','Evening premium','#9b86ec'],['sunday','Sunday premium','#36a69b'],['sunday_evening','Sunday evening premium','#6bd1bd'],['day_ot','Day overtime','#eea35b'],['evening_ot','Evening overtime','#d97657'],['incentive','Incentives','#8593a6']];
const dayNum=d=>Math.round(Date.parse(d+'T00:00:00Z')/86400000);
const dateOf=n=>new Date(n*86400000).toISOString().slice(0,10);
const addDays=(d,n)=>dateOf(dayNum(d)+n);
const dow=n=>new Date(n*86400000).getUTCDay();
const weekStart=d=>addDays(d,-((dow(dayNum(d))+6)%7));
const minutes=t=>{const [h,m,s]=t.split(':').map(Number);return h*60+m+(s||0)/60};
const duration=(a,b)=>(b-a+1440)%1440;
const round=n=>Math.round((n+1e-9)*100)/100;
const overlap=(a,b,c,d)=>Math.max(0,Math.min(b,d)-Math.max(a,c));
const periodStart=(d,anchor)=>addDays(anchor,Math.floor((dayNum(d)-dayNum(anchor))/28)*28);
function calculate(shifts,rates=defaults){
 const used={};
 return [...shifts].sort((a,b)=>a.shift_date.localeCompare(b.shift_date)||a.scheduled_start.localeCompare(b.scheduled_start)||String(a.id).localeCompare(String(b.id))).map(s=>{
 const day=dayNum(s.shift_date),start=minutes(s.scheduled_start),scheduled=duration(start,minutes(s.scheduled_end)),end=start+scheduled;
 const ready=!!(s.actual_start&&s.actual_end);
 let actualStart=ready?minutes(s.actual_start):start;
 if(actualStart-start>720)actualStart-=1440;else if(start-actualStart>720)actualStart+=1440;
 const actualEnd=ready?actualStart+duration(minutes(s.actual_start),minutes(s.actual_end)):end;
 const week=weekStart(s.shift_date),usedBefore=used[week]||0,basic=s.is_overtime?0:Math.min(scheduled,Math.max(0,Number(rates.weekly_limit)*60-usedBefore));
 if(!s.is_overtime)used[week]=usedBefore+scheduled;
 const otStart=start+basic, paidEnd=Math.max(end,actualEnd),ot=Math.max(0,paidEnd-otStart);
 let regularDay=0,sundayDay=0,sundayEve=0,dayOT=0;
 for(let i=-1;i<=2;i++){
 const dayStart=i*1440+300,dayEnd=i*1440+1080;
 if(!s.is_overtime){
 const dayM=overlap(start,end,dayStart,dayEnd);regularDay+=dayM;
 if(dow(day+i)===0){sundayDay+=dayM;sundayEve+=overlap(start,end,dayEnd,(i+1)*1440+300);}
 }
 dayOT+=overlap(otStart,paidEnd,dayStart,dayEnd);
 }
 const h={basic:basic/60,evening:s.is_overtime?0:Math.max(0,scheduled-regularDay-sundayEve)/60,sunday:sundayDay/60,sunday_evening:sundayEve/60,day_ot:dayOT/60,evening_ot:Math.max(0,ot-dayOT)/60};
 const amounts=Object.fromEntries(Object.entries(h).map(([k,v])=>[k,round(v*Number(rates[k]))]));amounts.incentive=Number(s.incentive)||0;
 const gross=round(Object.values(amounts).reduce((a,b)=>a+b,0));
 return {...s,week,ready,scheduled:scheduled/60,actual:ready?(actualEnd-actualStart)/60:null,ot:ot/60,gross,amounts,h};
 })
}
function totals(rows){const t={gross:0,scheduled:0,actual:0,ot:0,complete:0,amounts:{},h:{}};for(const s of rows){t.scheduled+=s.scheduled;if(s.ready){t.complete++;t.actual+=s.actual;t.ot+=s.ot;t.gross+=s.gross;for(const [k,v] of Object.entries(s.amounts))t.amounts[k]=(t.amounts[k]||0)+v;for(const [k,v] of Object.entries(s.h))t.h[k]=(t.h[k]||0)+v;}}return t}
function payslip(rows,rates,adj={}){
 const weeks=Array.from({length:4},(_,i)=>({week:i+1,rows:rows.filter(s=>s.week===addDays(adj.period_start,i*7)&&s.ready)}));
 let lines=[];for(const [k,label] of categories.slice(0,6)){for(const w of weeks){const units=w.rows.reduce((sum,s)=>sum+s.h[k],0);lines.push({label:label+' Wk'+w.week,units,rate:Number(rates[k]),amount:round(units*Number(rates[k]))});}}
 lines.push({label:'Incentives',amount:round(rows.filter(s=>s.ready).reduce((a,s)=>a+s.amounts.incentive,0))},{label:'Uniform allowance',amount:Number(adj.uniform_allowance)||0},{label:'Other gross adjustments',amount:Number(adj.other_gross)||0});
 return {lines,gross:round(lines.reduce((a,x)=>a+x.amount,0)),incomplete:rows.filter(s=>!s.ready).length};
}
if(typeof module!=='undefined')module.exports={defaults,calculate,totals,payslip,periodStart,addDays,dayNum,weekStart};
