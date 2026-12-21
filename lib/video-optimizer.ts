'use client';
import type {FFmpeg} from '@ffmpeg/ffmpeg';

export const videoProfiles={
 light:{label:'Superleve · até 500 KB',short:360,long:640,target:500000,ceiling:450},
 balanced:{label:'Equilibrada · até 1 MB',short:480,long:854,target:1000000,ceiling:850},
 quality:{label:'Alta qualidade · até 2 MB',short:720,long:1280,target:2000000,ceiling:1800},
} as const;
export type VideoProfile=keyof typeof videoProfiles;
type Options={profile:VideoProfile;start:number;end?:number};
type EngineWindow=Window & {FFmpegWASM?:{FFmpeg:new()=>FFmpeg}};
const base='/video-engine/v012';
let loading:Promise<void>|undefined;
function loadScript(){
 const w=window as EngineWindow;
 if(w.FFmpegWASM)return Promise.resolve();
 if(!loading)loading=new Promise<void>((resolve,reject)=>{
  const script=document.createElement('script');
  script.src=base+'/ffmpeg.js';
  const timer=window.setTimeout(()=>{script.remove();reject(Error('O conversor demorou para carregar. Tente novamente.'));},120000);
  script.onload=()=>{clearTimeout(timer);w.FFmpegWASM?resolve():reject(Error('Conversor indisponível.'));};
  script.onerror=()=>{clearTimeout(timer);script.remove();reject(Error('Não foi possível carregar o conversor.'));};
  document.head.appendChild(script);
 }).catch(err=>{loading=undefined;throw err;});
 return loading;
}
export async function optimizeVideo(file:File,options:Options,onStatus:(text:string)=>void):Promise<Blob>{
 const {profile,start,end}=options;
 if(!Number.isFinite(start)||start<0||(end!==undefined&&(!Number.isFinite(end)||end<=start)))throw Error('Confira os tempos de início e fim.');
 onStatus('Preparando conversor (primeiro uso pode demorar)…');
 await loadScript();
 const Engine=(window as EngineWindow).FFmpegWASM?.FFmpeg;
 if(!Engine)throw Error('Conversor indisponível neste navegador.');
 const engine=new Engine();
 const ext=file.name.toLowerCase().match(/\.(mov|mp4|webm)$/)?.[1]||'mp4';
 const input='original.'+ext,output='otimizado.mp4';
 let timer:ReturnType<typeof setTimeout>|undefined;
 try{
  await Promise.race([engine.load({coreURL:location.origin+base+'/ffmpeg-core.js',wasmURL:location.origin+base+'/ffmpeg-core.wasm'}),new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(Error('O motor de vídeo demorou para iniciar. Tente novamente.')),120000);})]);
  clearTimeout(timer);
  await engine.writeFile(input,new Uint8Array(await file.arrayBuffer()));
  let duration=0;
  try{
   const status=await engine.ffprobe(['-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1','-o','duration.txt',input],30000);
   if(status===0){const d=await engine.readFile('duration.txt','utf8');duration=Number(d);}
  }catch{/* A duração pode ser desconhecida para alguns contêineres. */}
  if(Number.isFinite(duration)&&duration>0&&(start>=duration||(end!==undefined&&end>duration+.1)))throw Error('O trecho selecionado excede a duração do vídeo.');
  const seconds=end!==undefined?end-start:duration>start?duration-start:0;
  const p=videoProfiles[profile];
  const bitrate=Math.max(90,Math.min(p.ceiling,seconds>0?Math.floor(p.target*7.5/seconds/1000):p.ceiling));
  const scale="scale=w='if(gte(iw,ih),min(iw,"+p.long+"),min(iw,"+p.short+"))':h='if(gte(iw,ih),min(ih,"+p.short+"),min(ih,"+p.long+"))':force_original_aspect_ratio=decrease:force_divisible_by=2,setsar=1,fps=24";
  onStatus('Convertendo vídeo para MP4 otimizado…');
  engine.on('progress',({progress})=>{if(Number.isFinite(progress)&&progress>=0)onStatus('Convertendo vídeo… '+Math.min(99,Math.round(progress*100))+'%');});
  const args=[...(start>0?['-ss',String(start)]:[]),'-i',input,...(end!==undefined?['-t',String(end-start)]:[]),'-map','0:v:0','-an','-sn','-dn','-map_metadata','-1','-vf',scale,'-c:v','libx264','-preset','veryfast','-b:v',bitrate+'k','-maxrate',bitrate+'k','-bufsize',bitrate*2+'k','-pix_fmt','yuv420p','-threads','1','-movflags','+faststart',output];
  const status=await engine.exec(args,240000);
  if(status!==0)throw Error('Não foi possível converter este vídeo. Use um trecho menor ou tente no computador.');
  const data=await engine.readFile(output);
  if(typeof data==='string'||!data.byteLength)throw Error('O conversor não gerou um vídeo válido.');
  return new Blob([new Uint8Array(data)],{type:'video/mp4'});
 }finally{
  clearTimeout(timer);
  engine.terminate();
 }
}
