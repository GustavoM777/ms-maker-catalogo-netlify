import {store,validId} from '../../../lib/storage';
import {isAdmin} from '../../../lib/admin';
import {initialMugTeams,mugSlug,mugPrices,type MugTeam} from '../../../lib/mugs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const response=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
async function readTeams(){
 const db=store('mug-landings');
 const {blobs}=await db.list();
 const teams=new Map(initialMugTeams.map(t=>[t.slug,t]));
 for(const blob of blobs){const t=await db.get(blob.key,{type:'json'}) as MugTeam|null;if(t)teams.set(t.slug,{...t,regularPrice:t.regularPrice??mugPrices.regular,personalizedPrice:t.personalizedPrice??mugPrices.personalized});}
 return [...teams.values()];
}
export async function GET(request:Request){
 const admin=new URL(request.url).searchParams.get('admin')==='1';
 if(admin&&!isAdmin(request))return response({error:'Senha incorreta.'},401);
 try {const teams=await readTeams();return response({teams:admin?teams:teams.filter(t=>t.active&&t.regularVideo&&t.personalizedVideo)});}
 catch{return response({error:'Não foi possível carregar as canecas.'},503);}
}
export async function POST(request:Request){
 if(!isAdmin(request))return response({error:'Senha incorreta.'},401);
 try{
 const t=await request.json() as MugTeam;
 if(typeof t.name!=='string'||!t.name.trim()||t.name.length>60||typeof t.slug!=='string'||t.slug.length>80||!t.slug||mugSlug(t.slug)!==t.slug||typeof t.active!=='boolean')return response({error:'Informe um nome e identificador válidos.'},400);
 if([t.regularPrice,t.personalizedPrice].some(price=>typeof price!=='number'||!Number.isFinite(price)||price<0.01||price>999999.99))return response({error:'Informe preços válidos, maiores que zero.'},400);
 for(const url of [t.regularVideo,t.personalizedVideo]){
  if(typeof url!=='string')return response({error:'Vídeo inválido.'},400);
  if(url==='')continue;
  if(!url.startsWith('/api/video/')||!validId(url.slice(11)))return response({error:'Envie os vídeos pelo painel.'},400);
  const manifest=await store('media').get('files/'+url.slice(11),{type:'json'}) as {type?:string}|null;
  if(!manifest?.type?.startsWith('video/'))return response({error:'Vídeo não encontrado. Envie novamente.'},400);
 }
 if(t.active&&(!t.regularVideo||!t.personalizedVideo))return response({error:'Envie os dois vídeos antes de publicar.'},400);
 await store('mug-landings').setJSON(t.slug,{slug:t.slug,name:t.name.trim(),regularVideo:t.regularVideo,personalizedVideo:t.personalizedVideo,active:t.active,regularPrice:Math.round(t.regularPrice*100)/100,personalizedPrice:Math.round(t.personalizedPrice*100)/100});
 return response({ok:true});
 }catch{return response({error:'Não foi possível salvar. Tente novamente.'},500);}
}
