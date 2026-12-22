'use client';
import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {modelColors,mugSlug,isMugGif,type MugTeam,type MugModel,type ModelNumber} from '../lib/mugs';
import styles from './mug-landing.module.css';
const money=(n:number)=>n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
function Icon({name}:{name:'cup'|'pen'|'arrow'|'chat'}){
 const paths={cup:'M3 5h13v10a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5Z M16 7h2a4 4 0 0 1 0 8h-2',pen:'M4 16 16 4a2.83 2.83 0 0 1 4 4L8 20l-5 1Z M14 6l4 4',arrow:'M5 19 19 5M6 5h13v13',chat:'M21 11.5a9 9 0 0 1-9 9 10 10 0 0 1-4-.9L3 21l1.4-5a9 9 0 1 1 16.6-4.5Z M8 12h.2m3.7 0h.2m3.7 0h.2'};
 return <svg aria-hidden="true" className={styles.icon} viewBox="0 0 24 24"><path d={paths[name]}/></svg>;
}
function ProductMedia({src,label,light=false}:{src:string;label:string;light?:boolean}){
 const [loaded,setLoaded]=useState(!light),[failed,setFailed]=useState(false);
 if(!isMugGif(src))return <ProductVideo src={src} label={label} light={light}/>;
 return <div>{loaded?<><img className={styles.video} src={src} alt={label} loading="lazy" decoding="async" onError={()=>setFailed(true)} style={failed?{display:'none'}:undefined}/>{failed&&<p className={styles.note}>Não foi possível carregar o GIF. <a href={src}>Abrir GIF</a></p>}</>:<button type="button" className={styles.videoPlaceholder} onClick={()=>setLoaded(true)}>▶ Ver GIF</button>}</div>;
}
function ProductVideo({src,label,light=false}:{src:string;label:string;light?:boolean}){
 const ref=useRef<HTMLVideoElement>(null),frame=useRef<HTMLDivElement>(null);
 const pausedByUser=useRef(false);
 const [playing,setPlaying]=useState(false);
 const toggle=()=>{
  const video=ref.current;
  if(!video)return;
  pausedByUser.current=!video.paused;
  if(pausedByUser.current)video.pause();
  else {video.muted=true;void video.play().catch(()=>setPlaying(false));}
 };
 const [loaded,setLoaded]=useState(false),[failed,setFailed]=useState(false),[auto,setAuto]=useState(false);
 useEffect(()=>{
  if(light)return;
  setAuto(true);
  const el=frame.current;if(!el)return;
  const check=()=>{const r=el.getBoundingClientRect();if(r.bottom>0&&r.top<window.innerHeight+320)setLoaded(true);};
  check();
  if(typeof IntersectionObserver==='undefined'){window.addEventListener('scroll',check,{passive:true});return()=>window.removeEventListener('scroll',check);}
  const observer=new IntersectionObserver(([entry])=>{if(entry.isIntersecting){setLoaded(true);observer.disconnect();}},{rootMargin:'320px 0px',threshold:0});
  observer.observe(el);return()=>observer.disconnect();
 },[light]);
 useEffect(()=>{
  const v=ref.current;
  if(!v||!loaded)return;
  v.defaultMuted=true;
  v.muted=true;
  v.playsInline=true;
  v.setAttribute('muted','');
  v.setAttribute('webkit-playsinline','');
  v.autoplay=auto;
  v.loop=true;
  let active=true, pending=false, timer=0;
  const visible=()=>{
   const r=v.getBoundingClientRect();
   return !document.hidden && r.bottom>0 && r.top<window.innerHeight;
  };
  const sync=()=>{
   if(!active)return;
   if(!visible()||pausedByUser.current){if(!v.paused)v.pause();return;}
   if(!auto||pending||v.error)return;
   if(v.ended || (v.paused && v.duration>0 && v.currentTime>=v.duration-0.04))v.currentTime=0;
   if(!v.paused)return;
   pending=true;
   v.muted=true;
   void Promise.resolve(v.play()).catch(()=>{if(active)setPlaying(false);}).finally(()=>{pending=false;});
  };
  const resume=()=>{
   window.clearTimeout(timer);
   if(!pausedByUser.current && visible())timer=window.setTimeout(sync,100);
  };
  const gesture=(event:Event)=>{if(!frame.current?.contains(event.target as Node))sync();};
  v.addEventListener('ended',resume);
  v.addEventListener('pause',resume);
  v.addEventListener('loadeddata',sync);
  v.addEventListener('canplay',sync);
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pageshow',sync);
  document.addEventListener('touchend',gesture,{passive:true});
  document.addEventListener('click',gesture);
  const observer=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(sync,{threshold:[0,0.1,0.5]});
  observer?.observe(v);
  if(!observer)window.addEventListener('scroll',sync,{passive:true});
  v.src=src;
  v.load();
  sync();
  return ()=>{
   active=false;
   observer?.disconnect();
   window.removeEventListener('scroll',sync);
   window.clearTimeout(timer);
   v.removeEventListener('ended',resume);
   v.removeEventListener('pause',resume);
   v.removeEventListener('loadeddata',sync);
   v.removeEventListener('canplay',sync);
   document.removeEventListener('visibilitychange',sync);
   window.removeEventListener('pageshow',sync);
   document.removeEventListener('touchend',gesture);
   document.removeEventListener('click',gesture);
  };
 },[loaded,auto,light,src]);
 return <div ref={frame} style={{position:"relative"}}>{loaded?<><video ref={ref} className={styles.video} autoPlay={auto} muted loop playsInline onPlaying={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={()=>setPlaying(false)} onClick={toggle} preload={auto?"auto":"metadata"} aria-label={label} onError={()=>setFailed(true)}/><button type="button" onClick={toggle} aria-label={(playing?'Pausar ':'Reproduzir ')+label} style={{position:'absolute',right:12,bottom:12,border:0,borderRadius:24,background:'rgba(0,0,0,.7)',color:'white',minWidth:44,height:44,padding:'0 14px',cursor:'pointer'}}>{playing?'Ⅱ':'▶ Reproduzir'}</button></>:<button type="button" className={styles.videoPlaceholder} onClick={()=>{setAuto(true);setLoaded(true);}}>▶ Ver vídeo</button>}{failed&&<p className={styles.note} style={{padding:'12px'}}>Não foi possível reproduzir o vídeo neste navegador. <a href={src} target="_blank" rel="noopener noreferrer" style={{textDecoration:'underline'}}>Abrir vídeo</a></p>}</div>;
}
const badgeIds:Record<string,number>={flamengo:819,vasco:3454,'vasco-da-gama':3454,botafogo:6086,fluminense:3445};
function teamName(team:MugTeam){return mugSlug(team.name)==='corintians'?'Corinthians':team.name;}
function TeamBadge({team}:{team:MugTeam}){
 const [failed,setFailed]=useState(false);
 const theme=getTeamTheme(team.slug,team.name);
 const id=badgeIds[team.slug]??badgeIds[theme??''];
 const local=theme&&['atletico-mineiro','corinthians','cruzeiro','palmeiras'].includes(theme)?'/team-badges/'+theme+'.webp':'';
 const url=team.crest||local||(typeof id==='number'?'https://a.espncdn.com/i/teamlogos/soccer/500/'+id+'.png':'');
 return url&&!failed?<img src={url} alt="" width={88} height={88} referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>:<span aria-hidden="true" className={styles.monogram}>{team.name.slice(0,2).toUpperCase()}</span>;
}
function PendingVideo({team}:{team:MugTeam}){
 return <div className={styles.pendingVideo}><div aria-hidden="true" className={styles.watermark}><TeamBadge key={team.slug+team.crest} team={team}/></div><p>Vídeo disponível em breve</p></div>;
}
function TeamChooser({teams,light,footer=false,currentSlug}:{teams:MugTeam[];light:boolean;footer?:boolean;currentSlug?:string}){
 const promptRef=useRef<HTMLHeadingElement>(null);
 const [visible,setVisible]=useState(false);
 useEffect(()=>{
  const target=promptRef.current;
  if(!target||typeof IntersectionObserver==='undefined')return;
  const observer=new IntersectionObserver(([entry])=>{
   if(entry.isIntersecting){setVisible(true);observer.disconnect();}
  },{threshold:0.35});
  observer.observe(target);
  return ()=>observer.disconnect();
 },[]);
 const Prompt=footer?'h3':'h2';
 const step=Math.min(0.42,3.3/Math.max(1,teams.length-1));
 return <section id={footer?'escolher-time':undefined} className={footer?styles.footerChooser:styles.chooser} data-animate={visible?'true':undefined}>
 {footer&&<h2 className={styles.footerTitle}>Seu time.<br/><span>Sua paixão.</span></h2>}
 <Prompt ref={promptRef} className={footer?styles.footerPrompt+' '+styles.tapPrompt:styles.tapPrompt}>
  <svg className={styles.tapIcon} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
   <path d="M9 11V5a1.6 1.6 0 0 1 3.2 0v6l1.7-.7a1.6 1.6 0 0 1 2.2 1.5 1.6 1.6 0 0 1 2.8 1.1 1.6 1.6 0 0 1 2.1 1.5v2.1c0 3.4-2 5.5-5.5 5.5h-1.2c-2.2 0-3.8-1-5-2.7l-3.1-4.5a1.6 1.6 0 0 1 2.5-2l1.3 1.5"/>
   <path d="M5 4 3 2M5 8H2m15-4 2-2"/>
  </svg>
  <span><span className={styles.tapVerb}>Toque</span><span className={styles.clickVerb}>Clique</span> no escudo do seu time para ver as canecas.</span>
 </Prompt>
 <nav aria-label="Times disponíveis" className={styles.badges}>{teams.map((t,index)=><a key={t.slug} aria-label={teamName(t)} aria-current={t.slug===currentSlug?'page':undefined} href={'/canecas/'+t.slug+(light?'?leve=1':'')} style={{'--tap-delay':(index*step).toFixed(2)+'s'} as CSSProperties}><TeamBadge team={t}/></a>)}</nav>
 </section>;
}
function getTeamTheme(slug?:string,name?:string){
 if(!slug)return undefined;
 const keys=[slug,name?mugSlug(name):''];
 for(const key of keys){
  if(['atletico-mineiro','atletico-mg','clube-atletico-mineiro'].includes(key))return 'atletico-mineiro';
  if(['corintians','corinthians','sc-corinthians-paulista'].includes(key))return 'corinthians';
  if(['cruzeiro','cruzeiro-ec','cruzeiro-esporte-clube'].includes(key))return 'cruzeiro';
  if(['palmeiras','se-palmeiras','sociedade-esportiva-palmeiras'].includes(key))return 'palmeiras';
  if(['flamengo','cr-flamengo','clube-de-regatas-do-flamengo'].includes(key))return 'flamengo';
  if(['vasco','vasco-da-gama','cr-vasco-da-gama','club-de-regatas-vasco-da-gama'].includes(key))return 'vasco';
  if(['botafogo','botafogo-fr','botafogo-de-futebol-e-regatas'].includes(key))return 'botafogo';
  if(['fluminense','fluminense-fc','fluminense-football-club'].includes(key))return 'fluminense';
 }
 return 'neutral';
}
function ModelSection({model,team:current,light}:{model:MugModel;team:MugTeam;light:boolean}){
 const [name,setName]=useState('');
 const colors=modelColors(model);
 const nameId='mug-name-'+model.id;
 const whatsapp=(personalized:boolean)=>'https://wa.me/5527988643733?text='+encodeURIComponent('Olá! Vim pela página de canecas da MS Maker3D. Quero a caneca do '+teamName(current)+' — Modelo '+model.id+(colors?' ('+colors+')':'')+' '+(personalized?'com nome personalizado: '+name.trim():'sem nome personalizado')+' por '+money(personalized?model.personalizedPrice:model.regularPrice)+'. Podemos combinar o pedido?');
 return <section id={'modelo-'+model.id} aria-labelledby={'titulo-modelo-'+model.id} style={{scrollMarginTop:20,marginBottom:36}}>
 <h3 id={'titulo-modelo-'+model.id} tabIndex={-1} className={styles.modelHeading}>Modelo {model.id}{colors?' — '+colors:''}</h3>
 <article className={[styles.product,styles.traditional].join(' ')}><header className={styles.offer}><h3><Icon name="cup"/>Sem o seu nome</h3></header><div className={styles.mediaFrame}>{model.regularVideo?<ProductMedia key={model.regularVideo} src={model.regularVideo} light={light} label={'Caneca sem nome do '+teamName(current)+' — Modelo '+model.id}/>:<PendingVideo team={current}/>}<span className={styles.capacityBadge}><Icon name="cup"/>{model.capacityMl??500} mL</span></div><div className={styles.copy}><strong>{money(model.regularPrice)}</strong><a className={styles.buy} href={whatsapp(false)} target="_blank" rel="noopener noreferrer"><Icon name="chat"/>Quero minha caneca</a></div></article>
 <article className={styles.product}><header className={styles.offer}><h3><Icon name="pen"/>Com o seu nome</h3></header><div className={styles.mediaFrame}>{model.personalizedVideo?<ProductMedia key={model.personalizedVideo} src={model.personalizedVideo} light={light} label={'Caneca com nome do '+teamName(current)+' — Modelo '+model.id}/>:<PendingVideo team={current}/>}<span className={styles.capacityBadge}><Icon name="cup"/>{model.capacityMl??500} mL</span></div><div className={styles.copy}><strong>{money(model.personalizedPrice)}</strong><form onSubmit={e=>{e.preventDefault();if(name.trim())window.open(whatsapp(true),'_blank','noopener,noreferrer');}}><label htmlFor={nameId}>Qual nome você deseja?</label><input id={nameId} required maxLength={30} placeholder="Ex.: Gabriel" value={name} onChange={e=>setName(e.target.value)}/><button disabled={!name.trim()} className={styles.buy} type="submit"><Icon name="chat"/>Personalizar e pedir</button></form></div></article>
 </section>;
}
export default function MugLanding({initialSlug,initialTeams=null,light=false}:{initialSlug?:string;initialTeams?:MugTeam[]|null;light?:boolean}){
 const [teams,setTeams]=useState<MugTeam[]|null>(initialTeams),[error,setError]=useState(false),[selected,setSelected]=useState<ModelNumber|null>(null);
 useEffect(()=>{if(initialTeams!==null)return;let active=true;fetch('/api/mugs',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json() as Promise<{teams:MugTeam[]}>;}).then(d=>{if(active){if(!Array.isArray(d.teams))throw Error();setTeams(d.teams.filter(t=>Array.isArray(t.models)));}}).catch(()=>{if(active)setError(true);});return()=>{active=false;};},[initialTeams]);
 const current=teams?.find(t=>t.slug===initialSlug);
 const teamTheme=getTeamTheme(initialSlug,current?.name);
 const themeStyle=teamTheme&&teamTheme!=='neutral'?{'--team-image':`url("/team-crowds/${teamTheme}.webp")`} as CSSProperties:undefined;
 const models=current?.models;
 useEffect(()=>{
  if(!models?.length)return;
  const sync=()=>{
   let active=models[0].id;
   const threshold=Math.max(24,window.innerHeight*.25);
   for(const m of models){
    const el=document.getElementById('modelo-'+m.id);
    if(el&&el.getBoundingClientRect().top<=threshold)active=m.id;
   }
   setSelected(active);
  };
  sync();
  window.addEventListener('scroll',sync,{passive:true});
  window.addEventListener('resize',sync);
  return()=>{window.removeEventListener('scroll',sync);window.removeEventListener('resize',sync);};
 },[models]);
 const goToModel=(id:ModelNumber)=>{
  const heading=document.getElementById('titulo-modelo-'+id);
  const section=document.getElementById('modelo-'+id);
  if(!section)return;
  setSelected(id);
  heading?.focus({preventScroll:true});
  section.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
 };
 return <main className={styles.page} data-team={teamTheme} style={themeStyle}><header className={styles.header}><a className={styles.brand} href="/">MS MAKER<span>3D</span></a><a href="/">Ver catálogo <Icon name="arrow"/></a></header>
 <div className={styles.container}>{initialSlug?<a className={styles.backTeams} href={light?'/canecas?leve=1':'/canecas'}>← Escolher outro time</a>:<section className={styles.intro}><h1>Seu time.<br/><span>Sua paixão.</span></h1><img className={styles.introMugs} src="/canecas-times.webp" width={720} height={453} fetchPriority="high" alt="Canecas do Flamengo, Vasco e Botafogo"/></section>}
 {error?<p role="alert" className={styles.status}>Não foi possível carregar as canecas. Tente novamente mais tarde.</p>:!teams?<p className={styles.status} role="status">Carregando coleção…</p> :!initialSlug&&teams.length>0?<TeamChooser teams={teams} light={light}/>:!current||!models?.length?<p className={styles.status}>{initialSlug?'Este time ainda não está disponível.':'Em breve, novas canecas da MS Maker3D.'} {initialSlug&&<a href="/canecas">Ver todos os times</a>}</p>:<section className={styles.productSection}><h2 className={styles.teamHeading}><span className={styles.headingBadge}><TeamBadge key={current.slug+current.crest} team={current}/></span><span>Canecas do {teamName(current)} <span className={styles.capacityTitle}>• {Array.from(new Set(models.map(m=>m.capacityMl??500))).join(' / ')} mL</span></span></h2><nav aria-label="Escolha o modelo" className={styles.models}>{models.map(m=><button type="button" key={m.id} aria-controls={'modelo-'+m.id} aria-pressed={m.id===(selected??models[0].id)} onClick={()=>goToModel(m.id)}><b>Modelo {m.id}</b>{modelColors(m)&&<span>{modelColors(m)}</span>}</button>)}</nav>
 {models.map(model=><ModelSection key={current.slug+'-'+model.id} model={model} team={current} light={light}/>)}
 <p className={styles.note}>Disponibilidade, pagamento e entrega combinados pelo WhatsApp.</p></section>}
 {initialSlug&&<section className={styles.about}><h2>MS Maker3D</h2><p>Criamos presentes e peças personalizadas para transformar paixões e momentos especiais em lembranças únicas.</p></section>}
 {initialSlug&&!error&&!!teams?.length&&<TeamChooser teams={teams} light={light} footer currentSlug={initialSlug}/>}
 </div><footer className={styles.footer}><a href="/">MS Maker3D</a><a href="/admin/canecas">Gerenciar canecas</a></footer></main>;
}
