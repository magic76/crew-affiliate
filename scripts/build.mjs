import {readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {render} from '../src/render.mjs';
import {staticBuildOptions,staticRoutes,clientModules,staticHeaders} from '../src/static-build.mjs';
const guides=JSON.parse(await readFile('data/guides.json','utf8')),products=JSON.parse(await readFile('data/products.json','utf8'));
const snapshot=process.env.CATALOG_PREVIEW_FILE?JSON.parse(await readFile(process.env.CATALOG_PREVIEW_FILE,'utf8')):null;
const {base,options}=staticBuildOptions();
const files=render(guides,products,base,snapshot,new URLSearchParams(),options);
for(const [path,source] of [['site.css','site.css'],['metrics.js','metrics-client.js'],['unit-price.js','unit-price-client.js'],['unit-price-model.js','unit-price.mjs']])files['assets/'+path]=await readFile('src/'+source,'utf8');
for(const module of clientModules)files['assets/'+module]=await readFile('src/'+module,'utf8');
files['_routes.json']=JSON.stringify(staticRoutes);
files['_headers']=staticHeaders;
files['404.html']='<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>找不到頁面</title></head><body><h1>找不到頁面</h1><a href="/">返回首頁</a></body></html>';
await rm('public',{recursive:true,force:true});
for(const [path,body] of Object.entries(files)){const target=join('public',path);await mkdir(dirname(target),{recursive:true});await writeFile(target,body);}
console.log('Generated',Object.keys(files).length,'files');
