import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {dehumidifier,airConditioner,climateResult} from '../src/climate-tools.mjs';
import {render} from '../src/render.mjs';
const d={area:10,west:0,top:0,damp:0,hours:8,watts:250,rate:3.5};
const a={area:6,high:0,west:0,top:0,people:2,heat:0,hours:8,watts:800,rate:3.5};
const close=(a,b)=>assert(Math.abs(a-b)<1e-8);
close(dehumidifier(d).target,7.92);assert.equal(dehumidifier(d).size,8);assert.equal(dehumidifier(d).cost,210);
assert.equal(dehumidifier({...d,area:50,damp:1}).size,null);
assert.equal(dehumidifier({...d,area:.5,hours:0}).cost,0);
assert(dehumidifier({...d,west:1,top:1,damp:1}).target>dehumidifier(d).target);
close(airConditioner(a).kw,2700/860);assert.equal(airConditioner(a).cost,672);
close(airConditioner({...a,west:1}).kcal,3000);close(airConditioner({...a,top:1}).kcal,3000);
assert(airConditioner({...a,high:1,west:1,top:1,people:4,heat:1}).kw>airConditioner(a).kw);
assert.equal(airConditioner({...a,area:.5,hours:0}).cost,0);
assert(airConditioner({...a,area:50,people:30,heat:1}).kw>10);
for(const [fn,v] of [[dehumidifier,d],[airConditioner,a]])for(const invalid of [{area:0},{area:51},{hours:25},{rate:-1},{watts:Infinity},{west:2},{area:NaN}])assert.equal(fn({...v,...invalid}),null);
assert.equal(airConditioner({...a,people:1.5}),null);
const guides=JSON.parse(await readFile('data/guides.json','utf8')),products=JSON.parse(await readFile('data/products.json','utf8'));
const files=render(guides,products,'https://hicrewapps.com');
for(const [kind,values] of [['dehumidifier',d],['air-conditioner',a]]){
 const path='tools/'+kind+'/index.html',html=files[path];
 assert(files['tools/index.html'].includes(kind+'/index.html'));assert(html.includes('data-shopping-tool="'+kind+'"'));assert(html.includes('常見問題'));assert(html.includes('name="description"'));assert(html.includes('content="index,follow"'));assert(files['sitemap.xml'].includes('https://hicrewapps.com/tools/'+kind+'/'));
 const output={textContent:''},form={dataset:{shoppingTool:kind},querySelector:()=>output,querySelectorAll:()=>Object.entries(values).map(([name,value])=>({name,value:String(value)})),checkValidity:()=>true,addEventListener(){}};
 new Function('document',files['assets/shopping-tools.js'])({querySelectorAll:()=>[form]});
 assert.equal(output.textContent,climateResult(kind,values));assert(html.includes('<output>'+output.textContent+'</output>'));
}
assert(files['tools/dehumidifier/index.html'].includes('guides/moisture-absorber/index.html'));
console.log('Climate tool formulas, boundaries, rendering and client tests passed');
