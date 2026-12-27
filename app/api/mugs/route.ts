import {store,validId} from '../../../lib/storage';
import {isAdmin} from '../../../lib/admin';
import {mugSlug,modelNumbers,isMugGif,mugPriceRevision,type MugTeam,type MugModel} from '../../../lib/mugs';
import {readMugTeams,readPublicMugTeams} from '../../../lib/mug-storage';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const response=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
export async function GET(request:Request){
 const admin=new URL(request.url).searchParams.get('admin')==='1';
 if(admin&&!isAdmin(request))return response({error:'Senha incorreta.'},401);
 try {return response({teams:admin?await readMugTeams():await readPublicMugTeams()});
 }catch{return response({error:'Não foi possível carregar as canecas.'},503);}
}
export async function POST(request:Request){
 if(!isAdmin(request))return response({error:'Senha incorreta.'},401);
 try{
 const t=await request.json() as MugTeam;
 if(typeof t.name!=='string'||!t.name.trim()||t.name.length>60||typeof t.slug!=='string'||t.slug.length>80||!t.slug||mugSlug(t.slug)!==t.slug)return response({error:'Informe um nome e identificador válidos.'},400);
 if(!Array.isArray(t.models)||t.models.length!==3||modelNumbers.some(id=>t.models.filter(m=>m?.id===id).length!==1))return response({error:'Atualize a página e confira os três modelos.'},400);
 if(t.crest!==undefined && typeof t.crest!=='string')return response({error:'Escudo inválido.'},400);
 if(t.crest){
  const id=t.crest.slice(11);
  if(!t.crest.startsWith('/api/image/')||!validId(id))return response({error:'Envie o escudo pelo painel.'},400);
  const file=await store('media').get('files/'+id,{type:'json'}) as {type?:string}|null;
  if(!file?.type?.startsWith('image/'))return response({error:'Escudo não encontrado.'},400);
 }
 const models:MugModel[]=[];
 for(const id of modelNumbers){
  const m=t.models.find(m=>m.id===id)!;
  const fail=(msg:string)=>response({error:'Modelo '+id+': '+msg},400);
  if(typeof m.color1!=='string'||typeof m.color2!=='string'||m.color1.length>60||m.color2.length>60||typeof m.active!=='boolean')return fail('Informe cores válidas.');
  if([m.regularPrice,m.personalizedPrice].some(price=>typeof price!=='number'||!Number.isFinite(price)||price<0.01||price>999999.99))return fail('Informe preços maiores que zero.');
  for(const url of [m.regularVideo,m.personalizedVideo]){
   if(typeof url!=='string')return fail('Mídia inválida.');
   if(!url)continue;
   const gif=isMugGif(url);
   if((!gif&&!url.startsWith('/api/video/'))||!validId(url.slice(11)))return fail('Envie o vídeo ou GIF pelo painel.');
   const manifest=await store('media').get('files/'+url.slice(11),{type:'json'}) as {type?:string}|null;
   if(gif?manifest?.type!=='image/gif':!manifest?.type?.startsWith('video/'))return fail('Vídeo ou GIF não encontrado. Envie novamente.');
  }
  const capacityMl=m.capacityMl===undefined?500:m.capacityMl;
  if(!Number.isInteger(capacityMl)||capacityMl<1||capacityMl>9999)return fail('Informe uma capacidade inteira entre 1 e 9999 mL.');
  models.push({id,capacityMl,color1:m.color1.trim(),color2:m.color2.trim(),regularVideo:m.regularVideo,personalizedVideo:m.personalizedVideo,active:m.active,regularPrice:Math.round(m.regularPrice*100)/100,personalizedPrice:Math.round(m.personalizedPrice*100)/100});
 }
 await store('mug-landings').setJSON(t.slug,{slug:t.slug,name:t.name.trim(),crest:t.crest||"",models,priceRevision:mugPriceRevision});
 return response({ok:true});
 }catch{return response({error:'Não foi possível salvar. Tente novamente.'},500);}
}
