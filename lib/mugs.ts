export const mugPrices={regular:100,personalized:110};
export const mugPriceRevision=2;
// Legacy saved prices retain their custom values except for the former defaults.
function currentPrice(value:number|undefined,oldDefault:number,newDefault:number,revision:number|undefined){return value===undefined||(revision!==mugPriceRevision&&value===oldDefault)?newDefault:value;}
export const modelNumbers=[1,2,3] as const;
export type ModelNumber=typeof modelNumbers[number];
export type MugModel={id:ModelNumber;capacityMl?:number;color1:string;color2:string;regularVideo:string;personalizedVideo:string;active:boolean;regularPrice:number;personalizedPrice:number};
export type MugTeam={crest?:string;slug:string;name:string;models:MugModel[]};
export function blankModel(id:ModelNumber):MugModel{return {id,capacityMl:500,color1:'',color2:'',regularVideo:'',personalizedVideo:'',active:false,regularPrice:mugPrices.regular,personalizedPrice:mugPrices.personalized};}
export function blankTeam(name='',slug=''):MugTeam{return {name,slug,models:modelNumbers.map(blankModel)};}
export const initialMugTeams=['Flamengo','Vasco','Botafogo','Fluminense'].map(name=>blankTeam(name,name.toLowerCase()));
export function mugSlug(name:string){return name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');}
export function modelColors(m:MugModel){return [m.color1,m.color2].map(s=>s.trim()).filter(Boolean).join(' com ');}
// The existing media fields also accept GIF URLs, keeping older video records compatible.
export function isMugGif(url:string){return url.startsWith('/api/image/');}
export function isPublished(m:MugModel){return m.active;}
type StoredTeam={priceRevision?:number;crest?:string;slug:string;name:string;models?:Partial<MugModel>[]} & Partial<Omit<MugModel,'id'>>;
export function normalizeTeam(t:StoredTeam):MugTeam{
 const models=modelNumbers.map(id=>{
  const stored=Array.isArray(t.models)?t.models.find(m=>m.id===id):(id===1?t:undefined);
  const fallback=blankModel(id);
  return {...fallback,id,capacityMl:stored?.capacityMl??500,color1:stored?.color1??'',color2:stored?.color2??'',regularVideo:stored?.regularVideo??'',personalizedVideo:stored?.personalizedVideo??'',regularPrice:currentPrice(stored?.regularPrice,80,fallback.regularPrice,t.priceRevision),personalizedPrice:currentPrice(stored?.personalizedPrice,90,fallback.personalizedPrice,t.priceRevision),active:stored?.active===true};
 });
 return {slug:t.slug,name:t.name,crest:t.crest,models};
}
