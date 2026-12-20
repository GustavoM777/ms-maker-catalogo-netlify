import type {Metadata} from 'next';
import MugLanding from '../../../components/mug-landing';
import {readPublicMugTeams} from '../../../lib/mug-storage';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Canecas de times | MS Maker3D',description:'Conheça as canecas de times da MS Maker3D com e sem nome personalizado.'};
export default async function Page({params,searchParams}:{params:Promise<{time:string}>;searchParams:Promise<{leve?:string}>}){const {time}=await params;const {leve}=await searchParams;const teams=await readPublicMugTeams().catch(()=>null);return <MugLanding initialSlug={time} initialTeams={teams} light={leve==='1'}/>;}
