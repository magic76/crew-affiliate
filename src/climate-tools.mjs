// Capacity is not electrical input power. Factors beyond cited baselines are editorial estimates.
export function dehumidifier(v){
 const {area,west,top,damp,hours,watts,rate}=v;
 if(![area,west,top,damp,hours,watts,rate].every(Number.isFinite)||area<0.5||area>50||![west,top,damp].every(x=>x===0||x===1)||hours<0||hours>24||watts<0||watts>3000||rate<0||rate>100)return null;
 const target=area*3.3*.24*(1+.1*west+.1*top+.3*damp);
 const size=[6,8,10,12,14,16,18,20,22,24,26,30].find(n=>n+1e-9>=target)??null;
 const kwh=watts/1000*hours*30;
 return {target,size,kwh,cost:kwh*rate};
}
export function airConditioner(v){
 const {area,high,west,top,people,heat,hours,watts,rate}=v;
 if(![area,high,west,top,people,heat,hours,watts,rate].every(Number.isFinite)||area<0.5||area>50||![high,west,top,heat].every(x=>x===0||x===1)||!Number.isInteger(people)||people<0||people>30||hours<0||hours>24||watts<0||watts>15000||rate<0||rate>100)return null;
 // Energy agency: 450 kcal/h per ping, 500 for west-facing OR top floor.
 // Additional 20% for high ceiling, 10% for both exposures; illustrative extra occupants and heat source.
 const kcal=area*(west||top?500:450)*(1+.2*high+.1*(west&&top?1:0))+(Math.max(0,people-2)*100)+(heat?400:0);
 const kw=kcal/860,kwh=watts/1000*hours*30;
 return {kw,kcal,rt:kw/3.517,localTon:kw/2.326,kwh,cost:kwh*rate};
}
export function climateResult(kind,v){
 const r=kind==='dehumidifier'?dehumidifier(v):airConditioner(v);
 if(!r)return '請輸入有效數值';
 const cost='；每月約 '+r.kwh.toFixed(2)+' 度、'+r.cost.toFixed(2)+' 元';
 if(kind==='dehumidifier')return '需求約 '+r.target.toFixed(2)+' L／日；'+(r.size===null?'超出一般規格試算範圍，建議請業者評估或分區除濕':'建議參考 '+r.size+' L／日以上級距')+cost;
 return '建議冷房能力約 '+r.kw.toFixed(2)+' kW（'+Math.round(r.kcal)+' kcal/h；'+r.rt.toFixed(2)+' 美制冷凍噸 RT／'+r.localTon.toFixed(2)+' 台灣常見俗稱噸）'+cost+(r.kw>10?'；大型空間請業者評估':'');
}
export const climateClient=[dehumidifier,airConditioner,climateResult].map(fn=>fn.toString()).join('\n');
