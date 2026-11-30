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
function submit(id,fn){const f=$(id);f.onsubmit=e=>{e.preventDefault();run(f.querySelector('button[type=submit]'),()=>fn(f))}}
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
async function refresh(){await check();const notice=await activatePending();await render();if(notice)msg(notice,!member)}
async function render(){clean();if(!user){app.innerHTML='<section><h2>Seu acesso ao Paddock</h2><p>Este é um espaço reservado para familiares e amigos. Entre com seu e-mail ou crie uma conta para usar um convite da família.</p><form id="auth"><label>E-mail<input type="email" name="email" autocomplete="email" required></label><label>Senha<input type="password" name="password" minlength="8" required autocomplete="current-password"></label><button type="submit">Entrar</button><button type="button" id="signup" class="secondary">Criar conta</button><button type="button" id="forgot" class="secondary">Esqueci minha senha</button></form></section>';if(pendingInvite){
 const note=el('p','Convite individual recebido! Entre ou crie sua conta com o e-mail autorizado pela família. O acesso será liberado automaticamente após a confirmação.','subtle');
 $('auth').before(note);
}
submit('auth',async f=>{ok(await db.auth.signInWithPassword({email:val(f,'email'),password:f.elements.password.value}));await refresh()});$('signup').onclick=()=>{const f=$('auth');if(!f.reportValidity())return;run($('signup'),async()=>{const r=ok(await db.auth.signUp({email:val(f,'email'),password:f.elements.password.value,options:{emailRedirectTo:home}}));if(r.session)await refresh();else msg('Confira seu e-mail para confirmar a conta. Se a confirmação abrir em outro navegador, volte ao link do convite e entre com sua senha.')})};$('forgot').onclick=()=>run($('forgot'),async()=>{const e=$('auth').elements.email;if(!e.reportValidity())return;ok(await db.auth.resetPasswordForEmail(e.value.trim(),{redirectTo:home}));msg('Se o e-mail estiver cadastrado, você receberá instruções.')});return}
if(!member){app.innerHTML='<section><h2>Ative seu convite</h2><p>Informe o código individual enviado pela família. O convite deve corresponder ao e-mail confirmado da sua conta.</p><form id="redeem"><label>Código de convite<input name="code" required autocomplete="off"></label><button type="submit">Liberar acesso</button></form></section>';if(pendingInvite)$('redeem').elements.code.value=pendingInvite;
submit('redeem',async f=>{if(!ok(await db.rpc('redeem_invite',{code:val(f,'code')})))throw Error('Convite inválido, utilizado ou revogado. Confira se entrou com o e-mail autorizado.');clearInvite();await refresh();msg('Acesso ao Paddock liberado! 🏁💚')});app.append(btn('Sair',logout));return}
const nav=el('nav');nav.append(btn('Início',()=>go('home')));if(member.role==='parent')nav.append(btn('Painel da família',()=>go('admin')));nav.append(btn('Sair',logout));app.append(nav);
if(view==='home'){const choices=el('div','','choices');for(const [v,emoji,title,desc] of [['gallery','🏁','Conheça nosso piloto','Fotos, vídeos e novidades do Tito.'],['messages','💚','Recados da torcida','Deixe uma mensagem para o nosso pequeno piloto.']]){const b=btn('',()=>go(v),'choice');b.append(el('span',emoji),el('strong',title),el('p',desc));choices.append(b)}app.append(choices);const g=generation;const a=ok(await db.from('announcements').select('body,created_at').order('created_at',{ascending:false}).limit(1));if(g===generation&&a.length){const s=section('Novidades do Paddock');s.append(el('p',a[0].body),el('small',date(a[0].created_at)))}return}
if(view==='gallery'){await gallery();return}if(view==='messages'){await messages();return}if(view==='admin'&&member.role==='parent'){await admin();return}view='home';await render()}
async function go(v){view=v;await refresh()}
async function logout(){clean();ok(await db.auth.signOut());view='home';await refresh()}
async function gallery(){const g=generation;const s=section('Conheça nosso piloto');const p=ok(await db.from('pilot').select('*').single());if(g!==generation)return;const facts=[p.birth_date&&'Nascimento: '+p.birth_date.split('-').reverse().join('/'),p.birth_time&&'Horário: '+p.birth_time.slice(0,5),p.weight&&'Peso: '+p.weight,p.height&&'Altura: '+p.height].filter(Boolean);if(p.description)s.append(el('p',p.description));if(facts.length)s.append(el('p',facts.join(' · ')));const posts=ok(await db.from('posts').select('*').order('created_at',{ascending:false}));if(g!==generation)return;if(!posts.length)s.append(el('p','Em breve, os primeiros registros do nosso piloto.'));for(const p of posts){const a=el('article');a.append(el('h3',p.title),el('small',date(p.created_at)),el('p',p.caption));s.append(a);if(p.media_path){const load=btn(p.media_type==='video'?'Carregar vídeo':'Ver foto',async()=>{await check();if(!member){await render();return}const blob=ok(await db.storage.from('pilot-media').download(p.media_path));if(g!==generation)return;const u=URL.createObjectURL(blob);urls.push(u);const m=el(p.media_type==='video'?'video':'img','','media');if(p.media_type==='video'){m.controls=true;m.playsInline=true}else m.alt=p.title;m.src=u;load.replaceWith(m)});a.append(load)}}}
async function messages(){const s=section('Recados da torcida');s.insertAdjacentHTML('beforeend','<form id="message"><label>Seu nome<input name="name" required maxlength="100" autocomplete="name"></label><label>Seu recado para o Tito<textarea name="body" required maxlength="2000"></textarea></label><button type="submit">Publicar recado</button></form>');submit('message',async f=>{ok(await db.from('messages').insert({name:val(f,'name'),body:val(f,'body')}));await go('messages');msg('Recado publicado! 💚')});const g=generation;const rows=ok(await db.from('messages').select('id,name,body,created_at').order('created_at',{ascending:false}));if(g!==generation)return;if(!rows.length)s.append(el('p','Seja o primeiro a deixar um recado!'));for(const r of rows){const a=el('article');a.append(el('h3',r.name),el('p',r.body),el('small',date(r.created_at)));if(member.role==='parent')a.append(btn('Excluir recado',async()=>{if(confirm('Excluir este recado?')){ok(await db.from('messages').delete().eq('id',r.id));await go('messages')}},'danger'));s.append(a)}}
async function admin(){const s=section('Painel da família');s.insertAdjacentHTML('beforeend','<h3>Nova publicação</h3><form id="post"><label>Título<input name="title" maxlength="200" required></label><label>Legenda<textarea name="caption" maxlength="5000"></textarea></label><label>Foto ou vídeo (até 50 MB)<input type="file" name="media" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime"></label><button type="submit">Publicar</button></form><h3>Informações do piloto</h3><form id="pilot"><label>Apresentação<textarea name="description"></textarea></label><label>Data de nascimento<input type="date" name="birth_date"></label><label>Horário<input type="time" name="birth_time"></label><label>Peso<input name="weight"></label><label>Altura<input name="height"></label><button type="submit">Salvar informações</button></form><h3>Convidados</h3><form id="invite"><label>E-mail do convidado<input type="email" name="email" required></label><button type="submit">Gerar convite</button></form><div id="invite-result"></div><div id="invites"></div><h3>Comunicado no Paddock</h3><form id="announcement"><label>Novidade<textarea name="body" required maxlength="2000"></textarea></label><button type="submit">Publicar comunicado</button></form><h3>Publicações existentes</h3><div id="posts"></div><h3>Recordações</h3><div id="export"></div>');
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
const g=generation;const p=ok(await db.from('pilot').select('*').single());if(g!==generation)return;for(const n of ['description','birth_date','birth_time','weight','height'])$('pilot').elements[n].value=p[n]||'';await invites();if(g!==generation)return;const rows=ok(await db.from('posts').select('*').order('created_at',{ascending:false}));if(g!==generation)return;for(const r of rows){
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
async function invites(){const g=generation;const rows=ok(await db.from('invites').select('id,email,active,redeemed_by').order('created_at',{ascending:false}));if(g!==generation)return;const box=$('invites');box.replaceChildren();for(const i of rows){const a=el('article');a.append(el('p',i.email+' · '+(!i.active?'Revogado':i.redeemed_by?'Utilizado':'Aguardando')));if(i.active)a.append(btn('Revogar acesso',async()=>{if(!confirm('Revogar este convite e o acesso vinculado?'))return;if(i.redeemed_by)ok(await db.from('members').update({active:false}).eq('user_id',i.redeemed_by));ok(await db.from('invites').update({active:false}).eq('id',i.id));await invites()},'danger'));box.append(a)}}
let recovering=location.hash.includes('type=recovery');db.auth.onAuthStateChange(event=>{if(event==='PASSWORD_RECOVERY'){recovering=true;setTimeout(recovery,0)}});
function recovery(){clean();app.innerHTML='<section><h2>Crie uma nova senha</h2><form id="newpass"><label>Nova senha<input type="password" name="password" minlength="8" required autocomplete="new-password"></label><button type="submit">Salvar senha</button></form></section>';submit('newpass',async f=>{ok(await db.auth.updateUser({password:f.elements.password.value}));recovering=false;await refresh();msg('Senha atualizada.')})}
try{msg();if(recovering){await check();recovery()}else await refresh()}catch(e){msg(e.message,true)}
document.addEventListener('visibilitychange',async()=>{if(document.hidden||!user||recovering)return;try{const was=member?.active;await check();if(was&&!member)await render()}catch(e){clean();msg('Não foi possível verificar seu acesso. Recarregue a página.',true)}});
setInterval(async()=>{if(!user||!member||recovering)return;try{await check();if(!member){await render();msg('Seu acesso não está ativo.')}}catch(e){clean();msg('Não foi possível verificar seu acesso. Recarregue a página.',true)}},30000);