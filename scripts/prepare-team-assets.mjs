// Decode the generated, optimized photographic backgrounds at build time.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
const files=JSON.parse(readFileSync(new URL('../assets/team-crowds.json',import.meta.url),'utf8'));
const dest='public/team-crowds';
mkdirSync(dest,{recursive:true});
for(const [club,base64] of Object.entries(files)){
 if(!/^[a-z-]+$/.test(club))throw Error('Invalid club asset');
 writeFileSync(dest+'/'+club+'.webp',Buffer.from(base64,'base64'));
}
