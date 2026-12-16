// Downloads the CC0 (public domain) Poly Haven assets used by the renders. https://polyhaven.com/license
import fs from "node:fs"; import path from "node:path";
const UA={headers:{"User-Agent":"asset-fetch/1.0"}}, root="assets";
const get=async(u,f)=>{ if(fs.existsSync(f))return; fs.mkdirSync(path.dirname(f),{recursive:true}); const r=await fetch(u,UA); if(!r.ok)throw Error(u+" "+r.status); fs.writeFileSync(f,Buffer.from(await r.arrayBuffer())); console.log(f,(fs.statSync(f).size/1e6).toFixed(1)+"MB"); };
const files=async a=>(await fetch("https://api.polyhaven.com/files/"+a,UA)).json();
const models={pachira_aquatica_01:"2k",modern_arm_chair_01:"2k",coffee_table_round_01:"1k",searsia_lucida:"1k"};
const tex=["terrazzo_tiles","marble_01","grey_cartago_01","oak_veneer_01","natural_walnut_veneer","brushed_concrete","granite_tile_03","poly_wool_herringbone","large_grey_tiles","concrete_wall_007"];
const hdris=["canary_wharf","modern_evening_street","studio_small_08"];
for(const [m,res] of Object.entries(models)){const g=(await files(m)).gltf[res].gltf; await get(g.url,`${root}/models/${m}/${m}.gltf`); for(const [k,v] of Object.entries(g.include)) await get(v.url,`${root}/models/${m}/${k.replace(/\.bin$/,".geo")}`); /* .geo: local download managers hijack .bin requests */ const gf=`${root}/models/${m}/${m}.gltf`; fs.writeFileSync(gf,fs.readFileSync(gf,"utf8").replace(/\.bin"/g,`.geo"`));}
for(const t of tex){const d=await files(t); if(!d.Diffuse){console.log("no",t);continue} for(const [k,n] of [["Diffuse","diff"],["nor_gl","nor"],["Rough","rough"]]) if(d[k]) await get(d[k]["2k"].jpg.url,`${root}/tex/${t}_${n}.jpg`);}
for(const h of hdris) await get((await files(h)).hdri["4k"].hdr.url,`${root}/hdri/${h}.hdr`);
