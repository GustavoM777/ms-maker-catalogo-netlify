import {store,validId} from '../../../lib/storage';
import {isAdmin} from '../../../lib/admin';
import {initialMugTeams,mugSlug,modelNumbers,normalizeTeam,isPublished,type MugTeam,type MugModel} from '../../../lib/mugs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const response=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
async function readTeams(){
 const db=store('mug-landings');
 const {blobs}=await db.list();
 const teams=new Map(initialMugTeams.map(t=>[t.slug,t]));
 for(const blob of blobs){const t=await db.get(blob.key,{type:'json'}) as Parameters<typeof normalizeTeam>[0]|null;if(t)teams.set(t.slug,normalizeTeam(t));}
 return [...teams.values()];
}
export async function GET(request:Request){
 const admin=new URL(request.url).searchParams.get('admin')==='1';
 if(admin&&!isAdmin(request))return response({error:'Senha incorreta.'},401);
 try {const teams=await readTeams();
 if(admin)return response({teams});
 const publicTeams=teams.map(t=>({...t,models:t.models.filter(isPublished)})).filter(t=>t.models.length).map(t=>({...t,...t.models[0]}));
 return response({teams:publicTeams});
 }catch{return response({error:'Não foi possível carregar as canecas.'},503);}
}
export async function POST(request:Request){
 if(!isAdmin(request))return response({error:'Senha incorreta.'},401);
 try{
 const t=await request.json() as MugTeam;
 if(typeof t.name!=='string'||!t.name.trim()||t.name.length>60||typeof t.slug!=='string'||t.slug.length>80||!t.slug||mugSlug(t.slug)!==t.slug)return response({error:'Informe um nome e identificador válidos.'},400);
 if(!Array.isArray(t.models)||t.models.length!==3||modelNumbers.some(id=>t.models.filter(m=>m?.id===id).length!==1))return response({error:'Atualize a página e confira os três modelos.'},400);
 const models:MugModel[]=[];
 for(const id of modelNumbers){
  const m=t.models.find(m=>m.id===id)!;
  const fail=(msg:string)=>response({error:'Modelo '+id+': '+msg},400);
  if(typeof m.color1!=='string'||typeof m.color2!=='string'||m.color1.length>60||m.color2.length>60||typeof m.active!=='boolean')return fail('Informe cores válidas.');
  if([m.regularPrice,m.personalizedPrice].some(price=>typeof price!=='number'||!Number.isFinite(price)||price<0.01||price>999999.99))return fail('Informe preços maiores que zero.');
  for(const url of [m.regularVideo,m.personalizedVideo]){
   if(typeof url!=='string')return fail('Vídeo inválido.');
   if(!url)continue;
   if(!url.startsWith('/api/video/')||!validId(url.slice(11)))return fail('Envie os vídeos pelo painel.');
   const manifest=await store('media').get('files/'+url.slice(11),{type:'json'}) as {type?:string}|null;
   if(!manifest?.type?.startsWith('video/'))return fail('Vídeo não encontrado. Envie novamente.');
  }
  if(m.active&&(!m.regularVideo||!m.personalizedVideo))return fail('Envie os dois vídeos antes de publicar.');
  models.push({id,color1:m.color1.trim(),color2:m.color2.trim(),regularVideo:m.regularVideo,personalizedVideo:m.personalizedVideo,active:m.active,regularPrice:Math.round(m.regularPrice*100)/100,personalizedPrice:Math.round(m.personalizedPrice*100)/100});
 }
 await store('mug-landings').setJSON(t.slug,{slug:t.slug,name:t.name.trim(),models});
 return response({ok:true});
 }catch{return response({error:'Não foi possível salvar. Tente novamente.'},500);}
}
