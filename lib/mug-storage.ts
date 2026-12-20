import {store} from './storage';
import {initialMugTeams,normalizeTeam,isPublished} from './mugs';
export async function readMugTeams(){
 const db=store('mug-landings');
 const {blobs}=await db.list();
 const teams=new Map(initialMugTeams.map(t=>[t.slug,t]));
 for(const blob of blobs){const t=await db.get(blob.key,{type:'json'}) as Parameters<typeof normalizeTeam>[0]|null;if(t)teams.set(t.slug,normalizeTeam(t));}
 return [...teams.values()];
}
export async function readPublicMugTeams(){return (await readMugTeams()).map(t=>({...t,models:t.models.filter(isPublished)})).filter(t=>t.models.length).map(t=>({...t,...t.models[0]}));}
