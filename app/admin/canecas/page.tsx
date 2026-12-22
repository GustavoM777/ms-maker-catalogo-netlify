'use client';
import {useState} from 'react';
import {optimizeVideo,videoProfiles,type VideoProfile} from '../../../lib/video-optimizer';
import {uploadMedia} from '../../../lib/upload-client';
import {mugSlug,blankTeam,modelColors,isPublished,isMugGif,type MugTeam,type MugModel,type ModelNumber} from '../../../lib/mugs';
const money=(value:number)=>Number.isFinite(value)?value.toLocaleString('pt-BR',{style:'currency',currency:'BRL'}):'—';
function videoType(file:File){const ext=file.name.toLowerCase().split('.').pop();if(ext==='mov'||file.type==='video/quicktime'||file.type==='video/mov')return 'video/quicktime';if(ext==='mp4'||file.type==='video/mp4')return 'video/mp4';if(ext==='webm'||file.type==='video/webm')return 'video/webm';return ''; }
export default function AdminMugs(){
 const [pass,setPass]=useState(''),[logged,setLogged]=useState(false),[teams,setTeams]=useState<MugTeam[]>([]),[editing,setEditing]=useState<MugTeam|null>(null),[selected,setSelected]=useState<ModelNumber>(1),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const [profile,setProfile]=useState<VideoProfile>('balanced'),[start,setStart]=useState('0'),[end,setEnd]=useState(''),[optimize,setOptimize]=useState(true);
 const [converted,setConverted]=useState<Record<string,{original:number;result:number}>>({});
 const headers={authorization:'Bearer '+pass};
 const model=editing?.models.find(m=>m.id===selected);
 function updateModel(id:ModelNumber,patch:Partial<MugModel>){setEditing(t=>t?{...t,models:t.models.map(m=>m.id===id?{...m,...patch}:m)}:t);}
 function open(t:MugTeam){setEditing(t);setSelected(1);setMessage('');setConverted({});setStart('0');setEnd('');}
 async function read(){const r=await fetch('/api/mugs?admin=1',{headers,cache:'no-store'});const d=await r.json() as {teams:MugTeam[];error?:string};if(!r.ok)throw Error(d.error||'Não foi possível carregar');setTeams(d.teams);}
 async function login(){setBusy(true);setMessage('');try{await read();setLogged(true);}catch(e){setMessage((e as Error).message);}finally{setBusy(false);}}
 async function upload(file:File,id:ModelNumber,field:'regularVideo'|'personalizedVideo'){
  const type=videoType(file);if(!type||file.size>50*1024*1024||file.size<1){setMessage('Escolha um vídeo MP4, MOV ou WebM de até 50 MB. Prefira MP4 otimizado de até 1 MB.');return;}
  setBusy(true);setMessage('Preparando vídeo do Modelo '+id+'…');
  try{
   const result=optimize?await optimizeVideo(file,{profile,start:Number(start),end:end===''?undefined:Number(end)},setMessage):file.slice(0,file.size,type);
   if(result.size>50*1024*1024)throw Error('O vídeo otimizado ultrapassou 50 MB. Selecione um trecho menor.');
   setMessage('Enviando '+(optimize?'MP4 otimizado':'vídeo')+'…');
   const url=await uploadMedia(result,pass,'video');updateModel(id,{[field]:url});
   setConverted(c=>({...c,[id+field]:{original:file.size,result:result.size}}));setStart('0');setEnd('');
   const mb=(result.size/1000000).toLocaleString('pt-BR',{maximumFractionDigits:2});setMessage('Vídeo enviado ('+mb+' MB). Confira a prévia e salve as alterações para publicar.');
  }catch(e){setMessage((e as Error).message+' O vídeo anterior foi preservado.');}finally{setBusy(false);}
 }
 async function uploadCrest(file:File){
  if(!['image/png','image/webp','image/jpeg'].includes(file.type)||file.size>5*1024*1024){setMessage('Use PNG, JPG ou WebP de até 5 MB.');return;}
  setBusy(true);setMessage('Enviando escudo…');
  try{const crest=await uploadMedia(file,pass,'image');setEditing(t=>t?{...t,crest}:t);setMessage('Escudo enviado. Salve as alterações do time.');}
  catch(e){setMessage((e as Error).message);}finally{setBusy(false);}
 }
 async function save(){
  if(!editing)return;setBusy(true);setMessage('');
  try{const t={...editing,slug:editing.slug||mugSlug(editing.name)};if(!t.slug)throw Error('Informe o time.');if(!editing.slug&&teams.some(item=>item.slug===t.slug))throw Error('Este time já existe. Edite o cadastro existente.');
   const invalid=t.models.find(m=>[m.regularPrice,m.personalizedPrice].some(p=>!Number.isFinite(p)||p<0.01||p>999999.99));if(invalid){setSelected(invalid.id);throw Error('Confira os preços do Modelo '+invalid.id+'.');}
   const r=await fetch('/api/mugs',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(t)});const d=await r.json();if(!r.ok)throw Error(d.error||'Não foi possível salvar');await read();setEditing(null);setMessage('Alterações salvas.');
  }catch(e){setMessage((e as Error).message);}finally{setBusy(false);}
 }
 return <main className="admin wrap"><a className="text-link" href="/admin">← Gerenciar produtos</a><div className="section-heading"><div><div className="eyebrow">MS MAKER3D</div><h1>Landing pages de canecas</h1></div><a className="secondary" href="/canecas" target="_blank" rel="noopener noreferrer">Ver página pública ↗</a></div>
 {!logged?<form className="login-panel" onSubmit={e=>{e.preventDefault();login();}}><h2>Gerenciar modelos de canecas</h2><p>Use a mesma senha do painel de produtos.</p><label>Senha<input type="password" required autoComplete="current-password" value={pass} onChange={e=>setPass(e.target.value)}/></label><button className="button navy" disabled={busy}>{busy?'Entrando…':'Entrar'}</button></form>:<>
 <div className="admin-toolbar"><p>Três modelos, com cores, preços e vídeos por time.</p><button className="secondary" disabled={busy} onClick={()=>{setLogged(false);setPass('');setEditing(null);setTeams([]);setMessage('');}}>Sair</button><button className="button navy" disabled={busy||!!editing} onClick={()=>open(blankTeam())}>+ Adicionar time</button></div>
 {editing&&model?<form className="edit-fields" style={{maxWidth:850,margin:'auto'}} onSubmit={e=>{e.preventDefault();save();}}>
 <label>Nome do time<input required maxLength={60} value={editing.name} disabled={busy} onChange={e=>setEditing(t=>t?{...t,name:e.target.value}:t)}/></label><p>Endereço: /canecas/{editing.slug||mugSlug(editing.name)}</p>
 <label>Escudo do time (PNG, JPG ou WebP até 5 MB)<input type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)void uploadCrest(file);}}/></label>
 {editing.crest&&<div><img src={editing.crest} alt="Escudo cadastrado" width="76" height="76" style={{objectFit:'contain'}}/><button type="button" className="secondary" disabled={busy} onClick={()=>setEditing(t=>t?{...t,crest:''}:t)}>Remover escudo enviado</button></div>}
 <div role="group" aria-label="Modelos do time" style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:8,marginTop:12}}>
 {editing.models.map(m=><button type="button" key={m.id} aria-pressed={selected===m.id} disabled={busy} onClick={()=>setSelected(m.id)} className={selected===m.id?'button navy':'secondary'} style={{display:'grid',gap:5,textAlign:'left',minWidth:0,padding:'12px 10px',overflowWrap:'anywhere'}}><b>Modelo {m.id}</b><small>{modelColors(m)||'Definir cores'}</small><small>{isPublished(m)?'Publicado':'Rascunho'}</small></button>)}
 </div>
 <section key={model.id} style={{padding:'20px 0 0'}}>
 <h2 style={{fontSize:23,fontWeight:700,marginBottom:14}}>Modelo {model.id}</h2><div className="two-fields"><label>Cor 1<input type="text" maxLength={60} placeholder="Ex.: Preto" value={model.color1} disabled={busy} onChange={e=>updateModel(model.id,{color1:e.target.value})}/></label><label>Cor 2<input type="text" maxLength={60} placeholder="Ex.: Dourado" value={model.color2} disabled={busy} onChange={e=>updateModel(model.id,{color2:e.target.value})}/></label></div>
 <fieldset style={{border:'1px solid #c4d0df',borderRadius:12,padding:16,margin:'16px 0',background:'#f2f6fa'}}><legend style={{fontWeight:700}}>Otimização automática do próximo vídeo</legend><label className="checkbox"><input type="checkbox" checked={optimize} disabled={busy} onChange={e=>setOptimize(e.target.checked)}/> Converter automaticamente para MP4 H.264</label>{optimize&&<><label>Qualidade<select value={profile} disabled={busy} onChange={e=>setProfile(e.target.value as VideoProfile)}>{Object.entries(videoProfiles).map(([key,p])=><option key={key} value={key}>{p.label}</option>)}</select></label><div className="two-fields"><label>Início (segundos)<input type="number" value={start} min="0" step="0.1" disabled={busy} onChange={e=>setStart(e.target.value)}/></label><label>Fim (opcional, segundos)<input type="number" value={end} min="0" step="0.1" placeholder="Até o final" disabled={busy} onChange={e=>setEnd(e.target.value)}/></label></div><small>O vídeo será convertido no seu navegador, sem áudio, a 24 FPS e com Fast Start. O tamanho é estimado. O primeiro uso carrega o conversor; prefira o computador.</small></>}</fieldset>
 {busy&&message&&<p className="notice" role="status">{message}</p>}
 <label>Capacidade (mL)<input type="number" inputMode="numeric" min={1} max={9999} step={1} required disabled={busy} value={Number.isNaN(model.capacityMl)?'':(model.capacityMl??500)} onChange={e=>updateModel(model.id,{capacityMl:e.target.valueAsNumber})}/></label>
 {(['regularVideo','personalizedVideo'] as const).map((field,i)=>{const priceField=i===0?'regularPrice':'personalizedPrice';return <section key={field} className="admin-video" style={{padding:20,background:'#fff',border:'1px solid #ddd',borderRadius:12}}><h3>{i===0?'Caneca tradicional':'Com nome personalizado'}</h3><label>Preço (R$)<input type="number" inputMode="decimal" min="0.01" max="999999.99" step="0.01" required disabled={busy} value={Number.isFinite(model[priceField])?model[priceField]:''} onChange={e=>updateModel(model.id,{[priceField]:e.target.valueAsNumber})}/></label>{model[field]&&(isMugGif(model[field])?<img key={model[field]} src={model[field]} alt="GIF animado da caneca" style={{maxHeight:320,maxWidth:'100%',objectFit:'contain'}}/>:<video key={model[field]} src={model[field]} controls playsInline preload="metadata" style={{maxHeight:320,maxWidth:'100%'}}/>)}<label className="secondary upload">{model[field]?'Substituir vídeo':'Selecionar vídeo'}<input type="file" accept="video/*,.mov,.mp4,.webm" disabled={busy} onChange={e=>{const file=e.target.files?.[0];if(file)upload(file,model.id,field);e.target.value='';}}/></label><small>MOV, MP4 ou WebM até 50 MB. {optimize?'Conversão automática antes do envio.':'Envio direto, sem conversão.'}</small>{converted[model.id+field]&&<small style={{display:'block',fontWeight:700,color:'#00734d'}}>{(converted[model.id+field].original/1000000).toFixed(2)} MB → {(converted[model.id+field].result/1000000).toFixed(2)} MB · {Math.round(100*(1-converted[model.id+field].result/converted[model.id+field].original))}% de redução</small>}{model[field]&&<button type="button" className="remove-video" disabled={busy} onClick={()=>updateModel(model.id,{[field]:''})}>Remover mídia</button>}</section>;})}
 <label className="checkbox"><input type="checkbox" checked={model.active} disabled={busy} onChange={e=>updateModel(model.id,{active:e.target.checked})}/> Publicar Modelo {model.id} na landing page</label><p>Você pode publicar sem vídeos. Cada mídia que faltar exibirá o escudo do time e a mensagem “Vídeo disponível em breve”. Modelos não publicados ficam como rascunho.</p>
 </section>
 <div className="edit-actions"><button className="button navy" disabled={busy}>{busy?'Aguarde…':'Salvar alterações do time'}</button><button className="secondary" type="button" disabled={busy} onClick={()=>{setEditing(null);setMessage('');}}>Cancelar</button></div></form>:<div className="admin-list">{teams.map(t=><div className="admin-row" key={t.slug} style={{display:'flex',flexWrap:'wrap',alignItems:'center'}}><div style={{flex:1}}><b>{t.name}</b><p>{t.models.filter(isPublished).length}/3 modelos publicados</p>{t.models.map(m=><p key={m.id}>Modelo {m.id}{modelColors(m)?' · '+modelColors(m):''} · {money(m.regularPrice)} / {money(m.personalizedPrice)}</p>)}</div><button className="secondary" disabled={busy} onClick={()=>open(t)}>Editar modelos</button>{t.models.some(isPublished)&&<a className="secondary" href={'/canecas/'+t.slug}>Abrir</a>}</div>)}</div>}</>}
 {message&&<p role="status" className="notice">{message}</p>}</main>;
}
