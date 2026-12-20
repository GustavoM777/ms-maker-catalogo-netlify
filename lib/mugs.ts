export type MugTeam = {slug:string; name:string; regularVideo:string; personalizedVideo:string; active:boolean};
export const initialMugTeams:MugTeam[]=['Flamengo','Vasco','Botafogo','Fluminense'].map(name=>({slug:name.toLowerCase(),name,regularVideo:'',personalizedVideo:'',active:false}));
export function mugSlug(name:string){return name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');}
export const mugPrices={regular:80,personalized:90};
