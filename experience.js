'use strict';
const yrFmt=new Intl.DateTimeFormat('ru-RU',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'});
const niceDate=s=>yrFmt.format(new Date(s+'T12:00:00Z')).replace(/ г\.$/,'');
const archiveText=[
 'Вторая очередь «Янтаря‑2»: девятиэтажный жилой дом на улице Сарментовой. По данным застройщика, дом введён в эксплуатацию в 2024 году.',
 'Первый дом «Янтаря‑2» на улице Сарментовой. По данным застройщика, 14-этажный дом введён в эксплуатацию в 2023 году.',
 'Жилой комплекс на Воронина. По данным застройщика, 14-этажный дом введён в эксплуатацию в 2020 году.',
 'Клубный дом на Зелёной. Застройщик указывает, что в 2016 году ввёл в эксплуатацию второй корпус на 50 квартир.'
];
const archiveProjects=archive.map(([name,address,year,cover],i)=>({id:'archive-'+year,name,address,year,cover,about:archiveText[i]}));
const allProjects=[...projects,...archiveProjects], byId=id=>allProjects.find(p=>p.id===id);
const getAlbums=p=>[...(window.chronicle?.[p.id]||[])].sort((a,b)=>b.date.localeCompare(a.date));
const getDocs=p=>window.documentsByProject?.[p.id]||[];
const getExtra=p=>window.extraMedia?.[p.id]||{images:[],plans:[]};
const docLink=doc=>'<a class="doc" href="'+asset(doc.file)+'" '+ext+'><span>'+doc.title+(doc.note?'<br><small class="archive-meta">'+doc.note+'</small>':'')+'</span><span class="doc-format">'+doc.form+' ↗</span></a>';
const mediaBtn=(file,label,group,index,kind='photo')=>'<button type="button" class="media-tile '+kind+'" data-open-media="'+group+'" data-media-index="'+index+'">'+img(file)+'<span>'+label+' <b aria-hidden="true">↗</b></span></button>';
const currentSetMode=setMode;
setMode=function(m){
 currentSetMode(m);
 if(m==='archive'){
  $$('.project-card',$('#cards')).forEach((a,i)=>{a.href='#'+archiveProjects[i].id;a.removeAttribute('target');a.removeAttribute('rel')});
 }
};
updateCards=function(){
 $('#update-cards').innerHTML=projects.map(p=>{const a=getAlbums(p)[0]||{date:'2026-12-03',files:[p.id+'-photo1.jpg']};return '<article class="report">'+img(a.files[0],'Строительная площадка ЖК '+p.name)+'<div class="report-copy"><time datetime="'+a.date+'">'+niceDate(a.date)+'</time><h3>'+p.name+'</h3><button data-latest="'+p.id+'">Смотреть фотоотчёт ↗</button><a href="#'+p.id+'/progress">Вся хроника ↓</a></div></article>'}).join('');
};
const groups=new Map();
const register=(key,kind,name,entries)=>{groups.set(key,{kind,name,entries});return key};
let selectedDate={},selectedFloor={},roomFilter={};
let docPanel=p=>'<h3>Документы</h3><p>Копии материалов, опубликованных застройщиком. Перед покупкой и публикацией сайта сверяйте действующие редакции.</p><div class="docs">'+getDocs(p).map(docLink).join('')+'</div>';
function overview(p) {
 const images=p.year?getExtra(p).images:[p.id+'.jpg',p.id+'-alt.jpg'];
 const key=register(p.id+'-looks','photo',p.name,images.map((file,i)=>({file,caption:(p.year?'Вид':'Визуализация')+' '+(i+1)})));
 return '<h3>О доме</h3><p>'+p.about+'</p>'+(p.year?'<p class="archive-meta">Введён в эксплуатацию · '+p.year+'</p>':facts(p)+'<p>Квартир по проекту: '+p.mix.map((n,i)=>(i+1)+' комн. — '+n).join(' · ')+'. Наличие квартир уточняйте в отделе продаж.</p>')+(images.length?'<div class="details-actions"><button class="button gold" data-open-media="'+key+'">Галерея дома <span>⤢</span></button></div>':'');
}
function plansPanel(p){
 const extras=getExtra(p).plans;
 const labels=p.plans||extras.map((_,i)=>'Планы '+(i+1));
 const step=Math.min(selectedFloor[p.id]||0,Math.max(0,labels.length-1));
 const main=(p.plans||[]).map((caption,i)=>({caption,file:p.id+'-plan'+(i+1)+'.jpg'}));
 const baseKey=register(p.id+'-base-plan','plan',p.name,main);
 const list=(extras[step]||[]).filter(f=>!main.some(a=>a.file===f.file));
 const room=roomFilter[p.id]||0;
 const line=list.filter(item=>!room||item.rooms===room);
 const listKey=register(p.id+'-plan-types','plan',p.name,line);
 const roomTypes=Array.from(new Set(list.map(a=>a.rooms).filter(Boolean))).sort();
 return '<h3>Планировки</h3><p>Выберите этаж и откройте схему крупно. Планы показывают проект, а не актуальное наличие квартир.</p>'+
 (labels.length>1?'<div class="seg" aria-label="Группа этажей">'+labels.map((l,i)=>'<button data-floor="'+i+'" aria-pressed="'+(i===step)+'">'+l+'</button>').join('')+'</div>':'')+
 (main.length?'<div class="plan-stage"><button data-open-media="'+baseKey+'" data-media-index="'+step+'">'+img(main[step].file,main[step].caption)+'<span>Увеличить ⤢</span></button></div>':'')+
 (roomTypes.length>1?'<div class="details-actions"><div class="seg" aria-label="Тип квартиры"><button data-room="0" aria-pressed="'+(!room)+'">Все схемы</button>'+roomTypes.map(n=>'<button data-room="'+n+'" aria-pressed="'+(room===n)+'">'+n+' комн.</button>').join('')+'</div></div>':'')+
 (line.length?'<div class="media-list">'+line.map((a,i)=>mediaBtn(a.file,(a.rooms?a.rooms+' комн. · ':'')+a.caption,listKey,i,'plan')).join(''):'');
}
function progressPanel(p){
 const list=getAlbums(p);
 if(!list.length)return '<h3>Ход строительства</h3><p>Фотоотчёты не добавлены.</p>';
 const a=list.find(a=>a.date===selectedDate[p.id])||list[0];
 const key=register(p.id+'-album','photo',p.name,a.files.map((file,i)=>({file,caption:niceDate(a.date)+' · фото '+(i+1)})));
 return '<h3>Ход строительства</h3><p>Выберите дату фотоотчёта.</p><div class="timeline" aria-label="Даты фотоотчётов">'+list.map(x=>'<button data-date="'+x.date+'" aria-pressed="'+(x.date===a.date)+'">'+niceDate(x.date)+'</button>').join('')+'</div><div class="details-actions"><button class="button gold" data-open-media="'+key+'">Открыть все фото · '+a.files.length+' <span>⤢</span></button>'+(list.length>1?'<button class="button line" data-compare-photos="'+p.id+'">Сравнить по датам <span>↔</span></button>':'')+'</div><div class="media-list">'+a.files.slice(0,6).map((f,i)=>mediaBtn(f,'Фото '+(i+1),key,i)).join('')+'</div>';
}
const activeTabs=p=>controls.filter(([id])=>id==='overview'||id==='plans'&&(p.plans||getExtra(p).plans.some(g=>g.length))||id==='progress'&&getAlbums(p).length||id==='docs'&&getDocs(p).length);
switchTab=function(p,next,focus=false){
 const active=activeTabs(p);
 tab=active.some(c=>c[0]===next)?next:'overview';
 const tabs=$$('[role=tab]',detail);tabs.forEach(b=>{const sel=b.dataset.tab===tab;b.tabIndex=sel?0:-1;b.setAttribute('aria-selected',sel)});
 const panel=$('#detail-panel'); panel.setAttribute('aria-labelledby','tab-'+tab);
 panel.innerHTML=({overview,plans:plansPanel,progress:progressPanel,docs:docPanel})[tab](p);
 if(focus) $('#tab-'+tab).focus();
};
renderProject=function(p,next){
 if(lastProject!==p.id || detail.hidden){
  detail.innerHTML='<div class="shell detail-wrap"><div class="detail-top"><div><p class="eyebrow"><span class="index">'+(p.idx||p.year)+'</span> '+(p.year?'СДАН':'СТРОИТСЯ')+' · '+p.address+'</p><h2 tabindex="-1">'+p.name+'</h2><p>'+(p.short||p.about)+'</p><a class="sub-link" href="#projects">← Все проекты</a></div>'+img(p.cover||p.id+'.jpg','ЖК '+p.name)+'</div><div class="seg project-nav" role="tablist" aria-label="Разделы проекта">'+activeTabs(p).map(([id,label])=>'<button type="button" role="tab" id="tab-'+id+'" aria-controls="detail-panel" data-section="'+id+'">'+label+'</button>').join('')+'</div><div role="tabpanel" tabindex="0" class="panel" id="detail-panel"></div></div>';
  lastProject=p.id;
 }
 detail.hidden=false;switchTab(p,next);
};
route=function(scroll=true){
 const [id,part]=location.hash.slice(1).split('/');
 const p=byId(id);
 if(!p){if(id==='projects'){detail.hidden=true;lastProject=''}return}
 if(p.year&&mode!=='archive')setMode('archive');
 if(!p.year&&mode!=='current')setMode('current');
 renderProject(p,part||'overview');if(scroll){detail.scrollIntoView({block:'start'});$('h2',detail).focus({preventScroll:true})}
};

function openMedia(g,start,source){
 if(!g||!g.entries.length)return;
 dialog.classList.add('viewer-wide');dialog.classList.toggle('cinema-dialog',g.kind==='cinema');
 viewer={...g,i:start % g.entries.length,max:g.entries.length,zoom:false};
 openModal(g.name,'<div class="viewport" tabindex="0" aria-label="Область просмотра"><img id="viewer-img" alt=""></div><div class="modal-controls"><button type="button" class="icon" data-step="-1" aria-label="Предыдущий кадр">‹</button><span id="viewer-count" aria-live="polite"></span><button type="button" class="button line" id="zoom">Увеличить</button>'+(g.kind==='cinema'?'<button type="button" class="button line" data-fullscreen>На весь экран ⤢</button>':'')+'<button type="button" class="icon" data-step="1" aria-label="Следующий кадр">›</button></div>',source);
 const vp=$('.viewport');let down=null;
 vp.addEventListener('pointerdown',e=>{if(!viewer.zoom)down={x:e.clientX,y:e.clientY}});
 vp.addEventListener('pointercancel',()=>down=null);
 vp.addEventListener('pointerup',e=>{if(down&&Math.abs(e.clientX-down.x)>48&&Math.abs(e.clientY-down.y)<55)step(e.clientX<down.x?1:-1);down=null});
 refreshViewer();
}
refreshViewer=function(){
 if(!viewer||!viewer.entries)return;const {entries,i,max,zoom,kind,name}=viewer;const v=entries[i];
 const image=$('#viewer-img');if(image.getAttribute('src')!==asset(v.file))image.src=asset(v.file);
 image.alt=v.caption;$('#modal-title').textContent=name+' · '+v.caption;$('#viewer-count').textContent=(i+1)+' / '+max;
 const wrap=$('.viewport');wrap.classList.toggle('zoomed',zoom);wrap.classList.toggle('plan',kind==='plan');
 if(!zoom){wrap.scrollTop=0;wrap.scrollLeft=0;}
 $('#zoom').textContent=zoom?'Уменьшить':'Увеличить';$('#zoom').setAttribute('aria-pressed',zoom);
};
const cinemaEntries=projects.flatMap(p=>[{file:p.id+(p.id==='yantar'?'-alt.jpg':'.jpg'),caption:p.name+' · ракурс 01'},{file:p.id+(p.id==='yantar'?'.jpg':'-alt.jpg'),caption:p.name+' · ракурс 02'}]);
function comparePhotos(p,source){
 const ls=getAlbums(p);if(ls.length<2)return; viewer=null;
 const options=(chosen)=>ls.map((x,i)=>'<option value="'+i+'"'+(i===chosen?' selected':'')+'>'+niceDate(x.date)+'</option>').join('');
 openModal(p.name+' · стройка в разные даты','<div class="photo-compare"><p>Выберите две даты и двигайте разделитель. Точки съёмки могут отличаться.</p><div class="compare-dates"><label>Ранний кадр<select id="photo-before">'+options(ls.length-1)+'</select></label><label>Поздний кадр<select id="photo-after">'+options(0)+'</select></label></div><div class="compare-stage"><img id="compare-before" alt=""><img id="compare-after" alt=""><i aria-hidden="true">↔</i></div><label class="compare-range">Положение разделителя <input id="photo-position" type="range" min="0" max="100" step="1" value="50"></label></div>',source);
 const refresh=()=>{
  ['before','after'].forEach(k=>{const a=ls[Number($('#photo-'+k).value)];const im=$('#compare-'+k);im.src=asset(a.files[0]);im.alt='Фото от '+niceDate(a.date)});
 };
 $('#photo-before').addEventListener('change',refresh);$('#photo-after').addEventListener('change',refresh);
 $('#photo-position').addEventListener('input',e=>$('.compare-stage').style.setProperty('--pos',e.target.value+'%'));refresh();
}
const oldHero=setHero;let heroIndex=0;
setHero=function(i){
 i=(i+projects.length)%projects.length;
 if(heroIndex===i)return;
 heroIndex=i;oldHero(i);const hero=$('.hero');hero.dataset.scene=i;$('.hero-meta strong').textContent=projects[i].deadline||deadline;
 const c=$('.hero-copy');c.classList.remove('reveal-copy');void c.offsetWidth;c.classList.add('reveal-copy');
};
const hero=$('.hero');
if(matchMedia('(pointer:fine)').matches&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
 hero.addEventListener('pointermove',e=>{const r=hero.getBoundingClientRect();hero.style.setProperty('--pan-x',((e.clientX-r.left)/r.width-.5)*16+'px');hero.style.setProperty('--pan-y',((e.clientY-r.top)/r.height-.5)*10+'px')});
 hero.addEventListener('pointerleave',()=>{hero.style.setProperty('--pan-x','0px');hero.style.setProperty('--pan-y','0px')});
}
let swipe;
hero.addEventListener('touchstart',e=>{swipe=e.changedTouches[0]},{passive:true});
hero.addEventListener('touchend',e=>{const t=e.changedTouches[0];if(swipe&&Math.abs(t.clientX-swipe.clientX)>65&&Math.abs(t.clientY-swipe.clientY)<40)setHero(heroIndex+(t.clientX<swipe.clientX?1:-1));swipe=null},{passive:true});
$('.hero-switch').addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();setHero(heroIndex+(e.key==='ArrowRight'?1:-1));$('[data-hero="'+heroIndex+'"]').focus()}});
dialog.addEventListener('close',()=>{if(document.fullscreenElement===dialog)document.exitFullscreen().catch(()=>{});dialog.classList.remove('viewer-wide','cinema-dialog')});
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const d=b.dataset;const p=byId(lastProject);
 if(d.section&&p){switchTab(p,d.section,true);history.replaceState(null,'','#'+p.id+'/'+d.section)}
 if(d.floor!==undefined&&p){selectedFloor[p.id]=Number(d.floor);roomFilter[p.id]=0;switchTab(p,'plans');$('[data-floor="'+d.floor+'"]').focus()}
 if(d.room!==undefined&&p){roomFilter[p.id]=Number(d.room);switchTab(p,'plans');$('[data-room="'+d.room+'"]').focus()}
 if(d.date&&p){selectedDate[p.id]=d.date;switchTab(p,'progress');$('[data-date="'+d.date+'"]').focus()}
 if(d.openMedia)openMedia(groups.get(d.openMedia),Number(d.mediaIndex||0),b);
 if(d.latest){const house=byId(d.latest);const a=getAlbums(house)[0];if(a)openMedia({name:house.name,kind:'photo',entries:a.files.map((file,i)=>({file,caption:niceDate(a.date)+' · фото '+(i+1)}))},0,b)}
 if(d.cinema!==undefined)openMedia({name:'Архитектура СМЕНН',kind:'cinema',entries:cinemaEntries},heroIndex*2,b);
 if(d.fullscreen!==undefined){if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});else if(dialog.requestFullscreen)dialog.requestFullscreen().catch(()=>{});}
 if(d.comparePhotos)comparePhotos(byId(d.comparePhotos),b);
 if(d.company!==undefined)openModal('О застройщике','<div class="modal-text"><p><strong>ООО СЗ ТПФ «СМЕНН»</strong></p><p>Специализированный застройщик из Иванова. Среди реализованных проектов — клубный дом на Зелёной, «Янтарь» на Воронина и две очереди «Янтаря‑2» на Сарментовой.</p><p>В разделе проектов доступны строящиеся и сданные дома, схемы этажей, архив фотографий и документы.</p></div>',b);
 if(d.contacts!==undefined)openModal('Контакты','<div class="modal-text"><p><strong>Отдел продаж</strong><br><a href="tel:+74932280035">+7 (4932) 28-00-35</a><br><a href="tel:+74932270035">+7 (4932) 27-00-35</a><br>Иваново, ул. Лежневская, 119 · 3 этаж, офис № 15</p><p><strong>Партнёр «Империя недвижимости»</strong><br>Иваново, ул. Типографская, 6 · офис № 40</p><p><strong>Почта</strong><br><a href="mailto:info@smenn.ru">info@smenn.ru</a><br><a href="mailto:info@novostroyki-ivanovo.ru">info@novostroyki-ivanovo.ru</a></p><p><strong>Бухгалтерия</strong><br><a href="tel:+74932929331">+7 (4932) 92-93-31</a></p></div>',b);
});
setMode(mode);updateCards();route();
