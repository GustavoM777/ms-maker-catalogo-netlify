'use client';
import {useEffect,useRef,useState} from 'react';
import {modelColors,type MugTeam,type ModelNumber} from '../lib/mugs';
import styles from './mug-landing.module.css';
const money=(n:number)=>n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
function ProductVideo({src,label,light=false}:{src:string;label:string;light?:boolean}){
 const ref=useRef<HTMLVideoElement>(null),frame=useRef<HTMLDivElement>(null);
 const [loaded,setLoaded]=useState(false),[failed,setFailed]=useState(false),[auto,setAuto]=useState(false);
 useEffect(()=>{
  if(light)return;
  const reduce=typeof window.matchMedia==='function'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  setAuto(!reduce);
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
  let started=false, suspended=false, active=true;
  const visible=()=>{
   const r=v.getBoundingClientRect();
   return !document.hidden && r.bottom>0 && r.top<window.innerHeight;
  };
  const playing=()=>{started=true;suspended=false;};
  const sync=()=>{
   if(!visible()){
    if(!v.paused){suspended=true;v.pause();}
    return;
   }
   if(!auto||!v.paused||(started&&!suspended))return;
   void Promise.resolve(v.play()).catch((err)=>{
    if(active && err?.name==='NotAllowedError')v.controls=true;
   });
  };
  const gesture=(event:Event)=>{if(event.target!==v&&!started)sync();};
  v.addEventListener('playing',playing);
  v.addEventListener('loadeddata',sync);
  v.addEventListener('canplay',sync);
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pageshow',sync);
  document.addEventListener('touchend',gesture,{passive:true});
  document.addEventListener('click',gesture);
  const observer=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(sync,{threshold:[0,0.1,0.5]});
  observer?.observe(v);
  if(!observer)window.addEventListener('scroll',sync,{passive:true});
  v.src=src.split('#')[0]+'#t=0.1';
  v.load();
  sync();
  return ()=>{
   active=false;
   observer?.disconnect();
   window.removeEventListener('scroll',sync);
   v.removeEventListener('playing',playing);
   v.removeEventListener('loadeddata',sync);
   v.removeEventListener('canplay',sync);
   document.removeEventListener('visibilitychange',sync);
   window.removeEventListener('pageshow',sync);
   document.removeEventListener('touchend',gesture);
   document.removeEventListener('click',gesture);
  };
 },[loaded,auto,light,src]);
 return <div ref={frame}>{loaded?<video ref={ref} className={styles.video} autoPlay={auto} muted loop controls playsInline preload={auto?"auto":"metadata"} aria-label={label} onError={()=>setFailed(true)}/>:<button type="button" className={styles.videoPlaceholder} onClick={()=>{setAuto(true);setLoaded(true);}}>▶ Ver vídeo</button>}{failed&&<p className={styles.note} style={{padding:'12px'}}>Não foi possível reproduzir o vídeo neste navegador. <a href={src} target="_blank" rel="noopener noreferrer" style={{textDecoration:'underline'}}>Abrir vídeo</a></p>}</div>;
}
export default function MugLanding({initialSlug,initialTeams=null,light=false}:{initialSlug?:string;initialTeams?:MugTeam[]|null;light?:boolean}){
 const [teams,setTeams]=useState<MugTeam[]|null>(initialTeams),[error,setError]=useState(false),[name,setName]=useState(''),[selected,setSelected]=useState<ModelNumber|null>(null);
 useEffect(()=>{if(initialTeams!==null)return;let active=true;fetch('/api/mugs',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json() as Promise<{teams:MugTeam[]}>;}).then(d=>{if(active){if(!Array.isArray(d.teams))throw Error();setTeams(d.teams.filter(t=>Array.isArray(t.models)));}}).catch(()=>{if(active)setError(true);});return()=>{active=false;};},[initialTeams]);
 const current=teams?.find(t=>t.slug===initialSlug)??(!initialSlug?teams?.[0]:undefined);
 const model=current?.models?.find(m=>m.id===selected)??current?.models?.[0];
 const colors=model?modelColors(model):'';
 const whatsapp=(personalized:boolean)=>'https://wa.me/5527999087085?text='+encodeURIComponent('Olá! Vim pela página de canecas da MS Maker3D. Quero a caneca do '+current?.name+' — Modelo '+model?.id+(colors?' ('+colors+')':'')+' '+(personalized?'com nome personalizado: '+name.trim():'sem nome personalizado')+' por '+money(personalized?(model?.personalizedPrice??90):(model?.regularPrice??80))+'. Podemos combinar o pedido?');
 return <main className={styles.page}><header className={styles.header}><a className={styles.brand} href="/">MS MAKER<span>3D</span></a><a href="/">Ver catálogo ↗</a></header>
 <div className={styles.container}><section className={styles.intro}><p className={styles.kicker}>Coleção de canecas de times</p><h1>Seu time.<br/>Sua paixão.</h1><p>Escolha uma caneca com os detalhes do seu time e, se quiser, personalize com seu nome na borda superior.</p></section>
 {teams&&teams.length>0&&<nav aria-label="Escolha seu time" className={styles.teams}>{teams.map(t=><a key={t.slug} href={'/canecas/'+t.slug+(light?'?leve=1':'')} aria-current={t.slug===current?.slug?'page':undefined}>{t.name}</a>)}</nav>}
 {error?<p role="alert" className={styles.status}>Não foi possível carregar as canecas. Tente novamente mais tarde.</p>:!teams?<p className={styles.status} role="status">Carregando coleção…</p>:!current||!model?<p className={styles.status}>{initialSlug?'Este time ainda não está disponível.':'Em breve, novas canecas da MS Maker3D.'} {initialSlug&&<a href="/canecas">Ver todos os times</a>}</p>:<section className={styles.productSection}><h2>Canecas do {current.name}</h2><div aria-label="Escolha o modelo" className={styles.models}>{current.models.map(m=><button type="button" key={m.id} aria-pressed={m.id===model.id} onClick={()=>{setSelected(m.id);setName('');}}><b>Modelo {m.id}</b>{modelColors(m)&&<span>{modelColors(m)}</span>}</button>)}</div><h3 className={styles.modelHeading}>Modelo {model.id}{colors?' — '+colors:''}</h3>
 <article className={styles.product}><ProductVideo key={model.regularVideo} src={model.regularVideo} light={light} label={'Caneca tradicional do '+current.name}/><div className={styles.copy}><h3>Caneca tradicional</h3><p>O design do seu time, sem nome personalizado.</p><strong>{money(model.regularPrice)}</strong><a className={styles.buy} href={whatsapp(false)} target="_blank" rel="noopener noreferrer">Quero minha caneca</a></div></article>
 <article className={styles.product}><ProductVideo key={model.personalizedVideo} src={model.personalizedVideo} light={light} label={'Caneca personalizada do '+current.name}/><div className={styles.copy}><h3>Com seu nome</h3><p>Personalize a borda superior da sua caneca com um nome.</p><strong>{money(model.personalizedPrice)}</strong><form onSubmit={e=>{e.preventDefault();if(name.trim())window.open(whatsapp(true),'_blank','noopener,noreferrer');}}><label htmlFor="mug-name">Qual nome você deseja?</label><input id="mug-name" required maxLength={30} placeholder="Ex.: Gabriel" value={name} onChange={e=>setName(e.target.value)}/><button disabled={!name.trim()} className={styles.buy} type="submit">Personalizar e pedir</button></form></div></article>
 <p className={styles.note}>Disponibilidade, pagamento e entrega combinados pelo WhatsApp.</p></section>}
 <section className={styles.about}><h2>MS Maker3D</h2><p>Criamos presentes e peças personalizadas para transformar paixões e momentos especiais em lembranças únicas.</p></section>
 </div><footer className={styles.footer}><a href="/">MS Maker3D</a><a href="/admin/canecas">Gerenciar canecas</a></footer></main>;
}
