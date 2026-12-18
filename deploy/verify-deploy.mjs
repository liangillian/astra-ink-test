// 部署版本驗證：比對本機與 Pages 線上 SHA，未一致 exit 1（不得宣稱上線）
// 用法: node deploy/verify-deploy.mjs [version] [file...]
import {createHash} from 'node:crypto';import {readFileSync} from 'node:fs';
const ver=process.argv[2]||'20261218n';
const files=process.argv.slice(3).length?process.argv.slice(3):['index.html','story-new.html','astra-gap456.js','astra-storynew-flow.js','astra-management.js'];
let bad=0;
for(const f of files){
 const local=createHash('sha256').update(readFileSync(new URL('../'+f,import.meta.url))).digest('hex');
 const url=`https://liangillian.github.io/astra-ink-test/${f}?v=${ver}`;
 const r=await fetch(url,{cache:'no-store'});const buf=Buffer.from(await r.arrayBuffer());
 const online=createHash('sha256').update(buf).digest('hex');
 const ok=r.ok&&local===online;if(!ok)bad++;
 console.log(`${ok?'PASS':'FAIL'} ${f} local=${local.slice(0,12)} online=${online.slice(0,12)} http=${r.status}`);
}
console.log(bad?`部署未生效 ${bad}/${files.length}，等待 Pages 換版後重跑`:'部署一致，線上即本機版');
process.exit(bad?1:0);
