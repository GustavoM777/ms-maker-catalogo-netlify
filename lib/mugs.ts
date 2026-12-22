export const mugPrices={regular:80,personalized:90};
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
type StoredTeam={crest?:string;slug:string;name:string;models?:Partial<MugModel>[]} & Partial<Omit<MugModel,'id'>>;
export function normalizeTeam(t:StoredTeam):MugTeam{
 const models=modelNumbers.map(id=>{
  const stored=Array.isArray(t.models)?t.models.find(m=>m.id===id):(id===1?t:undefined);
  const fallback=blankModel(id);
  return {...fallback,id,capacityMl:stored?.capacityMl??500,color1:stored?.color1??'',color2:stored?.color2??'',regularVideo:stored?.regularVideo??'',personalizedVideo:stored?.personalizedVideo??'',regularPrice:stored?.regularPrice??fallback.regularPrice,personalizedPrice:stored?.personalizedPrice??fallback.personalizedPrice,active:stored?.active===true};
 });
 return {slug:t.slug,name:t.name,crest:t.crest,models};
}
