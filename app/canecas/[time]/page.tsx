import type {Metadata} from 'next';
import MugLanding from '../../../components/mug-landing';
export const metadata:Metadata={title:'Canecas de times | MS Maker3D',description:'Conheça as canecas de times da MS Maker3D com e sem nome personalizado.'};
export default async function Page({params}:{params:Promise<{time:string}>}){const {time}=await params;return <MugLanding initialSlug={time}/>;}
