import type {Metadata} from 'next';
import MugLanding from '../../components/mug-landing';
import {readPublicMugTeams} from '../../lib/mug-storage';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Canecas de times | MS Maker3D',description:'Escolha seu time e personalize sua caneca com seu nome.'};
export default async function Page({searchParams}:{searchParams:Promise<{leve?:string}>}){const {leve}=await searchParams;const teams=await readPublicMugTeams().catch(()=>null);return <MugLanding initialTeams={teams} light={leve==='1'}/>;}
