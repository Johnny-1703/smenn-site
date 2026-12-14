'use strict';
const geo=window.smennPlaces||{markers:[],near:{}},city=window.smennCity||{features:[],routes:{}};
const svg=$('.city-map'),base=$('#map-base'),pinLayer=$('#map-pins'),routeLayer=$('#map-route');
const mid={x:550,y:760,w:930,h:980}, state={...mid,kind:'all',selected:null,route:null};
const xy=([lat,lon])=>[(lon-40.950)*13200,(57.026-lat)*24200];
const pp=(latlon)=>xy(latlon).map(n=>n.toFixed(1)).join(',');
const colors={office:'#a44435',current:'#bc6c1a',archive:'#3d6682',near:'#256269'};
const NS='http://www.w3.org/2000/svg';
function sv(name,attrs={},text){
 const n=document.createElementNS(NS,name);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);
 if(text)n.textContent=text;return n;
}
function linePath(pts){return pts.map((p,i)=>(i?'L':'M')+pp(p)).join(' ')}
function marker(id){return geo.markers.find(m=>m.id===id)}
function mapData(){return geo.markers.filter(m=>state.kind==='all'||state.kind===m.type)}
function renderBase(){
 const frag=document.createDocumentFragment();
 if(city.features?.length){
  for(const [type,draw] of city.features)frag.append(sv('path',{class:type,d:draw}));
  for(const l of city.labels||[])frag.append(sv('text',{class:'map-street-label',x:l.x.toFixed(1),y:l.y.toFixed(1),transform:'rotate('+l.angle.toFixed(0)+' '+l.x.toFixed(1)+' '+l.y.toFixed(1)+')'},l.text));
  frag.append(sv('text',{class:'map-river-label',x:pp([57.0088,40.9815]).split(',')[0],y:pp([57.0088,40.9815]).split(',')[1]},'река Уводь'));
 }
 base.replaceChildren(frag);
}
function resizeView(){
 const r=svg.getBoundingClientRect();const asp=r.width/Math.max(1,r.height)||1.5;
 const unitsW=Math.max(state.w,state.h*asp),unitsH=unitsW/asp;
 svg.setAttribute('viewBox',[state.x-unitsW/2,state.y-unitsH/2,unitsW,unitsH].map(n=>n.toFixed(2)).join(' '));
 state.unitsW=unitsW;state.unitsH=unitsH;
 const scale=Math.max(.12,unitsW/Math.max(1,r.width));svg.style.setProperty('--map-scale',scale);
 Array.from(pinLayer.querySelectorAll('[data-pin-pos]')).forEach(n=>n.setAttribute('transform','translate('+n.dataset.pinPos+') scale('+scale+')'));
}
function fit(points,minimum=180){
 if(!points.length)return;
 const xs=points.map(p=>xy(p)[0]),ys=points.map(p=>xy(p)[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
 state.x=(x0+x1)/2;state.y=(y0+y1)/2;state.w=Math.max(minimum,(x1-x0)*1.30+60);state.h=Math.max(minimum,(y1-y0)*1.18+65);
 resizeView();
}
function renderSelected(){
 const m=marker(state.selected), info=$('#map-info');
 if(!m){info.innerHTML='<div><h3>Выберите дом или офис</h3><p>Можно нажать на метку или выбрать объект в списке.</p></div><div class="near-note">Метки строящихся домов указывают на площадки, а не на входы. Перетаскивайте карту мышью или используйте кнопки масштаба.</div>';return}
 const near=geo.near[m.id]||[];
 info.innerHTML='<div><h3>'+m.label+'</h3><p>'+m.address+'</p>'+(m.type==='office'?'<a class="sub-link" href="tel:+74932280035">Позвонить в офис ↗</a>':'<a class="sub-link" href="#'+m.id+'">Карточка проекта ↗</a>')+'</div><div>'+(near.length?'<p><strong>Что рядом</strong></p>'+nearHtml(m.id,state.route)+'<p class="near-note">Пешие маршруты ориентировочные, рассчитаны по данным OpenStreetMap от района дома. Входы и доступность проходов могут отличаться.</p>':m.type==='office'?'<p>Пн–пт 09:00–17:00, сб по записи.</p>':'<p>Сданный объект.</p>')+'</div>';
}
function nearHtml(id,active){
 return '<ul class="near-list">'+(geo.near[id]||[]).map(n=>{
 const r=city.routes?.[n.id];const estimate=r&&Number.isFinite(r.meters)?'≈ '+(r.minutes||Math.ceil(r.meters/66.7))+' мин · '+(r.meters>=1000?(r.meters/1000).toFixed(1).replace('.',',')+' км':Math.round(r.meters/10)*10+' м'):'Посмотреть маршрут';
 return '<li><button type="button" data-near-target="'+n.id+'" data-near-house="'+id+'" aria-pressed="'+(active===n.id)+'"><span>'+n.label+'<small>'+n.address+'</small></span><strong>'+estimate+'</strong></button></li>';
 }).join('')+'</ul>';
}
function drawPoint(m,short){
 const g=sv('g',{class:'map-point'+(state.selected===m.id||state.route===m.id?' is-active':''),tabindex:'0',role:'button','aria-label':m.label+' · '+m.address,transform:'translate('+pp(m.point)+') scale('+(state.unitsW/Math.max(1,svg.clientWidth)||1)+')','data-pin-pos':pp(m.point),'data-map-pin':m.id}),c=colors[m.type]||colors.near;
 g.append(sv('circle',{r:20,fill:'transparent'}),sv('circle',{r:14,class:'focus-ring'}),sv('circle',{r:9,fill:c,class:'pin-main'}),sv('circle',{r:2.5,fill:'#fffaf0'}));
 if(short)g.append(sv('text',{x:14,y:4},short));return g;
}
function pins(){
 const m=marker(state.selected),near=m?(geo.near[m.id]||[]):[];
 const order=[...mapData()].sort((a,b)=>Number(a.id===state.selected)-Number(b.id===state.selected));
 pinLayer.replaceChildren(...order.map(x=>drawPoint(x,(state.selected===x.id||x.type==='office'||x.id==='rubin')?x.label:(x.id==='archive-2024'||x.id==='archive-2023')?'':x.label)),...near.map(n=>drawPoint({...n,type:'near'},state.route===n.id?n.label:'')));
 const r=city.routes?.[state.route];routeLayer.replaceChildren(...(r?.points?.length?[sv('path',{d:linePath(r.points),class:'map-route'})]:[]));
}
function refresh(){
 $$('[data-map-filter]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.mapFilter===state.kind));
 $('#map-list').innerHTML=mapData().map(m=>'<button type="button" data-map-select="'+m.id+'" data-type="'+m.type+'" aria-pressed="'+(state.selected===m.id)+'"><i class="pin-dot" aria-hidden="true"></i><span><strong>'+m.label+'</strong><small>'+m.address+'</small></span></button>').join('');
 renderSelected();pins();
}
function choose(id){
 const m=marker(id);if(!m)return;
 if(state.kind!=='all'&&state.kind!==m.type)state.kind='all';
 state.selected=id;state.route=null;fit([m.point,...(geo.near[id]||[]).map(n=>n.point)],160);refresh();
}
function showNear(id,place){
 const m=marker(id),n=(geo.near[id]||[]).find(x=>x.id===place);if(!m||!n)return;
 if(state.kind!=='all'&&state.kind!==m.type)state.kind='all';
 state.selected=id;state.route=place;const r=city.routes?.[place];fit(r?.points?.length?r.points:[m.point,n.point],185);refresh();
 if(!r?.points?.length){const href='https://yandex.ru/maps/?rtext='+encodeURIComponent(m.point.join(',')+'~'+n.point.join(','))+'&rtt=pd';const p=document.createElement('p');p.className='near-note';p.innerHTML='Для этой точки нет сохранённого маршрута. <a class="sub-link" target="_blank" rel="noopener" href="'+href+'">Открыть пеший маршрут в Яндекс Картах ↗</a>';$('#map-info>div:last-child').append(p)}
}
function openMapped(id,place){
 if(place)showNear(id,place);else choose(id);
 if(location.hash!=='#map')location.hash='map';
 $('#map').scrollIntoView({block:'start'});
}
function changeZoom(f){
 const w=state.w*f,h=state.h*f;if(Math.min(w,h)<62||Math.max(w,h)>3400)return;
 state.w=w;state.h=h;resizeView();
}
function resetMap(){state.kind='all';state.selected=null;state.route=null;fit(geo.markers.map(m=>m.point),480);refresh()}
renderBase();resetMap();
if('ResizeObserver'in window)new ResizeObserver(resizeView).observe(svg);
let gesture=null;
svg.addEventListener('pointerdown',e=>{if(e.target.closest('[data-map-pin]')||e.button!==0)return;gesture={cx:e.clientX,cy:e.clientY,x:state.x,y:state.y,id:e.pointerId};if(e.pointerType!=='touch'){svg.setPointerCapture(e.pointerId);svg.classList.add('panning')}});
svg.addEventListener('pointermove',e=>{if(!gesture||gesture.id!==e.pointerId)return;const r=svg.getBoundingClientRect();const dx=e.clientX-gesture.cx,dy=e.clientY-gesture.cy;if(e.pointerType==='touch'&&Math.abs(dx)<9&&!svg.classList.contains('panning'))return;if(e.pointerType==='touch')svg.classList.add('panning');state.x=gesture.x-dx*state.unitsW/r.width;state.y=gesture.y-dy*state.unitsH/r.height;resizeView()});
for(const k of ['pointerup','pointercancel','lostpointercapture'])svg.addEventListener(k,()=>{gesture=null;svg.classList.remove('panning')});
svg.addEventListener('keydown',e=>{
 const b=e.target.closest('[data-map-pin]');
 if(b&&(e.key===' '||e.key==='Enter')){e.preventDefault();activatePin(b.dataset.mapPin);return}
 if(e.target!==svg)return;
 if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','Home'].includes(e.key))return;e.preventDefault();
 if(e.key==='Home')resetMap();else if(e.key==='+')changeZoom(.76);else if(e.key==='-')changeZoom(1.32);
 else {state.x+=e.key==='ArrowLeft'?-state.w*.10:e.key==='ArrowRight'?state.w*.10:0;state.y+=e.key==='ArrowUp'?-state.h*.10:e.key==='ArrowDown'?state.h*.10:0;resizeView()}
});
function activatePin(id){
 const p=marker(id);
 if(p){choose(id);$('[data-map-select="'+id+'"]')?.focus({preventScroll:true})}
 else if(state.selected)showNear(state.selected,id);
}

const prevRender=renderProject;
renderProject=function(p,next){
 if(next!=='near'&&lastProject===p.id&&!detail.hidden){switchTab(p,next);return;}
 prevRender(p,next==='near'?'overview':next);
 if(geo.near[p.id]?.length&&!$('#tab-near',detail)){
  const b=document.createElement('button');b.type='button';b.id='tab-near';b.setAttribute('role','tab');b.setAttribute('aria-controls','detail-panel');b.setAttribute('aria-selected','false');b.tabIndex=-1;b.dataset.section='near';b.textContent='Что рядом';$('.project-nav',detail).append(b);
 }
 if(next==='near'&&geo.near[p.id]?.length)switchTab(p,'near');
};
const prevSwitch=switchTab;
switchTab=function(p,target,focus=false){
 if(target==='near'&&geo.near[p.id]?.length){
  tab='near';const node=$('#detail-panel');node.setAttribute('aria-labelledby','tab-near');
  $$('[role=tab]',detail).forEach(b=>{const selected=b.id==='tab-near';b.tabIndex=selected?0:-1;b.setAttribute('aria-selected',selected)});
  node.innerHTML='<h3>Что рядом</h3><p>Расстояния и примерное время пешком от района дома. Нажмите на место, чтобы увидеть маршрут.</p>'+nearHtml(p.id,null)+'<div class="details-actions"><a class="button line" href="#map" data-map-target="'+p.id+'">Показать дом на карте <span>↗</span></a></div>';
  if(focus)$('#tab-near',detail)?.focus();
 }else prevSwitch(p,target,focus);
};
const kinds=[
['43.21','Электромонтажные работы'],['43.22','Сантехнические работы, отопление и кондиционирование'],['43.29','Прочие строительно-монтажные работы'],['43.31','Штукатурные работы'],['43.32','Столярные и плотничные работы'],['43.33','Устройство полов и облицовка стен'],['43.34','Малярные и стекольные работы'],['43.39','Прочие отделочные работы'],['43.91','Кровельные работы'],['43.99','Прочие специализированные строительные работы'],['43.99.1','Гидроизоляционные работы'],['49.41.2','Перевозка грузов неспециализированным автотранспортом'],['86.21','Общая врачебная практика'],['86.90.9','Прочая деятельность в области медицины'],['96.04','Физкультурно-оздоровительная деятельность']
];
function companyModal(b){
 openModal('О застройщике','<div class="modal-text"><p><strong>Общество с ограниченной ответственностью Специализированный застройщик Торгово-промышленная фирма «СМЕНН»</strong></p><p>СМЕНН строит жилые дома в Иванове. Компания зарегистрирована в 2002 году.</p><dl class="company-data">'+[
 ['Дата регистрации','11 июля 2002'],['ИНН','3702025940'],['КПП','370201001'],['ОГРН','1023700527564'],['ОКПО','59292601'],['Основной ОКВЭД','41.20 · строительство жилых и нежилых зданий'],['Директор','Александр Васильевич Оботнин'],['Юридический адрес','153027, Иваново, ул. Павла Большевикова, 27, стр. 11'],['Офис продаж','Иваново, ул. Лежневская, 119 · 3 этаж, офис 15']
 ].map(([k,v])=>'<dt>'+k+'</dt><dd>'+v+'</dd>').join('')+'</dl><details class="company-more"><summary>Дополнительные ОКВЭД · 15</summary><ul>'+kinds.map(([k,v])=>'<li><strong>'+k+'</strong> · '+v+'</li>').join('')+'</ul></details></div>',b);
}
document.addEventListener('click',e=>{
 const top=e.target.closest('a[href="#top"]');
 if(top){e.preventDefault();menu(false);if(location.hash!=='#top')history.replaceState(null,'','#top');document.querySelector('.top .brand')?.focus({preventScroll:true});window.scrollTo({top:0,left:0,behavior:'instant'});return;}
 const co=e.target.closest('button[data-company]');if(co){e.stopImmediatePropagation();companyModal(co);return}
 const a=e.target.closest('[data-map-target]');if(a){e.preventDefault();openMapped(a.dataset.mapTarget);return;}
 const pin=e.target.closest('[data-map-pin]');if(pin){activatePin(pin.dataset.mapPin);return;}
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.mapFilter){state.kind=d.mapFilter;state.selected=null;state.route=null;fit(mapData().map(m=>m.point),180);refresh();b.focus()}
 if(d.mapSelect){choose(d.mapSelect);$('[data-map-select="'+d.mapSelect+'"]')?.focus({preventScroll:true})}
 if(d.nearTarget){
  if(b.closest('#map')){showNear(d.nearHouse,d.nearTarget);$('#map-info [data-near-target="'+d.nearTarget+'"]')?.focus({preventScroll:true});}
  else {openMapped(d.nearHouse,d.nearTarget);$('#map-info [data-near-target="'+d.nearTarget+'"]')?.focus({preventScroll:true});}
 }
 if(d.mapTouch!==undefined){const on=svg.classList.toggle('touch-pan');b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',on?'Выключить перемещение карты касанием':'Разрешить перемещение карты касанием');}
 if(d.mapZoom==='reset')resetMap();else if(d.mapZoom==='in')changeZoom(.75);else if(d.mapZoom==='out')changeZoom(1.33);
},true);
if(location.hash.endsWith('/near'))route();
