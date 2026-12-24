// unit-price-client.js 下一批草稿（stage-next，未 push／未上線）
// 基於 stage-merge 版（已含 quantity min/step 同步修正）＋ a11y 草稿，
// 唯一新增：calc() 每次計算都重算每個欄位的 aria-invalid——
// 失敗欄位設 aria-invalid="true"，恢復有效時 removeAttribute 移除。
// 結果區 #unit-result 的 role="status" aria-live="polite" 在
// src/unit-price.mjs 的 unitMarkup() 既有標記中，本檔不需、也不更動它。
import {unitPrice,MODES} from './unit-price-model.js';
const form=document.querySelector('#unit-price');
const fmt=n=>new Intl.NumberFormat('zh-TW',{maximumFractionDigits:4}).format(n);
const KEYS=['price','shipping','packs','quantity'];
// 鏡像 src/unit-price.mjs unitPrice() 的逐欄位 null 條件，讓
// values.some(x=>!x) 這種「模型層失敗」也能標到真正出問題的欄位，
// 而不只靠瀏覽器 constraint validation（兩者涵蓋範圍不同，見 notes）。
function fieldBad(key,value){
 if(!Number.isFinite(value))return true; // 空欄位 valueAsNumber 為 NaN
 if(key==='price'||key==='shipping')return value<0;
 if(key==='packs')return value<=0||!Number.isInteger(value);
 return value<=0; // quantity
}
function markInvalid(ids,values){
 ids.forEach((id,i)=>{
  let marked=false;
  for(const key of KEYS){
   const el=form.elements[id+key];
   // checkValidity 失敗（required/min/max/step，如 tissue 模式 quantity=0.5）
   // 或 unitPrice 模型條件失敗（price<0、packs 非整數、quantity<=0 等）任一成立即標記。
   const bad=!el.validity.valid||fieldBad(key,el.valueAsNumber);
   if(bad){el.setAttribute('aria-invalid','true');marked=true;}
   else el.removeAttribute('aria-invalid');
  }
  // 防禦性 fallback：unitPrice 回 null 但逐欄位都找不出問題
  // （例如繞過 max 後 total/amount 溢位成非有限值）時，整組標記，
  // 避免輔助科技使用者只聽到結果區錯誤訊息、卻找不到任何 invalid 欄位。
  if(!values[i]&&!marked)for(const key of KEYS)form.elements[id+key].setAttribute('aria-invalid','true');
 });
}
function calc(){
 const [label,unit,scale]=MODES[form.elements.mode.value];
 document.querySelectorAll('[data-unit]').forEach(x=>x.textContent=unit);
 for(const id of ['A','B']){const q=form.elements[id+'quantity'];q.min=scale===1?'1':'0.01';q.step=scale===1?'1':'0.01';}
 const status=document.querySelector('#unit-result');
 const ids=['A','B'];const values=ids.map(id=>unitPrice(...KEYS.map(key=>form.elements[id+key].valueAsNumber),scale));
 // 必須在 min/step 同步之後、失敗 return 之前標記；
 // 成功路徑也會走到這裡，藉此移除先前殘留的 aria-invalid。
 markInvalid(ids,values);
 if(!form.checkValidity()||values.some(x=>!x)){ids.forEach(id=>document.querySelector('#unit-'+id).textContent='');status.textContent='請輸入有效的非負金額及正數數量。';return;}
 values.forEach((v,i)=>document.querySelector('#unit-'+ids[i]).textContent=label+' NT$ '+fmt(v.per));
 const [a,b]=values;
 if(Math.abs(a.per-b.per)<1e-10)status.textContent='兩組單位價格相同。';
 else {const low=a.per<b.per?'A':'B';const saving=(1-Math.min(a.per,b.per)/Math.max(a.per,b.per))*100;status.textContent='商品 '+low+' 的單位成本較低，約省 '+fmt(saving)+'%。';}
}
form.addEventListener('input',calc);form.addEventListener('submit',e=>{e.preventDefault();calc()});calc();
