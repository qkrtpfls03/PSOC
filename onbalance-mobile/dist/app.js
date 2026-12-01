// shortcut: 사전 작성된 가상 식사 구성만 평가, 실제 식사 입력 도입 시 섭취량과 임상 검토 필요.
const meals={
 pork:{name:'제육볶음 정식',original:'흰쌀밥 · 돼지고기 제육볶음 · 소량의 양배추 · 김치 · 물',improved:'현미밥 · 제육 일부 대신 두부 · 쌈 채소 추가 · 물',advice:'밥은 현미밥으로. 찌개는 건더기 위주로.',choices:['현미밥으로 바꾸기','찌개 국물은 적게 먹기'],status:['good','warn','warn','good','warn','warn','good','warn'],notes:['나물·김치 포함','흰쌀밥 · 통곡물 없음','확인 안됨','순두부찌개에 두부 포함','확인 안됨','제육볶음은 붉은 육류','확인 안됨','약 2,400mg · 제육 + 찌개']}
};
const categories=[['채소','❋','다양한 채소 더하기'],['통곡물','▥','정제 곡물 대신 통곡물'],['과일','◒','하루 식사에 과일 포함'],['콩·견과류','◉','콩류와 무염 견과류 더하기'],['저지방 유제품','▤','저지방·무지방 선택'],['붉은 육류·가공육','◇','섭취를 줄이는 방향'],['가당 음료','◌','물·무가당 음료 선택'],['나트륨','≈','나트륨 섭취 줄이기']];
const labels={good:'맞음',warn:'보완 필요',unknown:'정보 부족'};
const byId=id=>document.getElementById(id);
const scenario='loss';

// ===== 실제 AI 분석 (dearrin 서버) =====
// 사진을 올리면 dearrin 서버(Google Apps Script → Gemini)가 DASH 8항목 · 음식 위치 · 다음 끼니를 분석해요.
// 연결이 안 되면 기존 예시(제육볶음 정식) 화면을 그대로 보여 줘요.
const API_URL='https://script.google.com/macros/s/AKfycbwSz7XxPhEItpXJJJaUBmO0uIyQpeDpvEbeF9qqC3zb6GivKJZAcETWl6BSwNDWxLrS/exec';
function readStore(key){try{return JSON.parse(sessionStorage.getItem(key)||'null')}catch(e){return null}}
function writeStore(key,value){try{sessionStorage.setItem(key,JSON.stringify(value))}catch(e){}}
const qs=sel=>document.querySelector?document.querySelector(sel):null;
function esc(text){return String(text==null?'':text).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c])}
const live=readStore('ob_result');
const liveOk=!!(live&&!live.error&&Array.isArray(live.dash));
let livePhoto=null;try{livePhoto=sessionStorage.getItem('ob_photo')}catch(e){}
if(typeof livePhoto!=='string'||livePhoto.indexOf('data:image/')!==0)livePhoto=null;
if(liveOk){   // AI 결과로 오늘 끼니의 판정을 바꿔요 (확인 → 맞음, 바꿔보기 → 보완 필요, 그 외 → 정보 부족)
 const rows=categories.map(([title])=>live.dash.find(x=>x&&x.group===title)||{});
 meals.pork.name=String(live.name||'오늘의 식사').slice(0,30);
 meals.pork.status=rows.map(r=>r.state==='확인'?'good':r.state==='바꿔보기'?'warn':'unknown');
 meals.pork.notes=rows.map(r=>String(r.evidence||'사진에서 확인하기 어려워요').slice(0,60));
}
function shrinkPhoto(file,max,quality,done,fail){   // 긴 변 max px의 JPEG로 줄여요
 const reader=new FileReader();
 reader.onload=()=>{const img=new Image();img.onload=()=>{const r=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*r);c.height=Math.round(img.height*r);c.getContext('2d').drawImage(img,0,0,c.width,c.height);done(c.toDataURL('image/jpeg',quality))};img.onerror=fail;img.src=reader.result};
 reader.onerror=fail;reader.readAsDataURL(file);
}
function mark(selector,attribute,value){document.querySelectorAll(selector).forEach(b=>{const active=b.dataset[attribute]===value;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active))})}
const photoInput=byId('meal-photo');
if(photoInput){
 const preview=byId('photo-preview'),placeholder=byId('upload-placeholder'),status=byId('upload-status'),analyze=byId('analyze');
 let pendingUrl=null;
 photoInput.addEventListener('change',()=>{
  const file=photoInput.files[0];if(!file)return;
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)){status.textContent='JPG, PNG, WebP 사진을 선택해 주세요.';return}
  if(file.size>10*1024*1024){status.textContent='10MB 이하의 사진을 선택해 주세요.';return}
  if(pendingUrl)URL.revokeObjectURL(pendingUrl);
  pendingUrl=URL.createObjectURL(file);analyze.disabled=true;
  preview.onload=()=>{URL.revokeObjectURL(pendingUrl);pendingUrl=null;preview.hidden=false;placeholder.hidden=true;analyze.disabled=false;status.textContent=''};
  preview.onerror=()=>{URL.revokeObjectURL(pendingUrl);pendingUrl=null;preview.hidden=true;placeholder.hidden=false;status.textContent='사진을 읽을 수 없어요. 다른 사진을 선택해 주세요.'};
  preview.src=pendingUrl;
 });
 analyze.addEventListener('click',()=>{
  if(analyze.disabled)return;
  const file=photoInput.files&&photoInput.files[0];
  if(!file||!window.FileReader){location.href='loading.html';return}
  analyze.disabled=true;status.textContent='사진을 준비하고 있어요…';
  shrinkPhoto(file,1024,0.8,photo=>{try{sessionStorage.removeItem('ob_result');sessionStorage.setItem('ob_photo',photo)}catch(e){}location.href='loading.html'},()=>{analyze.disabled=false;status.textContent='사진을 읽을 수 없어요. 다른 사진을 선택해 주세요.'});
 });
}
if(document.body.dataset.page==='loading'){
 if(livePhoto&&window.fetch){   // 내 사진을 보여 주면서 실제 AI 분석을 기다려요 (최소 2.5초)
  const img=qs('.loading-photo img');if(img){img.src=livePhoto;img.alt='분석 중인 내 식사 사진'}
  const started=Date.now(),next=()=>setTimeout(()=>location.replace('analysis.html'),Math.max(0,2500-(Date.now()-started)));
  fetch(API_URL,{method:'POST',body:JSON.stringify({action:'analyze',text:'',mime:'image/jpeg',image:livePhoto.split(',')[1]})})
   .then(r=>r.json()).then(res=>{writeStore('ob_result',res&&!res.error?res:{error:(res&&res.error)||'분석에 실패했어요.'});next()})
   .catch(()=>{writeStore('ob_result',{error:'AI 연결에 실패했어요.'});next()});
 } else setTimeout(()=>location.replace('analysis.html'),5000);
}
if(byId('lunch-analysis')){
 byId('lunch-analysis').innerHTML=`<div class="dash-table" role="table" aria-label="DASH 8개 구성 기준별 식사 분석"><div class="dash-head" role="row"><span role="columnheader">DASH 항목</span><span role="columnheader">현재 식사</span><span role="columnheader">판정</span></div>${categories.map(([title,icon,rule],i)=>`<div class="dash-row ${meals.pork.status[i]}" role="row"><strong role="cell">${title}</strong><span role="cell">${meals.pork.notes[i]}</span><span class="dash-verdict" role="cell">${meals.pork.status[i]==='good'?'✓':meals.pork.status[i]==='warn'?'!':'?'} ${labels[meals.pork.status[i]]}</span></div>`).join('')}<p class="sodium-basis">제육 200g 약 1,052mg + 찌개 400g 약 1,351mg 가정<br>김치 제외 · 실측 아님 · <a href="https://www.foodsafetykorea.go.kr/upload/20150824/20150824011539_1440389739434.pdf" target="_blank" rel="noopener">식약처 외식 영양성분 자료집</a></p></div>`;
}
if(byId('lunch-analysis')&&(liveOk||(live&&live.error))){   // 분석 화면: 내 사진 · AI가 찾은 음식 위치 · AI 판정
 const heading=qs('.flow-heading h1'),photo=qs('.detected-photo'),basis=qs('.sodium-basis');
 if(!liveOk){
  byId('lunch-analysis').insertAdjacentHTML('afterbegin','<p class="live-note">'+esc(live.error||'분석하지 못했어요.')+' 아래는 예시 식사(제육볶음 정식) 분석이에요.</p>');
 } else {
  if(heading)heading.innerHTML='한 끼를 살펴봤어요.<br><small class="live-name">'+esc(meals.pork.name)+(live.score!=null?' · '+esc(live.score)+'점':'')+'</small>';
  if(photo&&livePhoto){
   const img=photo.querySelector('img');img.src=livePhoto;img.alt='AI가 음식 위치를 표시한 내 식사 사진';
   photo.querySelectorAll('.food-region').forEach(el=>el.remove());
   (Array.isArray(live.foodBoxes)?live.foodBoxes:[]).forEach((item,i)=>{
    const b=item&&item.box;if(!item||!item.name||!Array.isArray(b)||b.length!==4||!b.every(x=>Number.isFinite(x)&&x>=0&&x<=1000)||b[2]<=b[0]||b[3]<=b[1])return;
    const box=document.createElement('div');box.className='food-region';box.style.cssText='top:'+b[0]/10+'%;left:'+b[1]/10+'%;height:'+(b[2]-b[0])/10+'%;width:'+(b[3]-b[1])/10+'%;animation-delay:'+(0.8+i*0.15)+'s';
    const tag=document.createElement('span');tag.textContent=String(item.name).slice(0,20);box.appendChild(tag);photo.appendChild(box);
   });
  }
  if(basis)basis.innerHTML='AI가 사진으로 추정한 결과예요 · 실측 아님'+(live.portion?'<br>양: '+esc(live.portion):'')+(live.portion_note?'<br>'+esc(live.portion_note):'');
 }
}
if(document.body.dataset.page==='choices'&&liveOk){   // 보완점 화면: AI가 제안한 다음 끼니
 const heading=qs('.flow-heading h1'),card=qs('.rice-evidence');
 const tip=live.tips&&live.tips[0]&&live.tips[0].title,text=String(live.nextMeal||(live.tips&&live.tips[0]&&live.tips[0].desc)||'');
 if(heading&&tip)heading.innerHTML='다음 끼니는,<br>'+esc(tip)+'.';
 if(card&&text){
  const grain=/현미|통곡|잡곡|백미|흰쌀|흰밥/.test(text+(tip||''));
  const source=grain?card.querySelector('.study-source').outerHTML:'<div class="study-source"><span>근거: DASH 식사 패턴 · 국제 PCOS 가이드라인</span><a href="https://www.nhlbi.nih.gov/health/dash-eating-plan" target="_blank" rel="noopener">NHLBI DASH Eating Plan</a></div>';
  card.innerHTML='<p class="rice-estimate live-next">'+esc(text)+(live.next_portion?'<br><br><span class="live-portion">'+esc(live.next_portion)+'</span>':'')+'</p>'+source;
 }
}
function renderScenario(){const stable=scenario==='stable';mark('[data-scenario]','scenario',scenario);if(byId('weight')){byId('weight').innerHTML=(stable?'0.0':'−2.3')+'<span>kg</span>';byId('weight-path').setAttribute('d',stable?'M0 25 Q30 20 50 25 T100 24 T150 25 T200 25':'M0 6L50 20L100 14.5L150 31.5L200 45')}}


renderScenario();

if(byId('calendar-grid')){
 const today=new Date(),year=today.getFullYear(),month=today.getMonth(),day=today.getDate();
 byId('calendar-month').textContent=`${year}. ${String(month+1).padStart(2,'0')}`;
 const todayPassed=meals.pork.status.filter(status=>status==='good').length;
 const entryDetails=[
  {failed:[1,7],tip:'찌개는 국물보다 건더기 위주로 먹어봐요.'},
  {failed:[1,4,7],tip:'다음 끼니에 무가당 저지방 우유나 요거트를 곁들여요.'},
  {failed:[0,1,2,4,7],tip:'다음 끼니에는 채소 한 접시를 더해요.'},
  {failed:[1,2,5,7],tip:'고기 일부를 두부로 바꿔봐요.'},
  {failed:meals.pork.status.flatMap((s,i)=>s==='good'?[]:[i]),tip:liveOk&&live.nextMeal?String(live.nextMeal):'다음 끼니에는 백미밥 대신 현미밥을 선택해요.'}
 ];
 const missing=['채소 보완 필요','정제 곡물 포함','과일 확인 안됨','콩·견과류 확인 안됨','저지방 유제품 확인 안됨','붉은 육류 포함','가당 음료 확인 필요','양념·국물 조절 필요'];
 let entryIndex=0;
 function mealEntry(name,passed,extra=''){
  const index=entryIndex++,detail=entryDetails[index];
  return `<div class="meal-entry ${extra}"><button class="detail-trigger" type="button" aria-label="${name}, 8개 중 ${passed}개 기준 통과. 보완점 보기" aria-expanded="false"></button><span class="entry-label">${name}</span><strong>${passed}<span> / 8개 통과</span></strong><p>${passed>=5?'잘하고 있어요!':'조금 더 힘내요.'}</p><div class="meal-detail hover-detail" role="region" aria-label="${name} 보완 기준"><button class="close-detail" type="button" aria-label="상세 닫기">×</button><div><h3>${name} · 보완이 필요한 기준</h3><table><thead><tr><th>기준</th><th>이번 기록</th></tr></thead><tbody>${detail.failed.map(i=>`<tr><td>${categories[i][0]}</td><td>${index===4?meals.pork.notes[i]:missing[i]}</td></tr>`).join('')}</tbody></table></div><aside><span>다음 끼니의 한 가지</span><p>${detail.tip}</p></aside></div></div>`;
 }
 const cards=Array.from({length:4},(_,i)=>{
  const date=new Date(year,month,day+i-2),isToday=i===2;
  const content=i===0?mealEntry('점심',6)+mealEntry('저녁',5):i===1?mealEntry('점심',3)+mealEntry('저녁',4):isToday?'<div class="today-placeholder" aria-hidden="true">＋</div>'+mealEntry('점심',todayPassed,'today-entry'):'<div class="tomorrow-entry"><span>＋</span><p>내일의 한 끼를<br>기다리고 있어요.</p></div>';
  return `<article style="--day-index:${i}" class="day-card ${isToday?'today-card':''} ${i===3?'tomorrow-card':''}" ${isToday?'aria-current="date"':''}><div class="day-card-heading"><span>${['일','월','화','수','목','금','토'][date.getDay()]}</span><strong>${date.getDate()}</strong><span class="relative-day">${['그저께','어제','오늘','내일'][i]}</span></div><div class="day-entries">${content}</div></article>`;
 });
 byId('calendar-grid').innerHTML=`<div class="day-strip" aria-label="지난 이틀과 오늘, 내일의 끼니 기록">${cards.join('')}</div>`;
 function finishRecord(){byId('calendar-grid').classList.add('record-saved');byId('record-count').textContent='5';byId('calendar-status').textContent='오늘의 한 끼가 채워졌어요.'}
 if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)finishRecord();
 else{setTimeout(()=>byId('calendar-grid').classList.add('record-arriving'),650);setTimeout(finishRecord,2300)}
}

const detailCards=[...document.querySelectorAll('.meal-entry, .stats>article')];
function closeDetails(){detailCards.forEach(card=>{card.classList.remove('detail-open');card.querySelector('.detail-trigger').setAttribute('aria-expanded','false')})}
detailCards.forEach(card=>{
 const trigger=card.querySelector('.detail-trigger');
 function toggle(){const open=card.classList.contains('detail-open');closeDetails();if(!open){card.classList.add('detail-open');trigger.setAttribute('aria-expanded','true')}}
 card.addEventListener('click',event=>{if(event.target.closest('.close-detail')){closeDetails();return}if(!event.target.closest('.hover-detail'))toggle()});
 card.addEventListener('keydown',event=>{if(event.key==='Escape')closeDetails()});
});

// shortcut: 390×844 앱 시안에 맞춘 휴대폰 프레임, 네이티브 앱 전환 시 기기별 대응 필요.
function fitCanvas(){document.documentElement.style.setProperty('--phone-scale',Math.min(1,(window.innerWidth-24)/414,(window.innerHeight-24)/868))}
window.addEventListener('resize',fitCanvas);
fitCanvas();
