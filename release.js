'use strict';
const officialHouses={
 rubin:{id:70543,number:'37-000377'},
 yantar:{id:66670,number:'37-000363'}
};
const officialCard=id=>'https://наш.дом.рф/сервисы/каталог-новостроек/объект/'+id;
const handover=window.smennHandover||{};
const archivesState=window.smennArchivesState||{};
const specData={
 rubin:{label:'Особенности проекта',spec:[
  ['Потолки','3 м на 3–9 этажах'],
  ['Плановая передача квартир','28 мая 2029 · по декларации от 06.10.2026'],
  ['Банк эскроу','Сбербанк'],
  ['Отопление','Индивидуальное газовое'],
  ['Хранение','Кладовые запроектированы в цоколе'],
  ['Двор','Закрытая территория, детская площадка и стоянка по проекту']
 ]},
 yantar:{label:'Особенности проекта',spec:[
  ['Подъезды','Один подъезд с грузопассажирским лифтом'],
  ['Плановая передача квартир','1 июня 2028 · по декларации от 06.10.2026'],
  ['Банк эскроу','Сбербанк'],
  ['Отопление','Крышная газовая котельная'],
  ['Кладовые','Запроектированы в подвальном этаже'],
  ['Конструкция','Кирпичные стены, минераловатный утеплитель и наружная отделка']
 ]},
 'archive-2023':{label:'Характеристики дома',spec:[
  ['Квартиры','186'],
  ['Этажи','14 надземных и 1 подземный'],
  ['Потолки','2,7 м на 2–13 этажах; 3 м на 1-м и 14-м'],
  ['Отопление','Крышная газовая котельная'],
  ['Парковка','88 придомовых мест по описанию проекта'],
  ['Подъезды и лифты','3 секции, 6 лифтов'],
  ['Разрешение на ввод','25.04.2023 · № 37-24-18-2023']
 ]},
 'archive-2024':{label:'Характеристики дома',spec:[
  ['Квартиры','123'],
  ['Этажи','9 этажей с квартирами; 11 всего, включая 1 подземный'],
  ['Потолки','2,7 м'],
  ['Отопление','Крышная газовая котельная'],
  ['Парковка','39 придомовых мест по описанию проекта'],
  ['Подъезды и лифты','3 секции, 3 грузопассажирских лифта'],
  ['Разрешение на ввод','20.12.2024 · № 37-24-51-2024'],
  ['Застройщик дома','ООО СЗ «СМЕН»']
 ]},
 'archive-2020':{label:'Характеристики дома',spec:[
  ['Квартиры','100'],
  ['Этажи','14 надземных и 1 подземный'],
  ['Потолки','2,8 м'],
  ['Отопление','Центральное, с поквартирными счётчиками'],
  ['Площади квартир по проекту','24–137 м²'],
  ['Подъезд и лифты','Один подъезд, 2 грузопассажирских лифта'],
  ['Разрешение на ввод','28.10.2020 · № 37-RU37302000-0039-2020']
 ]},
 'archive-2016':{label:'Характеристики дома',spec:[
  ['Адрес','ул. Зелёная, 39, корп. 2'],
  ['Год реализации','2016 по данным портфолио СМЕНН'],
  ['Тип объекта','Клубный дом с жилыми и коммерческими помещениями'],
  ['Коммерческие помещения','На первом и цокольном этажах'],
  ['Территория','Огороженная придомовая территория']
 ]}
};
const club=byId('archive-2016');
if(club)club.about='Клубный дом на Зелёной с огороженной территорией и коммерческими помещениями. В портфолио СМЕНН корпус 2 относится к 2016 году.';
const baseOverview=overview;
overview=function(p){
 const s=specData[p.id],markup=baseOverview(p);
 if(!s)return markup;
 const data='<details class="house-specs" open><summary>'+s.label+'</summary><dl>'+s.spec.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl></details>';
 return markup.includes('<div class="details-actions">')?markup.replace('<div class="details-actions">',data+'<div class="details-actions">'):markup+data;
};
const baseDocPanel=docPanel;
docPanel=function(p){
 if(!officialHouses[p.id])return baseDocPanel(p);
 const source=officialHouses[p.id],current=handover[p.id];
 const note=current?.file?'Локальная копия декларации: '+current.date+'. Дальнейшие редакции проверяйте в ЕИСЖС.':'Полную редакцию декларации '+source.number+' проверяйте в официальной карточке дома. Архивные документы ниже помечены отдельно.';
 return '<h3>Документы</h3><p>'+note+'</p><div class="docs">'+(current?.file?'<a class="doc" href="'+asset(current.file)+'" '+ext+'><span>Проектная декларация '+source.number+'<br><small class="archive-meta">Редакция от '+current.date+' · копия из ЕИСЖС</small></span><span class="doc-format">PDF ↗</span></a>':'')+'<a class="doc" href="'+officialCard(source.id)+'" '+ext+'><span>Карточка дома в ЕИСЖС<br><small class="archive-meta">Проектная декларация '+source.number+', разрешения и обновления</small></span><span class="doc-format">наш.дом.рф ↗</span></a>'+getDocs(p).map(docLink).join('')+'</div>';
};
const beforeProgress=progressPanel;
let userYear={};
progressPanel=function(p){
 if(!p.year)return beforeProgress(p);
 const list=getAlbums(p);
 if(!list.length)return beforeProgress(p);
 const years=Array.from(new Set(list.map(a=>a.date.slice(0,4))));
 const chosen=years.includes(userYear[p.id])?userYear[p.id]:years[0];
 const subset=list.filter(a=>a.date.startsWith(chosen));
 const a=subset.find(a=>a.date===selectedDate[p.id])||subset[0];
 const key=register(p.id+'-album','photo',p.name,a.files.map((file,i)=>({file,caption:niceDate(a.date)+' · фото '+(i+1)})));
 const archiveNote=archivesState[p.id]?.sourceCount&&archivesState[p.id].sourceCount>list.length?'<p class="panel-note">В локальной копии '+list.length+' из '+archivesState[p.id].sourceCount+' фотоотчётов. Остальные файлы не были доступны при переносе.</p>':'';
 const partial=a.note||(a.onlyPreview?'Для этой даты сохранена обложка фотоотчёта.':a.complete===false?'Для этой даты сохранена доступная часть фотоотчёта.':'');
 return '<h3>Архив строительства</h3><p>Фотоотчёты за время строительства дома. Выберите год и дату.</p>'+archiveNote+'<div class="archive-year seg" aria-label="Год фотоотчёта">'+years.map(y=>'<button type="button" data-archive-year="'+y+'" aria-pressed="'+(y===chosen)+'">'+y+'</button>').join('')+'</div><div class="timeline" aria-label="Даты фотоотчётов">'+subset.map(x=>'<button data-date="'+x.date+'" aria-pressed="'+(x.date===a.date)+'">'+niceDate(x.date)+'</button>').join('')+'</div>'+(partial?'<p>'+partial+'</p>':'')+'<div class="details-actions"><button class="button gold" data-open-media="'+key+'">Смотреть фото · '+a.files.length+' <span>⤢</span></button></div><div class="media-list">'+a.files.slice(0,6).map((f,i)=>mediaBtn(f,'Фото '+(i+1),key,i)).join('')+'</div>';
};
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-archive-year]');if(!b)return;
 const p=byId(lastProject);if(!p?.year)return;
 userYear[p.id]=b.dataset.archiveYear;switchTab(p,'progress');$('[data-archive-year="'+b.dataset.archiveYear+'"]')?.focus();
});
if(location.hash)route(false);
