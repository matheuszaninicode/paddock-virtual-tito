import {createClient} from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm';
// Capture invitation fragments before Supabase processes authentication redirects.
const inviteKey='tito-virtual-pending-invite';
const invitePattern=/^[a-f0-9]{48}$/i;
let pendingInvite='';
try{
 const stored=JSON.parse(localStorage.getItem(inviteKey)||'null');
 if(stored&&invitePattern.test(stored.code)&&stored.expires>Date.now())pendingInvite=stored.code;
 else localStorage.removeItem(inviteKey);
}catch{}
const incoming=new URLSearchParams(location.hash.slice(1)).get('invite');
if(incoming&&invitePattern.test(incoming)){
 pendingInvite=incoming.toLowerCase();
 try{localStorage.setItem(inviteKey,JSON.stringify({code:pendingInvite,expires:Date.now()+7*86400000}))}catch{}
 history.replaceState(null,'',location.pathname+location.search);
}
function clearInvite(){pendingInvite='';try{localStorage.removeItem(inviteKey)}catch{}}
const db=createClient('https://iffvgfnrwxapfeoakhes.supabase.co','sb_publishable_I3MPQdjaItIXEFCtfmGCvw_DX6t7oaD',{auth:{storageKey:'tito-virtual-auth'}});
const home='https://matheuszaninicode.github.io/paddock-virtual-tito/';
const app=document.querySelector('#app'), status=document.querySelector('#status');
let member=null,user=null,view='home',urls=[],generation=0;
const $=id=>document.getElementById(id);
function msg(s='',err=false){status.textContent=s;status.classList.toggle('error',err)}
function val(f,n){return f.elements.namedItem(n).value.trim()}
function ok(r){if(r.error)throw r.error;return r.data}
function clean(){generation++;urls.forEach(u=>URL.revokeObjectURL(u));urls=[];app.replaceChildren()}
function el(tag,t='',cls=''){const n=document.createElement(tag);n.textContent=t;if(cls)n.className=cls;return n}
function btn(t,fn,cls='secondary'){const b=el('button',t,cls);b.type='button';b.onclick=()=>run(b,fn);return b}
async function run(b,fn){if(b.disabled)return;b.disabled=true;try{msg();await fn()}catch(e){msg(e.message||'Não foi possível concluir.',true)}finally{b.disabled=false}}
function passwordToggle(form){
 for(const field of form.querySelectorAll('input[type="password"]')){
  const wrap=el('div','','password-field');field.before(wrap);wrap.append(field);
  const toggle=el('button','','password-toggle');toggle.type='button';toggle.setAttribute('aria-label','Mostrar senha');toggle.setAttribute('aria-pressed','false');
  const eye='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
  const hiddenEye='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 3 18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M6.2 6.2C3.5 8.4 2 12 2 12s3.6 7 10 7c1.5 0 2.9-.4 4.1-1M10 5.2c.6-.1 1.3-.2 2-.2 6.4 0 10 7 10 7s-.8 1.6-2.3 3.2"/></svg>';
  toggle.innerHTML=eye;toggle.onclick=()=>{const show=field.type==='password';field.type=show?'text':'password';toggle.setAttribute('aria-label',show?'Ocultar senha':'Mostrar senha');toggle.setAttribute('aria-pressed',String(show));toggle.innerHTML=show?hiddenEye:eye};wrap.append(toggle);
 }
}
function submit(id,fn){const f=$(id);passwordToggle(f);f.onsubmit=e=>{e.preventDefault();run(f.querySelector('button[type=submit]'),()=>fn(f))}}
function section(title){const n=el('section');n.append(el('h2',title));app.append(n);return n}
function date(v){return new Date(v).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'})}
async function check(){const s=ok(await db.auth.getSession());user=s.session?.user||null;member=null;if(user){member=ok(await db.from('members').select('role,active').eq('user_id',user.id).maybeSingle());if(!member?.active)member=null}}
async function activatePending(){
 if(!user||!pendingInvite)return '';
 if(member){clearInvite();return ''}
 const result=await db.rpc('redeem_invite',{code:pendingInvite});
 if(result.error)return 'Não foi possível validar o convite automaticamente. Tente novamente ou use o código abaixo.';
 if(!result.data)return 'O convite não corresponde a esta conta, já foi utilizado ou foi revogado. Confira o e-mail autorizado pela família.';
 clearInvite();await check();
 return member?'Acesso ao Paddock liberado! 🏁💚':'A autorização foi processada. Recarregue a página.';
}
async function refresh(){await check();const notice=await activatePending();if(user&&!member&&user.user_metadata?.credential_name){const existing=ok(await db.from('credential_requests').select('status').eq('user_id',user.id).maybeSingle());if(!existing){const settings=ok(await db.from('credential_settings').select('accepting').single());if(settings.accepting)await db.rpc('request_credential',{full_name:user.user_metadata.credential_name});}}await render();if(notice)msg(notice,!member)}
function showHero(inside){$('entry-hero').hidden=inside;$('inside-hero').hidden=!inside}
function entrance(){clean();showHero(false);const s=section('Sua credencial para o Paddock');s.append(el('p','Escolha como deseja entrar.'));const actions=el('div','','entry-actions');actions.append(btn('Fazer credenciamento',()=>registration(),'primary'),btn('Já tenho login',()=>login()));s.append(actions);if(pendingInvite)s.append(el('p','Você recebeu um convite individual. Entre com o e-mail autorizado para ativá-lo.','subtle'));}
async function registration(){const settings=ok(await db.from('credential_settings').select('accepting').single());if(!settings.accepting&&!pendingInvite)throw Error('Novas solicitações estão temporariamente fechadas.');clean();showHero(false);const s=section('Credenciamento do Paddock 🏁');s.append(el('p','Solicite seu acesso para acompanhar os primeiros momentos do nosso pequeno piloto.'));
s.insertAdjacentHTML('beforeend','<form id="registration"><label>Nome e sobrenome<input name="name" required minlength="3" maxlength="150" autocomplete="name"></label><label>E-mail<input name="email" type="email" required autocomplete="email"></label><label>Senha<input name="password" type="password" required minlength="8" autocomplete="new-password"></label><button type="submit">Solicitar credenciamento</button></form>');
s.append(btn('Voltar',()=>entrance()),btn('Já tenho login',()=>login()));
submit('registration',async f=>{const name=val(f,'name');if(name.length<3)throw Error('Informe seu nome completo.');const r=ok(await db.auth.signUp({email:val(f,'email'),password:f.elements.password.value,options:{emailRedirectTo:home,data:{credential_name:name}}}));if(r.session)await refresh();else{clean();const s=section('Confirme seu e-mail 💚');s.append(el('p','Enviamos um link de confirmação. Depois de confirmar, entre no Paddock para acompanhar seu credenciamento.'),btn('Já confirmei meu e-mail',()=>login()),btn('Voltar',()=>entrance()));}});}
function login(){clean();showHero(false);const s=section('Já tenho login');s.insertAdjacentHTML('beforeend','<form id="auth" class="auth-form"><label>E-mail<input type="email" name="email" autocomplete="email" required></label><label>Senha<input type="password" name="password" minlength="8" required autocomplete="current-password"></label><button type="submit">Entrar</button><button type="button" id="forgot" class="secondary">Esqueci minha senha</button></form>');const actions=el('div','','auth-links');actions.append(btn('Fazer credenciamento',()=>registration(),'text-link'),btn('Voltar',()=>entrance(),'text-link'));s.append(actions);submit('auth',async f=>{ok(await db.auth.signInWithPassword({email:val(f,'email'),password:f.elements.password.value}));await refresh()});$('forgot').onclick=()=>run($('forgot'),async()=>{const e=$('auth').elements.email;if(!e.reportValidity())return;ok(await db.auth.resetPasswordForEmail(e.value.trim(),{redirectTo:home}));msg('Se o e-mail estiver cadastrado, você receberá instruções.')});}
async function render(){clean();showHero(!!member);if(!user){entrance();return}
if(!member){await credentialGate();return}
const nav=el('nav','','internal-nav');nav.setAttribute('aria-label','Navegação do Paddock');if(view!=='home')nav.append(btn('Voltar ao início',()=>go('home')));if(member.role==='parent'&&view!=='admin')nav.append(btn('Painel da família',()=>go('admin')));nav.append(btn('Sair',logout,'text-link'));const navGeneration=generation;const appendNav=()=>{if(navGeneration===generation)app.append(nav)};
if(view==='home'){const choices=el('div','','choices');for(const [v,emoji,title,desc] of [['gallery','🏁','Conheça nosso piloto','Fotos, vídeos e novidades do Tito.'],['messages','💚','Recados da torcida','Deixe uma mensagem para o nosso pequeno piloto.']]){const b=btn('',()=>go(v),'choice');b.append(el('span',emoji),el('strong',title),el('p',desc));choices.append(b)}app.append(choices);const g=generation;const a=ok(await db.from('announcements').select('body,created_at').order('created_at',{ascending:false}).limit(1));if(g===generation&&a.length){const s=section('Novidades do Paddock');s.append(el('p',a[0].body),el('small',date(a[0].created_at)))}appendNav();return}
if(view==='gallery'){await gallery();appendNav();return}if(view==='messages'){await messages();appendNav();return}if(view==='admin'&&member.role==='parent'){await admin();appendNav();return}view='home';await render()}
async function credentialGate(){
 const g=generation;
 const req=ok(await db.from('credential_requests').select('name,status').eq('user_id',user.id).maybeSingle());
 const previous=ok(await db.from('members').select('active').eq('user_id',user.id).maybeSingle());
 const settings=ok(await db.from('credential_settings').select('accepting').single());
 if(g!==generation)return;
 const s=section(req?.status==='pending'?'Estamos preparando sua credencial! 🏁':'Credenciamento do Paddock');
 if(req?.status==='pending'){s.append(el('p','Sua solicitação foi recebida. Assim que a família liberar seu acesso, você poderá entrar no Paddock Virtual do Tito.'),btn('Verificar liberação',()=>refresh()));}
 else if(previous&&!previous.active||['denied','revoked','approved'].includes(req?.status)){s.append(el('p','Seu acesso não está liberado. Caso necessário, entre em contato com a família para receber um novo convite.'));}
 else if(!settings.accepting){s.append(el('p','Novas solicitações estão temporariamente fechadas. Volte em breve.'));}
 else{s.append(el('p','Seu e-mail está cadastrado. Solicite seu credenciamento para que a família possa liberar seu acesso.'));
 s.insertAdjacentHTML('beforeend','<form id="request-credential"><label>Nome e sobrenome<input name="name" required minlength="3" maxlength="150" autocomplete="name"></label><button type="submit">Solicitar credenciamento</button></form>');
 $('request-credential').elements.name.value=user.user_metadata?.credential_name||'';
 submit('request-credential',async f=>{ok(await db.rpc('request_credential',{full_name:val(f,'name')}));await refresh()});}
 const detail=el('details');detail.append(el('summary','Tenho um convite individual'));
 detail.insertAdjacentHTML('beforeend','<form id="redeem"><label>Código de convite<input name="code" required autocomplete="off"></label><button type="submit">Liberar acesso</button></form>');s.append(detail);if(pendingInvite){detail.open=true;$('redeem').elements.code.value=pendingInvite;}
 submit('redeem',async f=>{if(!ok(await db.rpc('redeem_invite',{code:val(f,'code')})))throw Error('Convite inválido, utilizado ou revogado. Confira o e-mail autorizado.');clearInvite();await refresh();msg('Acesso ao Paddock liberado! 🏁💚')});
 app.append(btn('Sair',logout));
}
async function go(v){view=v;await refresh()}
async function logout(){clean();ok(await db.auth.signOut());view='home';await refresh()}
async function gallery(){const g=generation;const s=section('Conheça nosso piloto');const p=ok(await db.from('pilot').select('*').single());if(g!==generation)return;const facts=[p.birth_date&&'Nascimento: '+p.birth_date.split('-').reverse().join('/'),p.birth_time&&'Horário: '+p.birth_time.slice(0,5),p.weight&&'Peso: '+p.weight,p.height&&'Altura: '+p.height].filter(Boolean);if(p.description)s.append(el('p',p.description));if(facts.length)s.append(el('p',facts.join(' · ')));const posts=ok(await db.from('posts').select('*').order('created_at',{ascending:false}));if(g!==generation)return;if(!posts.length)s.append(el('p','Em breve, os primeiros registros do nosso piloto.'));for(const p of posts){const a=el('article');a.append(el('h3',p.title),el('small',date(p.created_at)),el('p',p.caption));s.append(a);if(p.media_path){const load=btn(p.media_type==='video'?'Carregar vídeo':'Ver foto',async()=>{await check();if(!member){await render();return}const blob=ok(await db.storage.from('pilot-media').download(p.media_path));if(g!==generation)return;const u=URL.createObjectURL(blob);urls.push(u);const m=el(p.media_type==='video'?'video':'img','','media');if(p.media_type==='video'){m.controls=true;m.playsInline=true}else m.alt=p.title;m.src=u;load.replaceWith(m)});a.append(load)}}}
async function messages(){const s=section('Recados da torcida');s.insertAdjacentHTML('beforeend','<form id="message"><label>Seu nome<input name="name" required maxlength="100" autocomplete="name"></label><label>Seu recado para o Tito<textarea name="body" required maxlength="2000"></textarea></label><button type="submit">Publicar recado</button></form>');submit('message',async f=>{ok(await db.from('messages').insert({name:val(f,'name'),body:val(f,'body')}));await go('messages');msg('Recado publicado! 💚')});const g=generation;const rows=ok(await db.from('messages').select('id,name,body,created_at').order('created_at',{ascending:false}));if(g!==generation)return;if(!rows.length)s.append(el('p','Seja o primeiro a deixar um recado!'));for(const r of rows){const a=el('article');a.append(el('h3',r.name),el('p',r.body),el('small',date(r.created_at)));if(member.role==='parent')a.append(btn('Excluir recado',async()=>{if(confirm('Excluir este recado?')){ok(await db.from('messages').delete().eq('id',r.id));await go('messages')}},'danger'));s.append(a)}}
async function admin(){const s=section('Painel da família');s.insertAdjacentHTML('beforeend','<h3>Credenciamento da torcida</h3><div id="credentials"></div><h3>Nova publicação</h3><form id="post"><label>Título<input name="title" maxlength="200" required></label><label>Legenda<textarea name="caption" maxlength="5000"></textarea></label><label>Foto ou vídeo (até 50 MB)<input type="file" name="media" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime"></label><button type="submit">Publicar</button></form><h3>Informações do piloto</h3><form id="pilot"><label>Apresentação<textarea name="description"></textarea></label><label>Data de nascimento<input type="date" name="birth_date"></label><label>Horário<input type="time" name="birth_time"></label><label>Peso<input name="weight"></label><label>Altura<input name="height"></label><button type="submit">Salvar informações</button></form><h3>Convites individuais (opcional)</h3><form id="invite"><label>E-mail do convidado<input type="email" name="email" required></label><button type="submit">Gerar convite</button></form><div id="invite-result"></div><div id="invites"></div><h3>Comunicado no Paddock</h3><form id="announcement"><label>Novidade<textarea name="body" required maxlength="2000"></textarea></label><button type="submit">Publicar comunicado</button></form><h3>Publicações existentes</h3><div id="posts"></div><h3>Recordações</h3><div id="export"></div>');
submit('post',async f=>{const file=f.elements.media.files[0];let path=null,type=null;if(file){if(file.size>52428800)throw Error('O arquivo excede 50 MB.');const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','video/mp4':'mp4','video/webm':'webm','video/quicktime':'mov'}[file.type];if(!ext)throw Error('Formato não permitido.');path=crypto.randomUUID()+'.'+ext;type=file.type.startsWith('video/')?'video':'image';ok(await db.storage.from('pilot-media').upload(path,file,{contentType:file.type}))}try{ok(await db.from('posts').insert({title:val(f,'title'),caption:val(f,'caption'),media_path:path,media_type:type}))}catch(e){if(path)await db.storage.from('pilot-media').remove([path]);throw e}await go('admin');msg('Publicação adicionada!')});
submit('pilot',async f=>{const data={};for(const n of ['description','birth_date','birth_time','weight','height'])data[n]=val(f,n)||(n==='description'?'':null);ok(await db.from('pilot').update(data).eq('id',1));msg('Informações salvas!')});
submit('invite',async f=>{const email=val(f,'email').toLowerCase(),code=Array.from(crypto.getRandomValues(new Uint8Array(24)),x=>x.toString(16).padStart(2,'0')).join('');const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(code))),x=>x.toString(16).padStart(2,'0')).join('');ok(await db.from('invites').insert({email,code_hash:hash}));const link=home+'#invite='+code;
const t='O nosso pequeno piloto chegou! 🏁💚\n\nCriamos o Paddock Virtual do Tito para compartilhar seus primeiros momentos com vocês, mesmo à distância.\n\nVenham conhecer nosso menino e deixar um recadinho cheio de carinho!\n\nSeu acesso exclusivo: '+link+'\n\nCom amor,\nMamãe, papai e Tito.';
const box=$('invite-result');box.replaceChildren(el('p','Convite individual gerado para '+email+'!'),el('p',t),btn('Copiar convite',async()=>{await navigator.clipboard.writeText(t);msg('Convite copiado!')}));
box.append(btn('Copiar link',async()=>{await navigator.clipboard.writeText(link);msg('Link copiado!')}));
if(typeof navigator.share==='function')box.append(btn('Compartilhar convite',async()=>{try{await navigator.share({text:t})}catch(e){if(e.name!=='AbortError')throw e}}));
else{const share=el('a','Compartilhar pelo WhatsApp');share.href='https://wa.me/?text='+encodeURIComponent(t);share.target='_blank';share.rel='noopener noreferrer';box.append(share)}
box.append(el('p','O acesso só funciona com o e-mail autorizado. Guarde o convite ou envie-o ao convidado antes de sair desta tela.','subtle'));
f.reset();await invites()});
submit('announcement',async f=>{ok(await db.from('announcements').insert({body:val(f,'body')}));f.reset();msg('Comunicado publicado na página inicial.')});
$('export').append(btn('Exportar recados (.txt)',async()=>{const rows=ok(await db.from('messages').select('name,body,created_at').order('created_at'));const t=rows.map(r=>r.name+' — '+date(r.created_at)+'\n'+r.body).join('\n\n');const u=URL.createObjectURL(new Blob([t],{type:'text/plain;charset=utf-8'}));const a=el('a');a.href=u;a.download='recados-do-tito.txt';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}));
const g=generation;const p=ok(await db.from('pilot').select('*').single());if(g!==generation)return;for(const n of ['description','birth_date','birth_time','weight','height'])$('pilot').elements[n].value=p[n]||'';await credentials();await invites();if(g!==generation)return;const rows=ok(await db.from('posts').select('*').order('created_at',{ascending:false}));if(g!==generation)return;for(const r of rows){
const a=el('article');
const title=el('input');title.value=r.title;title.maxLength=200;
const cap=el('textarea');cap.value=r.caption;cap.maxLength=5000;
const media=el('input');media.type='file';media.accept='image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime';
const mediaLabel=el('label',r.media_path?'Substituir foto ou vídeo (opcional)':'Adicionar foto ou vídeo (opcional)');mediaLabel.append(media);
const hint=el('p',r.media_path?'Mídia atual: '+(r.media_type==='video'?'vídeo':'foto')+'. Se não selecionar um novo arquivo, ela será mantida.':'Esta publicação ainda não possui mídia.','subtle');
const titleLabel=el('label','Título');titleLabel.append(title);
const captionLabel=el('label','Legenda');captionLabel.append(cap);
let busy=false;
const save=btn('Salvar edição',async()=>{
if(busy)return;
if(!title.value.trim())throw Error('Informe um título.');
busy=true;del.disabled=true;
let uploaded=null,committed=false;
try{
const file=media.files[0];
const changes={title:title.value.trim(),caption:cap.value.trim()};
if(file){
if(file.size>52428800)throw Error('O arquivo excede 50 MB.');
const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','video/mp4':'mp4','video/webm':'webm','video/quicktime':'mov'}[file.type];
if(!ext)throw Error('Formato não permitido.');
const path=crypto.randomUUID()+'.'+ext;
msg('Enviando nova mídia...');
ok(await db.storage.from('pilot-media').upload(path,file,{contentType:file.type}));
uploaded=path;
changes.media_path=path;changes.media_type=file.type.startsWith('video/')?'video':'image';
}
let q=db.from('posts').update(changes).eq('id',r.id);
if(uploaded)q=r.media_path?q.eq('media_path',r.media_path):q.is('media_path',null);
const updated=ok(await q.select('id').single());
if(!updated)throw Error('Não foi possível atualizar a publicação.');
committed=true;
let warning=false;
if(uploaded&&r.media_path){const result=await db.storage.from('pilot-media').remove([r.media_path]);warning=!!result.error}
await go('admin');
msg(warning?'Publicação atualizada. Não foi possível remover o arquivo anterior do armazenamento.':'Publicação atualizada!',warning);
}catch(e){
if(uploaded&&!committed){
const state=await db.from('posts').select('media_path').eq('id',r.id).maybeSingle();
if(!state.error&&state.data?.media_path!==uploaded)await db.storage.from('pilot-media').remove([uploaded]);
}
throw e;
}finally{busy=false;del.disabled=false}
});
const del=btn('Excluir publicação',async()=>{if(busy||!confirm('Excluir esta publicação?'))return;busy=true;save.disabled=true;try{const deleted=ok(await db.from('posts').delete().eq('id',r.id).select('media_path').single());if(deleted.media_path)ok(await db.storage.from('pilot-media').remove([deleted.media_path]));await go('admin')}finally{busy=false;save.disabled=false}},'danger');
a.append(el('small',date(r.created_at)),titleLabel,captionLabel,hint,mediaLabel,el('small','Formatos aceitos: JPG, PNG, WEBP, MP4, WEBM e MOV. Até 50 MB.'),el('div'),save,del);
$('posts').append(a)
}}
async function credentials(){
 const g=generation,box=$('credentials');if(!box)return;
 const settings=ok(await db.from('credential_settings').select('accepting').single());
 const requests=ok(await db.from('credential_requests').select('user_id,name,email,status,created_at').order('created_at',{ascending:true}));
 const roster=ok(await db.rpc('guest_roster'));
 if(g!==generation)return;
 box.replaceChildren();
 const text='O nosso pequeno piloto chegou! 🏁💚\n\nCriamos o Paddock Virtual do Tito para compartilhar seus primeiros momentos com vocês, mesmo à distância.\n\nVenham conhecer nosso menino e deixar um recadinho cheio de carinho!\n\nSolicite seu acesso por aqui:\n'+home+'\n\nCom amor,\nMamãe, papai e Tito.';
 box.append(el('p','Compartilhe um único link com todos. Autorize somente as pessoas que vocês reconhecem.'),btn('Copiar convite geral',async()=>{await navigator.clipboard.writeText(text);msg('Convite copiado!')}));
 const share=el('a','Compartilhar pelo WhatsApp');share.href='https://wa.me/?text='+encodeURIComponent(text);share.target='_blank';share.rel='noopener noreferrer';box.append(share);
 box.append(el('p',settings.accepting?'Novas solicitações: abertas':'Novas solicitações: fechadas'),btn(settings.accepting?'Fechar novas solicitações':'Reabrir solicitações',async()=>{ok(await db.from('credential_settings').update({accepting:!settings.accepting}).eq('id',1).select('id').single());await credentials()}));
 const pending=requests.filter(r=>r.status==='pending');
 box.append(el('h3','Solicitações pendentes ('+pending.length+')'));
 if(!pending.length)box.append(el('p','Nenhuma solicitação pendente.'));
 const selected=new Set();
 async function decide(ids,decision){if(!ids.length)return;if(!confirm((decision==='approved'?'Liberar':'Recusar')+' '+ids.length+' solicitação(ões)?'))return;const n=ok(await db.rpc('decide_credentials',{ids,decision}));await credentials();msg(n+' solicitação(ões) processada(s).')}
 for(const r of pending){const a=el('article');const l=el('label');const c=el('input');c.type='checkbox';c.style.width='auto';l.style.display='block';c.onchange=()=>{if(c.checked)selected.add(r.user_id);else selected.delete(r.user_id);batch.disabled=!selected.size};l.append(c,document.createTextNode(' '+r.name));a.append(l,el('p',r.email),el('small','E-mail confirmado · '+date(r.created_at)),el('div'),btn('Liberar',()=>decide([r.user_id],'approved')),btn('Recusar',()=>decide([r.user_id],'denied'),'danger'));box.append(a);}
 const batch=btn('Liberar selecionados',()=>decide([...selected],'approved'));batch.disabled=true;
 if(pending.length){box.append(batch,btn('Liberar todos os pendentes',()=>decide(pending.map(r=>r.user_id),'approved')));}
 box.append(el('h3','Convidados com acesso'));
 const active=roster.filter(r=>r.active);if(!active.length)box.append(el('p','Nenhum convidado ativo.'));
 for(const r of active){const a=el('article');a.append(el('strong',r.name),el('p',r.email),btn('Revogar acesso',async()=>{if(!confirm('Revogar o acesso deste convidado?'))return;if(!ok(await db.rpc('revoke_guest',{uid:r.user_id})))throw Error('Não foi possível revogar.');await credentials();await invites()},'danger'));box.append(a);}
 const historical=requests.filter(r=>['denied','revoked'].includes(r.status));if(historical.length){const d=el('details');d.append(el('summary','Solicitações recusadas ou revogadas ('+historical.length+')'));for(const r of historical)d.append(el('p',r.name+' · '+r.email+' · '+(r.status==='denied'?'Recusado':'Revogado')));box.append(d);}
}
async function invites(){const g=generation;const rows=ok(await db.from('invites').select('id,email,active,redeemed_by').order('created_at',{ascending:false}));if(g!==generation)return;const box=$('invites');box.replaceChildren();for(const i of rows){const a=el('article');a.append(el('p',i.email+' · '+(!i.active?'Revogado':i.redeemed_by?'Utilizado':'Aguardando')));if(i.active)a.append(btn('Revogar acesso',async()=>{if(!confirm('Revogar este convite e o acesso vinculado?'))return;if(i.redeemed_by)ok(await db.rpc('revoke_guest',{uid:i.redeemed_by}));else ok(await db.from('invites').update({active:false}).eq('id',i.id));await credentials();await invites()},'danger'));box.append(a)}}
let recovering=location.hash.includes('type=recovery');db.auth.onAuthStateChange(event=>{if(event==='PASSWORD_RECOVERY'){recovering=true;setTimeout(recovery,0)}});
function recovery(){clean();showHero(false);app.innerHTML='<section><h2>Crie uma nova senha</h2><form id="newpass"><label>Nova senha<input type="password" name="password" minlength="8" required autocomplete="new-password"></label><button type="submit">Salvar senha</button></form></section>';submit('newpass',async f=>{ok(await db.auth.updateUser({password:f.elements.password.value}));recovering=false;await refresh();msg('Senha atualizada.')})}
try{msg();if(recovering){await check();recovery()}else await refresh()}catch(e){msg(e.message,true)}
document.addEventListener('visibilitychange',async()=>{if(document.hidden||!user||recovering)return;try{const was=member?.active;await check();if(!!was!==!!member)await render()}catch(e){clean();msg('Não foi possível verificar seu acesso. Recarregue a página.',true)}});
setInterval(async()=>{if(!user||recovering)return;try{const was=!!member;await check();if(was!==!!member){await render();msg(member?'Acesso ao Paddock liberado! 🏁💚':'Seu acesso não está ativo.')}}catch(e){clean();msg('Não foi possível verificar seu acesso. Recarregue a página.',true)}},30000);