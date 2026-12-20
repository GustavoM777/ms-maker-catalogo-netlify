'use client';
import {useEffect,useRef,useState} from 'react';
import {modelColors,type MugTeam,type ModelNumber} from '../lib/mugs';
import styles from './mug-landing.module.css';
const money=(n:number)=>n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
function ProductVideo({src,label}:{src:string;label:string}){
 const ref=useRef<HTMLVideoElement>(null);const [failed,setFailed]=useState(false);
 const auto=typeof window==='undefined'||!window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 useEffect(()=>{
  const video=ref.current;if(!video||!auto)return;
  video.muted=true;video.defaultMuted=true;video.playsInline=true;
  let visible=false;
  const start=()=>{if(visible&&document.visibilityState==='visible'&&video.paused){video.muted=true;void video.play().catch(()=>{});}};
  const update=(inView:boolean)=>{visible=inView;if(visible)start();else video.pause();};
  const initial=video.getBoundingClientRect();update(initial.bottom>0&&initial.top<window.innerHeight);
  const observer=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(([entry])=>update(entry.isIntersecting&&entry.intersectionRatio>0),{threshold:[0,.1]});
  observer?.observe(video);
  video.addEventListener('loadeddata',start);
  const visibility=()=>{if(document.visibilityState==='visible')start();else video.pause();};
  document.addEventListener('visibilitychange',visibility);
  return()=>{observer?.disconnect();video.removeEventListener('loadeddata',start);document.removeEventListener('visibilitychange',visibility);};
 },[src,auto]);
 return <div><video key={src} ref={ref} className={styles.video} src={src+'#t=0.001'} autoPlay={auto} muted loop controls playsInline preload="auto" aria-label={label} onError={()=>setFailed(true)}/>{failed&&<p className={styles.note} style={{padding:'12px'}}>Não foi possível reproduzir o vídeo neste navegador. <a href={src} target="_blank" rel="noopener noreferrer" style={{textDecoration:'underline'}}>Abrir vídeo</a></p>}</div>;
}
export default function MugLanding({initialSlug}:{initialSlug?:string}){
 const [teams,setTeams]=useState<MugTeam[]|null>(null),[error,setError]=useState(false),[name,setName]=useState(''),[selected,setSelected]=useState<ModelNumber|null>(null);
 useEffect(()=>{let active=true;fetch('/api/mugs',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json() as Promise<{teams:MugTeam[]}>;}).then(d=>{if(active)setTeams(d.teams);}).catch(()=>{if(active)setError(true);});return()=>{active=false;};},[]);
 const current=teams?.find(t=>t.slug===initialSlug)??(!initialSlug?teams?.[0]:undefined);
 const model=current?.models.find(m=>m.id===selected)??current?.models[0];
 const colors=model?modelColors(model):'';
 const whatsapp=(personalized:boolean)=>'https://wa.me/5527999087085?text='+encodeURIComponent('Olá! Vim pela página de canecas da MS Maker3D. Quero a caneca do '+current?.name+' — Modelo '+model?.id+(colors?' ('+colors+')':'')+' '+(personalized?'com nome personalizado: '+name.trim():'sem nome personalizado')+' por '+money(personalized?(model?.personalizedPrice??90):(model?.regularPrice??80))+'. Podemos combinar o pedido?');
 return <main className={styles.page}><header className={styles.header}><a className={styles.brand} href="/">MS MAKER<span>3D</span></a><a href="/">Ver catálogo ↗</a></header>
 <div className={styles.container}><section className={styles.intro}><p className={styles.kicker}>Coleção de canecas de times</p><h1>Seu time.<br/>Sua paixão.</h1><p>Escolha uma caneca com os detalhes do seu time e, se quiser, personalize com seu nome na borda superior.</p></section>
 {teams&&teams.length>0&&<nav aria-label="Escolha seu time" className={styles.teams}>{teams.map(t=><a key={t.slug} href={'/canecas/'+t.slug} aria-current={t.slug===current?.slug?'page':undefined}>{t.name}</a>)}</nav>}
 {error?<p role="alert" className={styles.status}>Não foi possível carregar as canecas. Tente novamente mais tarde.</p>:!teams?<p className={styles.status} role="status">Carregando coleção…</p>:!current||!model?<p className={styles.status}>{initialSlug?'Este time ainda não está disponível.':'Em breve, novas canecas da MS Maker3D.'} {initialSlug&&<a href="/canecas">Ver todos os times</a>}</p>:<section className={styles.productSection}><h2>Canecas do {current.name}</h2><div aria-label="Escolha o modelo" className={styles.models}>{current.models.map(m=><button type="button" key={m.id} aria-pressed={m.id===model.id} onClick={()=>{setSelected(m.id);setName('');}}><b>Modelo {m.id}</b>{modelColors(m)&&<span>{modelColors(m)}</span>}</button>)}</div><h3 className={styles.modelHeading}>Modelo {model.id}{colors?' — '+colors:''}</h3>
 <article className={styles.product}><ProductVideo key={model.regularVideo} src={model.regularVideo} label={'Caneca tradicional do '+current.name}/><div className={styles.copy}><h3>Caneca tradicional</h3><p>O design do seu time, sem nome personalizado.</p><strong>{money(model.regularPrice)}</strong><a className={styles.buy} href={whatsapp(false)} target="_blank" rel="noopener noreferrer">Quero minha caneca</a></div></article>
 <article className={styles.product}><ProductVideo key={model.personalizedVideo} src={model.personalizedVideo} label={'Caneca personalizada do '+current.name}/><div className={styles.copy}><h3>Com seu nome</h3><p>Personalize a borda superior da sua caneca com um nome.</p><strong>{money(model.personalizedPrice)}</strong><form onSubmit={e=>{e.preventDefault();if(name.trim())window.open(whatsapp(true),'_blank','noopener,noreferrer');}}><label htmlFor="mug-name">Qual nome você deseja?</label><input id="mug-name" required maxLength={30} placeholder="Ex.: Gabriel" value={name} onChange={e=>setName(e.target.value)}/><button disabled={!name.trim()} className={styles.buy} type="submit">Personalizar e pedir</button></form></div></article>
 <p className={styles.note}>Disponibilidade, pagamento e entrega combinados pelo WhatsApp.</p></section>}
 <section className={styles.about}><h2>MS Maker3D</h2><p>Criamos presentes e peças personalizadas para transformar paixões e momentos especiais em lembranças únicas.</p></section>
 </div><footer className={styles.footer}><a href="/">MS Maker3D</a><a href="/admin/canecas">Gerenciar canecas</a></footer></main>;
}
