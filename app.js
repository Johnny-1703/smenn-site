'use strict';
const $=(s,ctx=document)=>ctx.querySelector(s), $$=(s,ctx=document)=>Array.from(ctx.querySelectorAll(s));
const asset=f=>'assets/'+f;
const ext='target="_blank" rel="noopener"';
const dialog=$('#dialog'), detail=$('#project-detail');
const date='3 декабря 2026', deadline='IV квартал 2027';
let mode='current', lastProject='', tab='overview', viewer=null, returnFocus=null;
const controls=[['overview','О проекте'],['plans','Планировки'],['progress','Ход строительства'],['docs','Документы']];
const img=(file,alt='',cls='')=>'<img loading="lazy" decoding="async" class="'+cls+'" src="'+asset(file)+'" alt="'+alt+'">';
function setHero(i){
 const p=projects[i]; if(!p)return;
 $('#hero-name').textContent=p.name; $('#hero-kicker').textContent=p.kicker; $('#hero-desc').textContent=p.short;
 $('#hero-link').href='#'+p.id;
 $$('[data-hero]').forEach((el,j)=>el.setAttribute('aria-pressed',j===i)); $$('.hero-pictures img').forEach((el,j)=>el.classList.toggle('active',j===i));
}
function setMode(m){
 mode=m; $$('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.filter===mode));
 const el=$('#cards'); el.classList.toggle('archive',m==='archive');
 const current=(p)=>'<a class="project-card" href="#'+p.id+'">'+img(p.id+'-alt.jpg')+'<span class="tag"><i></i>Строится</span><div class="card-text"><span><strong>'+p.name+'</strong><small>'+p.address+' · '+(p.deadline||deadline)+'</small></span><span class="arrow" aria-hidden="true">↗</span></div></a>';
 const built=([name,address,year,file,path])=>'<a class="project-card" href="'+origin+path+'" '+ext+'>'+img(file)+'<span class="tag">Сдан · '+year+'</span><div class="card-text"><span><strong>'+name+'</strong><small>'+address+'</small></span><span class="arrow" aria-hidden="true">↗</span></div></a>';
 el.innerHTML=(m==='archive'?archive.map(built):projects.map(current)).join('');
}
function updateCards(){
 $('#update-cards').innerHTML=projects.map(p=>'<article class="report">'+img(p.id+'-photo1.jpg','Строительная площадка ЖК '+p.name)+'<div class="report-copy"><time datetime="2026-12-03">'+date+'</time><h3>'+p.name+'</h3><button data-gallery="'+p.id+'" data-start="0">Смотреть 8 фотографий ↗</button><a href="'+origin+p.progress+'" '+ext+'>Архив по датам ↗</a></div></article>').join('');
}
function media(p,kind,n,label){
 const f=p.id+'-'+(kind==='plan'?'plan':'photo')+(n+1)+'.jpg';
 return '<button class="media-tile '+kind+'" data-'+(kind==='plan'?'plans':'gallery')+'="'+p.id+'" data-start="'+n+'">'+img(f)+'<span>'+label+' <b aria-hidden="true">↗</b></span></button>';
}
function facts(p){
 return '<div class="facts">'+[[p.units,'квартир'],[9,'этажей'],[p.height,'высота потолков'],[p.deadline||deadline,'плановый ввод по ЕИСЖС']].map(([value,label])=>'<div><strong>'+value+'</strong><span>'+label+'</span></div>').join('')+'</div>';
}
function switchTab(p,next,focus=false){
 tab=controls.some(c=>c[0]===next)?next:'overview';
 const tabs=$$('[role=tab]',detail); tabs.forEach(b=>{const sel=b.dataset.tab===tab;b.tabIndex=sel?0:-1;b.setAttribute('aria-selected',sel)});
 const panel=$('#detail-panel'); panel.setAttribute('aria-labelledby','tab-'+tab);
 if(tab==='overview') panel.innerHTML='<h3>О доме</h3><p>'+p.about+'</p>'+facts(p)+'<p>Квартир по проекту: '+p.mix.map((n,i)=>(i+1)+' комн. — '+n).join(' · ')+'.</p><p>Это общее количество квартир по типам, не список доступных к покупке.</p><a class="sub-link" href="'+origin+p.home+'" '+ext+'>Паспорт на сайте застройщика ↗</a>';
 if(tab==='plans') panel.innerHTML='<h3>Планы этажей</h3><p>Нажмите на план, чтобы открыть его крупно. В просмотрщике можно увеличивать снимок и переключать этажи.</p><div class="media-list">'+p.plans.map((label,i)=>media(p,'plan',i,label)).join('')+'</div><a class="sub-link" href="'+origin+p.plansPage+'" '+ext+'>Все планировки у застройщика ↗</a>';
 if(tab==='progress') panel.innerHTML='<h3>Фото от '+date+'</h3><p>Фотоотчёт со строительной площадки. Более ранние даты доступны в архиве застройщика.</p><div class="media-list">'+[0,1,2].map(n=>media(p,'photo',n,'Фото '+(n+1)+' из 8')).join('')+'</div><a class="sub-link" href="'+origin+p.progress+'" '+ext+'>Вся хроника строительства ↗</a>';
 if(tab==='docs') panel.innerHTML='<h3>Документы</h3><p>Для сверки дат и официальных сведений откройте исходные документы.</p><div class="docs"><a class="doc" href="'+origin+p.docs+'" '+ext+'>Документы проекта у застройщика <span aria-hidden="true">↗</span></a>'+(p.official?'<a class="doc" href="'+p.official+'" '+ext+'>Карточка и раскрытие информации на наш.дом.рф <span aria-hidden="true">↗</span></a>':'')+'</div>';
 if(focus) $('#tab-'+tab).focus();
}
function renderProject(p,next){
 if(lastProject!==p.id || detail.hidden){
  detail.innerHTML='<div class="shell detail-wrap"><div class="detail-top"><div><p class="eyebrow"><span class="index">'+p.idx+'</span> СТРОИТСЯ · '+p.address+'</p><h2 tabindex="-1">'+p.name+'</h2><p>'+p.short+'</p><a class="sub-link" href="#projects">← Все проекты</a></div>'+img(p.id+'.jpg','Визуализация ЖК '+p.name)+'</div><div class="seg project-nav" role="tablist" aria-label="Разделы проекта">'+controls.map(([id,label])=>'<button type="button" role="tab" id="tab-'+id+'" aria-controls="detail-panel" data-tab="'+id+'">'+label+'</button>').join('')+'</div><div role="tabpanel" tabindex="0" class="panel" id="detail-panel"></div></div>';
  lastProject=p.id;
 }
 detail.hidden=false; switchTab(p,next);
}
function route(scroll=true){
 const [id,part]=location.hash.slice(1).split('/');
 const p=projects.find(p=>p.id===id);
 if(!p){if(id==='projects'){detail.hidden=true;lastProject=''}return}
 renderProject(p,part||'overview');
 if(scroll){detail.scrollIntoView({block:'start'});$('h2',detail).focus({preventScroll:true})}
}
function openModal(title,content,source){
 returnFocus=source; $('#modal-title').textContent=title; $('#modal-content').innerHTML=content;
 if(!dialog.open)dialog.showModal();
 $('#close-dialog').focus();
}
function openCompare(source){
 viewer=null;
 const rows=[['Адрес',p=>p.address],['Этажей',()=>9],['Квартир',p=>p.units],['Высота потолков',p=>p.height],['Отопление',p=>p.heat],['Плановый ввод по ЕИСЖС',p=>p.deadline||deadline]];
 openModal('Сравнить проекты','<div class="comparison"><table class="compare"><thead><tr><th scope="col">Характеристика</th>'+projects.map(p=>'<th scope="col">'+p.name+'</th>').join('')+'</tr></thead><tbody>'+rows.map(([name,get])=>'<tr><th scope="row">'+name+'</th>'+projects.map(p=>'<td>'+get(p)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>',source);
}
function showViewer(p,kind,start,source){
 viewer={p,kind,i:start,max:kind==='plan'?p.plans.length:8,zoom:false};
 openModal(p.name,'<div class="viewport" tabindex="0" aria-label="Прокручиваемая область изображения"><img id="viewer-img" alt=""></div><div class="modal-controls"><button type="button" class="icon" data-step="-1" aria-label="Предыдущее изображение">‹</button><span id="viewer-count" aria-live="polite"></span><button type="button" class="button line" id="zoom">Увеличить</button><button type="button" class="icon" data-step="1" aria-label="Следующее изображение">›</button></div>',source);
 refreshViewer();
}
function refreshViewer(){
 const {p,kind,i,max,zoom}=viewer;
 const name=kind==='plan'?p.plans[i]:'Ход строительства · '+date;
 const image=$('#viewer-img'); image.src=asset(p.id+'-'+(kind==='plan'?'plan':'photo')+(i+1)+'.jpg'); image.alt=p.name+' · '+name+' · '+(i+1);
 $('#modal-title').textContent=p.name+' · '+name; $('#viewer-count').textContent=(i+1)+' / '+max;
 const wrap=$('.viewport'); wrap.classList.toggle('zoomed',zoom); wrap.classList.toggle('plan',kind==='plan');
 if(!zoom){wrap.scrollTop=0;wrap.scrollLeft=0;}
 $('#zoom').textContent=zoom?'Уменьшить':'Увеличить'; $('#zoom').setAttribute('aria-pressed',zoom);
}
function step(n){if(!viewer)return;viewer.i=(viewer.i+n+viewer.max)%viewer.max;viewer.zoom=false;refreshViewer();}
function menu(force){const btn=$('.menu'),nav=$('#nav');const v=force??!nav.classList.contains('open');nav.classList.toggle('open',v);btn.setAttribute('aria-expanded',v);}
document.addEventListener('click',e=>{
 const button=e.target.closest('button');
 if(e.target.closest('#nav a')) menu(false);
 if(e.target.closest('a[href="#projects"]')&&location.hash==='#projects'&&!detail.hidden){detail.hidden=true;lastProject='';$('#projects').scrollIntoView()}
 if(!button)return;
 const d=button.dataset;
 if(d.hero!==undefined)setHero(Number(d.hero));
 if(d.filter)setMode(d.filter);
 if(d.compare!==undefined)openCompare(button);
 if(d.tab){
  const p=projects.find(p=>p.id===lastProject); if(p){switchTab(p,d.tab,true);history.replaceState(null,'','#'+p.id+'/'+d.tab)}
 }
 if(d.plans||d.gallery){const p=projects.find(p=>p.id===(d.plans||d.gallery));if(p)showViewer(p,d.plans?'plan':'photo',Number(d.start),button)}
 if(d.step)step(Number(d.step));
 if(button.id==='zoom'&&viewer){viewer.zoom=!viewer.zoom;refreshViewer()}
 if(button.id==='close-dialog')dialog.close();
 if(button.id==='show-archive'){setMode('archive');location.hash='projects';$('#projects').scrollIntoView()}
 if(button.classList.contains('menu'))menu();
});
detail.addEventListener('keydown',e=>{
 if(e.target.getAttribute('role')!=='tab'||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
 e.preventDefault();const links=$$('[role=tab]',detail);const i=links.indexOf(e.target);const j=e.key==='Home'?0:e.key==='End'?links.length-1:(i+(e.key==='ArrowRight'?1:-1)+links.length)%links.length;links[j].click();
});
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
dialog.addEventListener('close',()=>{viewer=null;if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});returnFocus=null;});
document.addEventListener('keydown',e=>{if(dialog.open&&viewer&&!viewer.zoom&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}else if(e.key==='Escape'&&$('#nav').classList.contains('open')){menu(false);$('.menu').focus()}});
window.addEventListener('hashchange',()=>route());

