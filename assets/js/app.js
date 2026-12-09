const $=s=>document.querySelector(s), view=$('#view');const key='nihongo-progress-v1';let state;try{state=JSON.parse(localStorage.getItem(key))||{}}catch{state={}}state.known??={};state.errors??={};state.results??=[];state.completed??=[];const save=()=>localStorage.setItem(key,JSON.stringify(state));const pairs=s=>s.split(' ').map(x=>x.split(':'));const available=course.lessons.filter(l=>l.id<=course.unlocked);const all=kind=>available.flatMap(l=>pairs(l[kind]||'').filter(p=>p.length===2));const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};let tab='route',kind='kana',reverse=false;function selectTab(t){tab=t;document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.tab===t));}function go(t){selectTab(t);({route,cards,match,stats}[t])();window.scrollTo(0,0)}document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>go(b.dataset.tab));function route(){view.innerHTML='<h2>学習 · Tu ruta</h2><p class="muted">N5 → N4 → N3 · Las lecciones se publican conforme avanza la tutoría.</p>'+course.lessons.map(l=>'<button class="lesson" '+(l.id>course.unlocked?'disabled':'')+' data-id="'+l.id+'"><span class="number">'+String(l.id).padStart(2,'0')+'</span><span><b>'+l.title+'</b><br><small>'+(l.id>course.unlocked?'Bloqueado':state.completed.includes(l.id)?'Estudiado · repasar':'Disponible')+'</small></span></button>').join('');view.querySelectorAll('button:not(:disabled)').forEach(b=>b.onclick=()=>lesson(+b.dataset.id))}
function lesson(id){const l=available.find(x=>x.id===id);if(!l)return;view.innerHTML='<button id="back">← Ruta</button><h2>'+l.title+'</h2><div class="panel"><h3>Teoría</h3><p>'+l.theory+'</p><div class="grid">'+pairs(l.kana).map(p=>'<div class="tile"><b>'+p[0]+'</b>'+p[1]+'</div>').join('')+'</div></div><div class="panel"><h3>Vocabulario</h3>'+pairs(l.words).map(p=>'<div class="word"><b>'+p[0]+'</b><span>'+p[1]+'</span></div>').join('')+'</div><div class="actions"><button id="study">Tarjetas</button><button id="practice">Emparejar</button><button class="primary" id="exam">Examen</button></div>';$('#back').onclick=route;$('#study').onclick=()=>lessonCards(l.id);$('#practice').onclick=()=>{tab='match';startMatch(pairs(l.kana))};$('#exam').onclick=()=>exam(l)}
function controls(){return '<div class="actions"><select id="kind" aria-label="Contenido"><option value="kana" '+(kind==='kana'?'selected':'')+'>Hiragana</option><option value="words" '+(kind==='words'?'selected':'')+'>Vocabulario</option></select><button id="reverse">'+(reverse?'Respuesta → japonés':'Japonés → respuesta')+'</button></div>'}
function bindControls(fn){$('#kind').onchange=e=>{kind=e.target.value;fn()};$('#reverse').onclick=()=>{reverse=!reverse;fn()}}
const cardRoundKey='nihongo-card-round-v1';
function cardPool(kind,lessonId){
  if(lessonId===null)return all(kind);
  const l=available.find(x=>x.id===lessonId);
  return l?pairs(l[kind]||'').filter(p=>p.length===2):[];
}
function readCardRound(){
  try{
    const r=JSON.parse(localStorage.getItem(cardRoundKey));
    if(!r||!['kana','words'].includes(r.kind)||typeof r.reverse!=='boolean'||typeof r.flipped!=='boolean'||
      !(r.lessonId===null||Number.isInteger(r.lessonId))||!Array.isArray(r.deck)||
      !Number.isInteger(r.idx)||r.idx<0||r.idx>=r.deck.length)return null;
    const pool=cardPool(r.kind,r.lessonId);
    if(r.deck.length>pool.length)return null;
    const remaining=new Map();
    for(const pair of pool){
      const k=JSON.stringify(pair);
      if(!remaining.has(k))remaining.set(k,[]);
      remaining.get(k).push(pair);
    }
    const deck=[];
    for(const p of r.deck){
      if(!Array.isArray(p)||p.length!==2||p.some(x=>typeof x!=='string'))return null;
      const canonical=remaining.get(JSON.stringify(p))?.pop();
      if(!canonical)return null;
      deck.push(canonical);
    }
    return {kind:r.kind,lessonId:r.lessonId,reverse:r.reverse,flipped:r.flipped,idx:r.idx,deck};
  }catch{return null}
}
let cardRound=readCardRound();
function saveCardRound(){
  try{
    if(cardRound)localStorage.setItem(cardRoundKey,JSON.stringify(cardRound));
    else localStorage.removeItem(cardRoundKey);
  }catch{/* La ronda sigue disponible mientras esta pestaña permanezca abierta. */}
}
function startCards(content,direction,lessonId){
  const deck=shuffle(cardPool(content,lessonId));
  if(!deck.length){
    view.innerHTML='<div class="panel"><h2>Tarjetas</h2><p>No hay tarjetas de este tipo en esta lección.</p><button id="card-back">Volver a las tarjetas</button></div>';
    $('#card-back').onclick=()=>cards();
    return;
  }
  cardRound={kind:content,reverse:direction,lessonId,deck,idx:0,flipped:false};
  saveCardRound();
  renderCard();
}
function lessonCards(lessonId){
  selectTab('cards');
  cards(lessonId);
}
function cards(lessonId=null){
  const saved=cardRound;
  if(!saved)return startCards(lessonId===null?kind:'kana',reverse,lessonId);
  const lessonName=saved.lessonId===null?'':' · Día '+saved.lessonId;
  view.innerHTML='<div class="panel"><h2>札 · Flashcards</h2><p id="card-resume-info" class="muted"></p><div class="actions"><button type="button" class="primary" id="card-resume">Continuar ronda</button><button type="button" id="card-new">Nueva ronda</button></div></div>';
  $('#card-resume-info').textContent=(saved.kind==='kana'?'Hiragana':'Vocabulario')+lessonName+' · Tarjeta '+(saved.idx+1)+' de '+saved.deck.length;
  $('#card-resume').onclick=()=>{
    renderCard();
    $('#flip').focus();
  };
  $('#card-new').onclick=()=>{
    startCards(lessonId===null?saved.kind:'kana',saved.reverse,lessonId);
    $('#flip')?.focus();
  };
}
function renderCard(){
  const r=cardRound, p=r.deck[r.idx];
  kind=r.kind;
  reverse=r.reverse;
  view.innerHTML='<h2>札 · Flashcards</h2>'+controls()+'<p class="muted">'+(r.idx+1)+' / '+r.deck.length+' · Pulsa para girar</p><button class="flash" id="flip"></button><div class="actions"><button id="miss">× Repasar</button><button class="primary" id="know">✓ Lo sé</button></div>';
  const content=$('#kind');
  for(const opt of content.options)opt.disabled=!cardPool(opt.value,r.lessonId).length;
  content.onchange=e=>startCards(e.target.value,r.reverse,r.lessonId);
  $('#reverse').onclick=()=>{
    r.reverse=!r.reverse;
    r.flipped=false;
    saveCardRound();
    renderCard();
    $('#reverse').focus();
  };
  const flip=$('#flip');
  const paintFace=()=>{flip.textContent=p[(r.flipped?1:0)^(r.reverse?1:0)];};
  paintFace();
  flip.onclick=()=>{
    r.flipped=!r.flipped;
    saveCardRound();
    paintFace();
  };
  for(const [id,ok] of [['miss',false],['know',true]])$('#'+id).onclick=()=>{
    state.known[p[0]]=ok;
    if(!ok)state.errors[p[0]]=(state.errors[p[0]]||0)+1;
    save();
    r.idx++;
    r.flipped=false;
    if(r.idx===r.deck.length){
      cardRound=null;
      saveCardRound();
      view.innerHTML='<div class="panel"><h2>¡Ronda completada!</h2><button id="again">Otra ronda</button></div>';
      $('#again').onclick=()=>startCards(r.kind,r.reverse,r.lessonId);
      $('#again').focus();
    }else{
      saveCardRound();
      renderCard();
      $('#flip').focus();
    }
  };
}
function match(){startMatch(all(kind))}function startMatch(pool){const batch=shuffle(pool).slice(0,6),right=shuffle(batch);let selected=null,done=new Set(),attempts=0;view.innerHTML='<h2>練習 · Emparejar</h2>'+controls()+'<p>Arrastra o pulsa una tarjeta y luego su pareja.</p><div class="match"><div>'+batch.map((p,i)=>'<button data-left="'+i+'">'+p[reverse?1:0]+'</button>').join('')+'</div><div>'+right.map(p=>'<button data-right="'+batch.indexOf(p)+'">'+p[reverse?0:1]+'</button>').join('')+'</div></div><p id="feedback" role="status"></p><button id="again">Nueva ronda</button>';bindControls(match);$('#again').onclick=match;const left=i=>view.querySelector('[data-left="'+i+'"]');function select(i){if(done.has(i))return;selected=i;view.querySelectorAll('[data-left]').forEach(b=>b.classList.toggle('selected',+b.dataset.left===i))}function check(j){if(selected===null||done.has(j))return;attempts++;if(selected===j){done.add(j);left(j).disabled=true;left(j).className='done';const b=view.querySelector('[data-right="'+j+'"]');b.disabled=true;b.className='done';$('#feedback').textContent=done.size===batch.length?'¡Completado! '+attempts+' intentos.':'¡Correcto!';selected=null}else{state.errors[batch[selected][0]]=(state.errors[batch[selected][0]]||0)+1;save();$('#feedback').textContent='No coinciden. Inténtalo otra vez.'}}view.querySelectorAll('[data-left]').forEach(b=>{b.onclick=()=>select(+b.dataset.left);let start;b.onpointerdown=e=>{start=[e.clientX,e.clientY];select(+b.dataset.left);b.setPointerCapture(e.pointerId)};b.onpointerup=e=>{if(!start)return;const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-right]');if(target)check(+target.dataset.right);start=null}});view.querySelectorAll('[data-right]').forEach(b=>b.onclick=()=>check(+b.dataset.right))}
function exam(l){
  const qs=shuffle(available.filter(x=>x.id<=l.id).flatMap(x=>pairs(x.kana)));
  view.innerHTML='<h2>Examen · Día '+l.id+'</h2><form id="test">'+qs.map((p,i)=>'<div class="panel"><label for="q'+i+'">'+p[0]+'</label><input id="q'+i+'" required autocomplete="off" placeholder="Romaji"></div>').join('')+'<button class="primary">Corregir</button></form>';
  $('#test').onsubmit=e=>{
    e.preventDefault();
    let score=0;
    const mistakes=[];
    qs.forEach(([kana,correct],i)=>{
      const answer=$('#q'+i).value.trim();
      if(answer.toLowerCase()===correct)score++;
      else{
        mistakes.push({kana,answer,correct});
        state.errors[kana]=(state.errors[kana]||0)+1;
      }
    });
    state.results.push({day:l.id,score,total:qs.length});
    if(score/qs.length>=.9&&!state.completed.includes(l.id))state.completed.push(l.id);
    save();
    view.innerHTML='<div class="panel"><h2>'+score+'/'+qs.length+'</h2>'+
      (mistakes.length?'<h3>Para repasar</h3><ul id="exam-errors" class="exam-errors"></ul>':'<p>¡Todas correctas!</p>')+
      '<p>Puedes compartir tu resultado con tu tutor para recibir orientación.</p><button id="back">Volver a la ruta</button></div>';
    for(const {kana,answer,correct} of mistakes){
      const item=document.createElement('li');
      const character=document.createElement('b');
      character.lang='ja';
      character.textContent=kana;
      item.append(character, ' · ', answer?'Pusiste «'+answer+'»':'Sin respuesta', ' · Era «'+correct+'»');
      $('#exam-errors').append(item);
    }
    $('#back').onclick=()=>go('route');
  };
}
const BACKUP_FORMAT='nihongo-no-michi-progress';
const BACKUP_LIMIT=1024*1024;
const backupFields=['known','errors','results','completed'];
const objectRecord=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
const fields=(x,names)=>objectRecord(x)&&Object.keys(x).length===names.length&&names.every(k=>Object.hasOwn(x,k));
const numberBetween=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
// Accept Japanese labels even when a newer course published them on another device.
const studyLabel=k=>k.length<=64&&/^[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}ー々・]+$/u.test(k);
function validateBackup(data){
  if(fields(data,['format','version','progress'])){
    if(data.format!==BACKUP_FORMAT||data.version!==1)throw new Error('Versión de copia no compatible.');
    data=data.progress;
  }
  if(!fields(data,backupFields)||!objectRecord(data.known)||!objectRecord(data.errors)||
    !Array.isArray(data.results)||!Array.isArray(data.completed))throw new Error('La estructura de la copia no es válida.');
  if(Object.keys(data.known).length>5000||Object.keys(data.errors).length>5000||
    data.results.length>10000||data.completed.length>10000||!Object.entries(data.known).every(([k,v])=>studyLabel(k)&&typeof v==='boolean')||
    !Object.entries(data.errors).every(([k,v])=>studyLabel(k)&&numberBetween(v,1,1e9))||
    !data.results.every(r=>fields(r,['day','score','total'])&&numberBetween(r.day,1,10000)&&
      numberBetween(r.total,1,10000)&&numberBetween(r.score,0,r.total))||
    !data.completed.every(n=>numberBetween(n,1,10000))||new Set(data.completed).size!==data.completed.length)
    throw new Error('La copia contiene datos de progreso no válidos.');
  return data;
}
const BACKUP_UNDO_KEY='nihongo-import-undo-v1';
function readImportUndo(){
  const raw=localStorage.getItem(BACKUP_UNDO_KEY);
  if(raw===null)return null;
  try{
    const undo=JSON.parse(raw);
    if(!fields(undo,['before','after'])||!(undo.before===null||typeof undo.before==='string')||
      typeof undo.after!=='string'||undo.before===undo.after)return null;
    return undo;
  }catch{return null}
}
function restoreProgress(raw){
  const progress=raw===null?{}:JSON.parse(raw);
  if(!objectRecord(progress))throw new Error('No se pudo leer el progreso anterior.');
  return validateBackup({known:progress.known??{},errors:progress.errors??{},
    results:progress.results??[],completed:progress.completed??[]});
}
function importWithUndo(before,progress){
  const after=JSON.stringify(progress);
  if(localStorage.getItem(key)!==before)throw new Error('El progreso cambió en otra pestaña. Vuelve a elegir la copia para revisarla.');
  if(before===after)return false;
  restoreProgress(before);
  const oldUndo=localStorage.getItem(BACKUP_UNDO_KEY);
  // Stage the snapshot before replacing progress. It is usable only if the
  // complete imported value is present, including after a page reload.
  const snapshot=JSON.stringify({before,after});
  try{localStorage.setItem(BACKUP_UNDO_KEY,snapshot)}
  catch{throw new Error('No hay espacio o permiso para guardar la copia anterior. Tu progreso sigue intacto.')}
  function rollBackSnapshot(){
    try{
      if(localStorage.getItem(BACKUP_UNDO_KEY)!==snapshot)return;
      if(oldUndo===null)localStorage.removeItem(BACKUP_UNDO_KEY);
      else localStorage.setItem(BACKUP_UNDO_KEY,oldUndo);
    }catch{/* La importación no modificó el progreso. */}
  }
  if(localStorage.getItem(key)!==before||localStorage.getItem(BACKUP_UNDO_KEY)!==snapshot){
    rollBackSnapshot();
    throw new Error('El progreso cambió en otra pestaña. Vuelve a elegir la copia para revisarla.');
  }
  try{localStorage.setItem(key,after)}
  catch{
    rollBackSnapshot();
    throw new Error('No se pudo guardar la importación. Tu progreso sigue intacto.');
  }
  return true;
}
function bindProgressBackup(){
  const input=$('#backup-file'), message=$('#backup-message'), preview=$('#backup-preview');
  const summary=$('#backup-summary'), confirm=$('#backup-confirm'), cancel=$('#backup-cancel');
  const undo=$('#backup-undo');
  let recovery=null;
  try{
    const saved=readImportUndo();
    if(saved&&saved.after===localStorage.getItem(key))recovery=saved;
  }catch{/* No hay una copia anterior disponible. */}
  undo.hidden=!recovery;
  undo.onclick=()=>{
    if(!recovery)return;
    try{
      const latest=readImportUndo();
      if(!latest||latest.before!==recovery.before||latest.after!==recovery.after||
        localStorage.getItem(key)!==recovery.after){
        reset();
        recovery=null;
        undo.hidden=true;
        message.textContent='No se deshizo la importación: el progreso cambió después y se ha conservado.';
        input.focus();
        return;
      }
      const previous=restoreProgress(recovery.before);
      if(recovery.before===null)localStorage.removeItem(key);
      else localStorage.setItem(key,recovery.before);
      state=previous;
      try{localStorage.removeItem(BACKUP_UNDO_KEY)}catch{/* El progreso ya se restauró. */}
    }catch{
      message.textContent='No se pudo restaurar la copia anterior. Tu progreso no ha cambiado.';
      return;
    }
    stats();
    $('#backup-message').textContent='Importación deshecha. Has recuperado el progreso anterior.';
    $('#backup-file').focus();
  };
  let selection=0, pending=null;
  function reset(){
    selection++;
    pending=null;
    input.value='';
    preview.hidden=true;
    summary.textContent='';
  }
  $('#backup-export').onclick=()=>{
    try{
      const data={format:BACKUP_FORMAT,version:1,progress:validateBackup(state)};
      const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
      if(blob.size>BACKUP_LIMIT)throw new Error('La copia supera el límite de 1 MB.');
      const url=URL.createObjectURL(blob);
      const link=document.createElement('a');
      link.href=url;
      link.download='nihongo-progreso-'+new Date().toISOString().slice(0,10)+'.json';
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
      message.textContent='Copia descargada. Puedes llevar el archivo a otro dispositivo.';
    }catch(error){message.textContent='No se pudo exportar la copia. '+error.message}
  };
  input.onchange=async()=>{
    const file=input.files[0];
    reset();
    message.textContent='';
    if(!file)return;
    const job=selection;
    try{
      if(file.size>BACKUP_LIMIT)throw new Error('La copia supera el límite de 1 MB.');
      const before=localStorage.getItem(key);
      let data;
      try{data=JSON.parse(await file.text())}catch{throw new Error('Elige un archivo JSON válido.')}
      if(job!==selection||!input.isConnected)return;
      const progress=validateBackup(data);
      pending={progress,before};
      summary.textContent='Exámenes: '+progress.results.length+' · Elementos con errores: '+
        Object.keys(progress.errors).length+' · Tarjetas registradas: '+Object.keys(progress.known).length+
        ' · Lecciones completadas: '+progress.completed.length;
      preview.hidden=false;
      cancel.focus();
    }catch(error){
      if(job===selection&&input.isConnected)message.textContent='No se importó nada. '+error.message;
    }
  };
  cancel.onclick=()=>{
    reset();
    message.textContent='Importación cancelada. Tu progreso no ha cambiado.';
    input.focus();
  };
  confirm.onclick=()=>{
    if(!pending)return;
    let imported;
    try{
      imported=importWithUndo(pending.before,pending.progress);
      state=pending.progress;
    }catch(error){
      reset();
      message.textContent='No se importó nada. '+error.message;
      input.focus();
      return;
    }
    stats();
    $('#backup-message').textContent=imported?
      'Copia importada. Puedes deshacerla mientras no cambie tu progreso.':
      'Esta copia coincide con el progreso de este dispositivo.';
    $(imported?'#backup-undo':'#backup-file').focus();
  };
}
function reviewableMistakes(){
  return [...new Map(all('kana'))].filter(([kana])=>
    Object.hasOwn(state.errors,kana)&&numberBetween(state.errors[kana],1,1e9))
    .sort(([a],[b])=>state.errors[b]-state.errors[a]).slice(0,5);
}
function reviewMistakes(deck){
  if(!deck.length)return;
  let index=0,score=0;
  function show(){
    const [kana,correct]=deck[index];
    view.innerHTML='<div class="panel"><h2>Repasar mis fallos</h2><p id="review-count" class="muted"></p><form id="review-form"><label id="review-kana" lang="ja" for="review-answer"></label><input id="review-answer" required autocomplete="off" placeholder="Romaji"><div class="actions"><button id="review-check" class="primary">Comprobar</button><button type="button" id="review-next" hidden>Siguiente</button></div></form><p id="review-feedback" role="status"></p><button type="button" id="review-back">Volver a Progreso</button></div>';
    $('#review-count').textContent=(index+1)+' / '+deck.length+' · No modifica tus notas.';
    $('#review-kana').textContent=kana;
    const input=$('#review-answer'), next=$('#review-next');
    input.focus({preventScroll:true});
    $('#review-back').onclick=()=>go('stats');
    $('#review-form').onsubmit=e=>{
      e.preventDefault();
      if(input.readOnly)return;
      const answer=input.value.trim().toLowerCase();
      if(!answer){input.focus();return;}
      const ok=answer===correct;
      if(ok)score++;
      $('#review-feedback').textContent=ok?'¡Correcto! '+kana+' se lee '+correct+'.':kana+' se lee '+correct+'.';
      input.readOnly=true;
      $('#review-check').hidden=true;
      next.textContent=index+1===deck.length?'Ver resultado':'Siguiente';
      next.hidden=false;
      next.focus();
    };
    next.onclick=()=>{
      if(++index<deck.length)return show();
      view.innerHTML='<div class="panel"><h2 tabindex="-1" id="review-done">¡Repaso completado!</h2><p id="review-score"></p><div class="actions"><button type="button" id="review-again">Repetir este repaso</button><button type="button" id="review-back">Volver a Progreso</button></div></div>';
      $('#review-score').textContent=score+' de '+deck.length+' correctas. Tus notas y tu historial siguen igual.';
      $('#review-again').onclick=()=>reviewMistakes(deck);
      $('#review-back').onclick=()=>go('stats');
      $('#review-done').focus();
    };
  }
  show();
}
function stats(){
  const n=all('kana').length;
  view.innerHTML='<h2>記録 · Progreso</h2><div class="panel"><h3>'+n+'/46 hiragana publicados</h3><div class="bar"><i style="width:'+Math.min(100,n/46*100)+'%"></i></div><p>'+Object.values(state.known).filter(Boolean).length+' tarjetas marcadas como conocidas</p></div><div class="panel"><h3>Copia de progreso</h3><p>Guarda tus exámenes, errores y tarjetas en un archivo para llevarlo a otro dispositivo. Funciona sin cuenta ni conexión.</p><div class="actions"><button id="backup-export" type="button">Exportar progreso</button><label class="backup-picker"><span>Importar copia</span><input id="backup-file" type="file" accept=".json,application/json"></label><button id="backup-undo" type="button" hidden>Deshacer importación</button></div><p id="backup-message" class="muted" role="status"></p><div id="backup-preview" hidden><p id="backup-summary"></p><p><strong>La copia reemplazará el progreso de este dispositivo.</strong> Guardaremos una copia local del progreso anterior para que puedas deshacerlo si aún no has hecho cambios.</p><div class="actions"><button id="backup-cancel" type="button">Cancelar</button><button id="backup-confirm" type="button">Reemplazar progreso</button></div></div></div><div class="panel"><h3>Exámenes en este dispositivo</h3><div id="progress-results"></div></div><div class="panel"><h3>Para reforzar</h3><div id="progress-errors"></div><div class="actions"><button id="review-mistakes" class="primary" type="button" hidden>Repasar mis fallos</button></div><p id="review-empty" class="muted" hidden>Todavía no hay caracteres con fallos para repasar.</p></div>';
  function line(target,text){
    const row=document.createElement('p');
    row.textContent=text;
    target.append(row);
  }
  for(const r of state.results)line($('#progress-results'),'Día '+r.day+' · '+r.score+'/'+r.total);
  for(const [label,count] of Object.entries(state.errors).sort((a,b)=>b[1]-a[1]))line($('#progress-errors'),label+' · '+count+' errores');
  const review=reviewableMistakes();
  $('#review-mistakes').hidden=!review.length;
  $('#review-empty').hidden=!!review.length;
  $('#review-mistakes').onclick=()=>reviewMistakes(review);
  bindProgressBackup();
}

document.documentElement.classList.toggle('dark',localStorage.getItem('theme')==='dark');$('#theme').onclick=()=>{document.documentElement.classList.toggle('dark');localStorage.setItem('theme',document.documentElement.classList.contains('dark')?'dark':'light')};go('route');if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(console.warn);
