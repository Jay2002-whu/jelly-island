// Publish only replay data and public usernames. Issue content is never executed.
import {runInNewContext} from 'node:vm';
import { readFile, writeFile } from 'node:fs/promises';
// Load only the checked-in game, with UI initialization disabled. Issue data stays JSON.
const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
const source=html.split('<script>')[1].split('</script>')[0];
const element=()=>({appendChild:element});
const verify=runInNewContext(source+'\nverify',{document:{getElementById:element,createElement:element}});
const day = new Date().toISOString().slice(0,10);
const records=[];
for(let page=1;page<=5;page++){
  const url = new URL('https://api.github.com/repos/'+process.env.GITHUB_REPOSITORY+'/issues');
  url.search=new URLSearchParams({state:'all',sort:'created',direction:'desc',since:day+'T00:00:00Z',per_page:100,page});
  const res=await fetch(url,{headers:{Authorization:'Bearer '+process.env.GH_TOKEN},signal:AbortSignal.timeout(20000)});
  if(!res.ok)throw Error('Issue list HTTP '+res.status);
  const items=await res.json();
  for(const i of items){
    if(!i.user?.login||i.pull_request||i.title!=='Jelly Daily v2 '+day||!i.created_at.startsWith(day)||!i.body||i.body.length>180)continue;
    let actions;
    try{actions=JSON.parse(i.body)}catch{continue}
    if(!Array.isArray(actions)||actions.length<20||actions.length>27||!actions.every(n=>Number.isInteger(n)&&n>=0&&n<196))continue;
    if(verify(day,actions)<=0)continue;
    records.push({user:{login:i.user.login},body:JSON.stringify(actions),created_at:i.created_at,title:i.title});
  }
  if(items.length<100)break;
}
await writeFile('_site/scores.json',JSON.stringify({day,records}));
