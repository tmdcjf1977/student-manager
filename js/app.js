
// app.js — 화면 전용: 입력 수집과 표시만. 계산·판정·검증·파싱은 core.js에서 가져온다.
import {SUBJECTS,NOTE_CATS,validateStudent,validateScore,average,trend,rate,totalScore,parseRoster,markDuplicates,gradeAnswers,rankRows,examStats,toCSV} from './core.js';
const KEY='student-manager-v2';
let db=JSON.parse(localStorage.getItem(KEY)||'null')||JSON.parse(localStorage.getItem('student-manager-v1')||'null')||{};
db={classes:[],students:[],scores:[],attend:[],homework:[],notes:[],exams:[],gradings:[],...db};
let tab='students',selClass='',search='',attDate=new Date().toISOString().slice(0,10),detailId=null,selExam='',noteFilter='';
const view=document.getElementById('view');
const save=()=>localStorage.setItem(KEY,JSON.stringify(db));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const nameOf=id=>db.students.find(s=>s.id===id)?.name||'(삭제됨)';
const classNames=()=>[...new Set([...db.classes,...db.students.map(s=>s.className)])].filter(Boolean);
const fmt=n=>n==null?'-':(Math.round(n*10)/10);
function download(name,content,type='text/csv;charset=utf-8'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+content],{type}));a.download=name;a.click();}
function studentOptions(sel=''){return db.students.map(s=>`<option value="${s.id}" ${s.id===sel?'selected':''}>${esc(s.name)} (${esc(s.className)})</option>`).join('')}
function classOptions(sel=''){return classNames().map(c=>`<option ${c===sel?'selected':''}>${esc(c)}</option>`).join('')}

function render(){
  document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.tab===tab));
  ({students:renderStudents,scores:renderScores,attend:renderAttend,notes:renderNotes,photo:renderPhoto}[tab]||renderStudents)();
}
function renderStudents(){
  if(detailId)return renderDetail();
  const list=db.students.filter(s=>(!selClass||s.className===selClass)&&(!search||s.name.includes(search)));
  view.innerHTML=`
  <section class="card"><h2>반 관리</h2><form id="fc"><div class="row"><input name="cls" placeholder="새 반 이름 (예: 2영재A)"><button class="primary">반 추가</button></div></form>
  <div class="row" style="margin-top:8px"><select id="selClass"><option value="">전체 반</option>${classOptions(selClass)}</select>
  <input id="search" placeholder="이름 검색" value="${esc(search)}"></div></section>
  <section class="card"><h2>${selClass?esc(selClass)+'에 ':''}명단 붙여넣기 일괄 등록</h2>
  <form id="fp"><select name="className">${classOptions(selClass)}</select>
  <textarea name="text" rows="5" placeholder="한 줄에 한 명, 엑셀 표 복사, 1. 이름, 쉼표 나열 모두 가능"></textarea>
  <button class="primary">미리보기</button><div id="preview"></div></form></section>
  <section class="card"><h2>학생 추가</h2><form id="f">
    <div class="row"><input name="name" placeholder="이름" required><select name="className">${classOptions(selClass)}</select></div>
    <div class="row"><input name="school" placeholder="학교"><input name="grade" placeholder="학년 (예: 중2)"></div>
    <button class="primary">추가</button></form></section>
  <section class="card"><h2>명단 <span class="badge">${list.length}명</span></h2>
  <button id="csvBtn">명단 CSV 내보내기</button>
  <table><tr><th>이름</th><th>반</th><th>학교·학년</th><th></th></tr>
  ${list.map(s=>`<tr><td><button class="link" data-detail="${s.id}">${esc(s.name)}</button></td><td>${esc(s.className)}</td>
  <td class="muted">${esc(s.school)} ${esc(s.grade)}</td><td><button class="del" data-del="${s.id}">삭제</button></td></tr>`).join('')||'<tr><td class="muted">학생이 없습니다.</td></tr>'}
  </table></section>`;
  view.querySelector('#fc').onsubmit=e=>{e.preventDefault();const c=new FormData(e.target).get('cls').trim();if(c&&!db.classes.includes(c))db.classes.push(c);selClass=c;save();render();};
  view.querySelector('#selClass').onchange=e=>{selClass=e.target.value;render();};
  view.querySelector('#search').oninput=e=>{search=e.target.value;const v=e.target.value;render();const el=view.querySelector('#search');el.focus();el.setSelectionRange(v.length,v.length);};
  view.querySelector('#fp').onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));
    if(!d.className)return alert('반을 먼저 만들어주세요.');
    const parsed=markDuplicates(parseRoster(d.text),db.students,d.className);
    const box=view.querySelector('#preview');
    box.innerHTML=`<table>${parsed.map(p=>`<tr><td>${esc(p.name)}</td><td class="muted">${esc(p.school)} ${esc(p.grade)}</td><td>${p.dup?'<span class="badge">중복</span>':''}</td></tr>`).join('')}</table>
    <button type="button" class="primary" id="bulkAdd">${parsed.filter(p=>!p.dup).length}명 한 번에 추가</button>`;
    box.querySelector('#bulkAdd').onclick=()=>{parsed.filter(p=>!p.dup).forEach(p=>db.students.push({id:uid(),name:p.name,className:d.className,school:p.school,grade:p.grade}));save();render();};};
  view.querySelector('#f').onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));
    const err=validateStudent(d);if(err)return alert(err);db.students.push({id:uid(),...d});save();render();};
  view.querySelector('#csvBtn').onclick=()=>download('명단.csv',toCSV([['이름','반','학교','학년'],...list.map(s=>[s.name,s.className,s.school,s.grade])]));
  view.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{if(confirm('삭제할까요?')){db.students=db.students.filter(s=>s.id!==b.dataset.del);save();render();}});
  view.querySelectorAll('[data-detail]').forEach(b=>b.onclick=()=>{detailId=b.dataset.detail;render();});
}
function renderDetail(){
  const s=db.students.find(x=>x.id===detailId);if(!s){detailId=null;return renderStudents();}
  const rows=db.scores.filter(x=>x.studentId===s.id).sort((a,b)=>a.date.localeCompare(b.date));
  const totals=rows.map(r=>({date:r.date,total:totalScore(r)}));const t=trend(totals);
  const maxT=Math.max(600,...totals.map(x=>x.total));
  view.innerHTML=`<section class="card"><button id="back">← 명단으로</button>
  <h2>${esc(s.name)} <span class="muted">${esc(s.className)} · ${esc(s.school)} ${esc(s.grade)}</span></h2>
  <p class="muted">평균 총점 ${fmt(average(totals.map(x=>x.total)))} / 600${t!==null?` · 처음 대비 ${t>=0?'+':''}${t}점`:''}
  · 출석률 ${fmt(rate(db.attend.filter(r=>r.studentId===s.id),'출석'))}% · 과제 완료율 ${fmt(rate(db.homework.filter(r=>r.studentId===s.id),'완료'))}%</p>
  <div class="chart">${totals.map(x=>`<div class="bar" style="height:${x.total/maxT*100}%" title="${esc(x.date)} ${x.total}점"></div>`).join('')}</div>
  <table><tr><th>날짜</th><th>시험</th>${SUBJECTS.map(k=>`<th>${k}</th>`).join('')}<th>총점</th></tr>
  ${rows.map(r=>`<tr><td>${esc(r.date)}</td><td>${esc(r.exam)}</td>${SUBJECTS.map(k=>`<td>${esc(r[k]??'')}</td>`).join('')}<td><b>${totalScore(r)}</b></td></tr>`).join('')}</table></section>
  <section class="card"><h2>최근 출결·과제</h2>
  ${[...db.attend.map(r=>({...r,kind:'출결'})),...db.homework.map(r=>({...r,kind:'과제'}))].filter(r=>r.studentId===s.id)
    .sort((a,b)=>b.date.localeCompare(a.date)).slice(0,10).map(r=>`<p>${esc(r.date)} · ${r.kind} ${esc(r.title||'')} <b>${esc(r.status)}</b></p>`).join('')||'<p class="muted">기록이 없습니다.</p>'}</section>
  <section class="card"><h2>상담 메모</h2>
  ${db.notes.filter(n=>n.studentId===s.id).sort((a,b)=>b.date.localeCompare(a.date)).map(n=>`<p><span class="badge">${esc(n.cat||'기타')}</span> ${esc(n.date)} ${esc(n.text)}</p>`).join('')||'<p class="muted">메모가 없습니다.</p>'}</section>
  <section class="card"><h2>정보 수정</h2><form id="fe">
    <div class="row"><input name="name" value="${esc(s.name)}"><select name="className">${classOptions(s.className)}</select></div>
    <div class="row"><input name="school" value="${esc(s.school)}"><input name="grade" value="${esc(s.grade)}"></div>
    <button class="primary">저장</button></form></section>`;
  view.querySelector('#back').onclick=()=>{detailId=null;render();};
  view.querySelector('#fe').onsubmit=e=>{e.preventDefault();Object.assign(s,Object.fromEntries(new FormData(e.target)));save();render();};
}
function renderScores(){
  const examNames=[...new Set(db.scores.map(r=>r.exam).filter(Boolean))];
  view.innerHTML=`
  <section class="card"><h2>시험별 반 전체 점수 일괄 입력</h2><form id="fb">
    <div class="row"><input name="exam" placeholder="시험명" required><input name="date" type="date" required></div>
    <select name="className">${classOptions(selClass)}</select>
    <div id="bulkRows"></div><button class="primary">일괄 저장</button></form></section>
  <section class="card"><h2>개인 성적 입력</h2><form id="f">
    <div class="row"><select name="studentId">${studentOptions()}</select><input name="date" type="date" required></div>
    <input name="exam" placeholder="시험명">
    <div class="row">${SUBJECTS.map(k=>`<input name="${k}" type="number" min="0" max="100" placeholder="${k}">`).join('')}</div>
    <button class="primary">저장</button></form></section>
  ${examNames.map(ex=>{const rows=db.scores.filter(r=>r.exam===ex);
    const ranked=rankRows(rows.map(r=>({studentId:r.studentId,score:totalScore(r),row:r})));
    const st=examStats(ranked);
    return `<section class="card"><h2>${esc(ex)} <span class="muted">평균 ${fmt(st.avg)} · 최고 ${st.max} · 최저 ${st.min} · ${st.count}명</span></h2>
    <button data-xlsx="${esc(ex)}">엑셀 내보내기</button>
    <table><tr><th>등수</th><th>학생</th>${SUBJECTS.map(k=>`<th>${k}</th>`).join('')}<th>총점</th></tr>
    ${ranked.map(r=>`<tr><td>${r.rank}</td><td>${esc(nameOf(r.studentId))}</td>${SUBJECTS.map(k=>`<td>${esc(r.row[k]??'')}</td>`).join('')}<td><b>${r.score}</b></td></tr>`).join('')}
    </table></section>`}).join('')||'<section class="card muted">성적 기록이 없습니다.</section>'}`;
  const drawBulk=cls=>{view.querySelector('#bulkRows').innerHTML=db.students.filter(s=>s.className===cls)
    .map(s=>`<div class="row"><span>${esc(s.name)}</span><span class="row">${SUBJECTS.map(k=>`<input type="number" min="0" max="100" placeholder="${k}" data-sid="${s.id}" data-sub="${k}">`).join('')}</span></div>`).join('')||'<p class="muted">이 반에 학생이 없습니다.</p>';};
  const clsSel=view.querySelector('#fb select[name=className]');drawBulk(clsSel.value);
  clsSel.onchange=()=>drawBulk(clsSel.value);
  view.querySelector('#fb').onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));
    const byStudent={};
    view.querySelectorAll('#bulkRows input').forEach(inp=>{if(inp.value!==''){(byStudent[inp.dataset.sid]??={})[inp.dataset.sub]=Number(inp.value);}});
    Object.entries(byStudent).forEach(([sid,subs])=>db.scores.push({id:uid(),studentId:sid,date:d.date,exam:d.exam,...subs}));
    save();render();};
  view.querySelector('#f').onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));
    for(const k of SUBJECTS){if(d[k]!==''){const err=validateScore(d[k]);if(err)return alert(k+': '+err);}d[k]=d[k]===''?null:Number(d[k]);}
    db.scores.push({id:uid(),...d});save();render();};
  view.querySelectorAll('[data-xlsx]').forEach(b=>b.onclick=()=>exportExam(b.dataset.xlsx));
}
function exportExam(ex){
  const rows=db.scores.filter(r=>r.exam===ex);
  const ranked=rankRows(rows.map(r=>({studentId:r.studentId,score:totalScore(r),row:r})));
  const st=examStats(ranked);
  const html=`<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body>
  <h2>${esc(ex)}</h2><p>평균 ${fmt(st.avg)} · 최고 ${st.max} · 최저 ${st.min} · ${st.count}명</p>
  <table border="1"><tr><th>등수</th><th>학생</th><th>반</th>${SUBJECTS.map(k=>`<th>${k}</th>`).join('')}<th>총점</th></tr>
  ${ranked.map(r=>{const s=db.students.find(x=>x.id===r.studentId);return `<tr><td>${r.rank}</td><td>${esc(nameOf(r.studentId))}</td><td>${esc(s?.className||'')}</td>${SUBJECTS.map(k=>`<td>${esc(r.row[k]??'')}</td>`).join('')}<td>${r.score}</td></tr>`}).join('')}
  </table></body></html>`;
  download(`${ex}-성적.xls`,html,'application/vnd.ms-excel;charset=utf-8');
}
function renderAttend(){
  const students=db.students.filter(s=>!selClass||s.className===selClass);
  const get=(arr,sid)=>arr.find(r=>r.studentId===sid&&r.date===attDate)?.status||'';
  view.innerHTML=`<section class="card"><h2>출결·과제 검사</h2>
  <div class="row"><input type="date" id="attDate" value="${attDate}"><select id="selClass"><option value="">전체 반</option>${classOptions(selClass)}</select></div>
  <div class="row" style="margin-top:8px"><button id="allPresent">전원 출석</button><button id="allDone">전원 과제 완료</button></div>
  <table><tr><th>학생</th><th>출결</th><th>과제</th></tr>
  ${students.map(s=>`<tr><td>${esc(s.name)}</td>
    <td>${['출석','지각','결석'].map(v=>`<button class="chip ${get(db.attend,s.id)===v?'on':''}" data-att="${s.id}|${v}">${v}</button>`).join('')}</td>
    <td>${['완료','미완','미제출'].map(v=>`<button class="chip ${get(db.homework,s.id)===v?'on':''}" data-hw="${s.id}|${v}">${v}</button>`).join('')}</td></tr>`).join('')||'<tr><td class="muted">학생이 없습니다.</td></tr>'}
  </table></section>
  <section class="card"><h2>학생별 요약</h2><table><tr><th>학생</th><th>출석률</th><th>과제 완료율</th></tr>
  ${students.map(s=>`<tr><td>${esc(s.name)}</td><td>${fmt(rate(db.attend.filter(r=>r.studentId===s.id),'출석'))}%</td>
  <td>${fmt(rate(db.homework.filter(r=>r.studentId===s.id),'완료'))}%</td></tr>`).join('')}</table></section>`;
  view.querySelector('#attDate').onchange=e=>{attDate=e.target.value;render();};
  view.querySelector('#selClass').onchange=e=>{selClass=e.target.value;render();};
  const set=(arr,sid,status)=>{const r=arr.find(x=>x.studentId===sid&&x.date===attDate);if(r)r.status=status;else arr.push({id:uid(),studentId:sid,date:attDate,status});save();render();};
  view.querySelectorAll('[data-att]').forEach(b=>b.onclick=()=>{const[id,v]=b.dataset.att.split('|');set(db.attend,id,v);});
  view.querySelectorAll('[data-hw]').forEach(b=>b.onclick=()=>{const[id,v]=b.dataset.hw.split('|');set(db.homework,id,v);});
  view.querySelector('#allPresent').onclick=()=>{students.forEach(s=>{const r=db.attend.find(x=>x.studentId===s.id&&x.date===attDate);if(r)r.status='출석';else db.attend.push({id:uid(),studentId:s.id,date:attDate,status:'출석'});});save();render();};
  view.querySelector('#allDone').onclick=()=>{students.forEach(s=>{const r=db.homework.find(x=>x.studentId===s.id&&x.date===attDate);if(r)r.status='완료';else db.homework.push({id:uid(),studentId:s.id,date:attDate,status:'완료'});});save();render();};
}
function renderNotes(){
  const notes=db.notes.filter(n=>!noteFilter||n.studentId===noteFilter).sort((a,b)=>b.date.localeCompare(a.date));
  view.innerHTML=`<section class="card"><h2>상담 메모 추가</h2><form id="f">
    <div class="row"><select name="studentId">${studentOptions()}</select><input name="date" type="date" value="${new Date().toISOString().slice(0,10)}"></div>
    <select name="cat">${NOTE_CATS.map(c=>`<option>${c}</option>`).join('')}</select>
    <textarea name="text" rows="3" placeholder="상담 내용, 특이사항"></textarea>
    <button class="primary">저장</button></form></section>
  <section class="card"><div class="row"><span>학생별 보기</span><select id="noteFilter"><option value="">전체</option>${studentOptions(noteFilter)}</select></div></section>
  ${notes.map(n=>`<section class="card"><h2>${esc(nameOf(n.studentId))} <span class="badge">${esc(n.cat||'기타')}</span> <span class="muted">${esc(n.date)}</span></h2><p>${esc(n.text)}</p></section>`).join('')
    ||'<section class="card muted">메모가 없습니다.</section>'}`;
  view.querySelector('#f').onsubmit=e=>{e.preventDefault();db.notes.push({id:uid(),...Object.fromEntries(new FormData(e.target))});save();render();};
  view.querySelector('#noteFilter').onchange=e=>{noteFilter=e.target.value;render();};
}
function renderPhoto(){
  const exam=db.exams.find(e=>e.id===selExam)||db.exams[0];
  view.innerHTML=`
  <section class="card"><h2>시험 등록 (정답표·배점)</h2><form id="fe">
    <div class="row"><input name="name" placeholder="시험명" required><input name="subject" placeholder="과목 (예: 지구)"></div>
    <div class="row"><input name="date" type="date"><input name="count" type="number" min="1" placeholder="문항 수" required></div>
    <input name="answers" placeholder="정답 일괄 입력 (예: 1 3 2 4 5 또는 13245)">
    <input name="points" placeholder="배점 일괄 입력 (예: 3 3 3 5 5, 비우면 각 1점)">
    <button class="primary">시험 등록</button></form>
    ${db.exams.length?`<div class="row" style="margin-top:8px"><span>시험 선택</span><select id="selExam">${db.exams.map(e=>`<option value="${e.id}" ${exam&&e.id===exam.id?'selected':''}>${esc(e.name)}</option>`).join('')}</select></div>`:''}
  </section>
  ${exam?`<section class="card"><h2>${esc(exam.name)} 답안지 채점</h2>
    <p class="muted">정적 사이트에서는 AI 사진 판독이 되지 않습니다. 사진은 미리보기로 대조하고 문항별 답을 직접 입력해 채점하세요. AI 판독은 스페이스 버전에서만 됩니다.</p>
    <form id="fg"><select name="studentId">${studentOptions()}</select>
    <label class="btn">답안지 사진<input type="file" id="photo" accept="image/*" hidden></label>
    <img id="preview" style="max-width:100%;border-radius:10px;display:none">
    <div class="grid">${exam.answers.map((a,i)=>`<label>${i+1}번<input name="a${i}" placeholder="답"></label>`).join('')}</div>
    <button class="primary">채점하고 확정</button></form>
    <div id="result"></div></section>
  <section class="card"><h2>성적표</h2>${reportHtml(exam)}</section>`
  :'<section class="card muted">시험을 먼저 등록하세요.</section>'}`;
  view.querySelector('#fe').onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));
    const count=Number(d.count);
    let answers=d.answers.trim().split(/[\s,]+/).filter(Boolean);
    if(answers.length===1&&answers[0].length===count)answers=answers[0].split('');
    let points=d.points.trim().split(/[\s,]+/).filter(Boolean).map(Number);
    if(points.length===1)points=Array(count).fill(points[0]);
    while(answers.length<count)answers.push('');while(points.length<count)points.push(1);
    const ex={id:uid(),name:d.name,subject:d.subject,date:d.date,answers:answers.slice(0,count),points:points.slice(0,count)};
    db.exams.push(ex);selExam=ex.id;save();render();};
  const se=view.querySelector('#selExam');if(se)se.onchange=()=>{selExam=se.value;render();};
  if(exam){
    view.querySelector('#photo').onchange=e=>{const f=e.target.files[0];if(!f)return;const img=view.querySelector('#preview');img.src=URL.createObjectURL(f);img.style.display='block';};
    view.querySelector('#fg').onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));
      const answers=exam.answers.map((_,i)=>d['a'+i]);
      const r=gradeAnswers(answers,exam);
      db.gradings=db.gradings.filter(g=>!(g.examId===exam.id&&g.studentId===d.studentId));
      db.gradings.push({id:uid(),examId:exam.id,studentId:d.studentId,answers,score:r.score});
      if(exam.subject&&SUBJECTS.includes(exam.subject)){
        db.scores=db.scores.filter(s=>!(s.studentId===d.studentId&&s.exam===exam.name));
        db.scores.push({id:uid(),studentId:d.studentId,date:exam.date||new Date().toISOString().slice(0,10),exam:exam.name,[exam.subject]:r.score});
      }
      save();
      view.querySelector('#result').innerHTML=`<p><b>${esc(nameOf(d.studentId))}: ${r.score}점 / ${r.max}점 (정답 ${r.correct}/${exam.answers.length})</b></p>
      <table><tr><th>문항</th><th>내 답</th><th>정답</th><th>결과</th></tr>
      ${r.detail.map(x=>`<tr><td>${x.no}</td><td>${esc(x.mine||'-')}</td><td>${esc(x.answer)}</td><td>${x.ok?'○':'✕'}</td></tr>`).join('')}</table>`;
      const rep=view.querySelectorAll('.card')[2];if(rep)rep.innerHTML=`<h2>성적표</h2>${reportHtml(exam)}`;wireReport(exam);};
    wireReport(exam);
  }
}
function reportHtml(exam){
  const rows=db.gradings.filter(g=>g.examId===exam.id);
  if(!rows.length)return '<p class="muted">채점 기록이 없습니다.</p>';
  const ranked=rankRows(rows.map(g=>({studentId:g.studentId,score:g.score})));
  const st=examStats(ranked);
  return `<p class="muted">평균 ${fmt(st.avg)} · 최고 ${st.max} · 최저 ${st.min} · ${st.count}명</p>
  <button id="repXlsx">엑셀 내보내기</button>
  <table><tr><th>등수</th><th>학생</th><th>점수</th></tr>
  ${ranked.map(r=>`<tr><td>${r.rank}</td><td>${esc(nameOf(r.studentId))}</td><td><b>${r.score}</b></td></tr>`).join('')}</table>`;
}
function wireReport(exam){
  const b=view.querySelector('#repXlsx');if(!b)return;
  b.onclick=()=>{const rows=db.gradings.filter(g=>g.examId===exam.id);
    const ranked=rankRows(rows.map(g=>({studentId:g.studentId,score:g.score})));
    const st=examStats(ranked);
    const html=`<html><head><meta charset="utf-8"></head><body><h2>${esc(exam.name)} 성적표</h2>
    <p>평균 ${fmt(st.avg)} · 최고 ${st.max} · 최저 ${st.min} · ${st.count}명</p>
    <table border="1"><tr><th>등수</th><th>학생</th><th>점수</th></tr>
    ${ranked.map(r=>`<tr><td>${r.rank}</td><td>${esc(nameOf(r.studentId))}</td><td>${r.score}</td></tr>`).join('')}</table></body></html>`;
    download(`${exam.name}-성적표.xls`,html,'application/vnd.ms-excel;charset=utf-8');};
}
document.getElementById('tabs').onclick=e=>{if(e.target.dataset.tab){tab=e.target.dataset.tab;detailId=null;render();}};
document.getElementById('exportBtn').onclick=()=>download('student-manager-backup.json',JSON.stringify(db,null,2),'application/json');
document.getElementById('importFile').onchange=async e=>{
  try{const d=JSON.parse(await e.target.files[0].text());if(!Array.isArray(d.students))throw 0;
    db={classes:[],students:[],scores:[],attend:[],homework:[],notes:[],exams:[],gradings:[],...d};save();render();alert('가져왔습니다.');
  }catch{alert('파일 형식이 올바르지 않습니다.');}};
document.getElementById('sampleBtn').onclick=()=>{
  if(db.students.length&&!confirm('샘플 데이터로 바꿀까요? 기존 데이터는 지워집니다.'))return;
  const a=uid(),b=uid();
  db={classes:['1SA','1SB'],students:[{id:a,name:'샘플학생1',className:'1SA',school:'샘플중',grade:'중2'},{id:b,name:'샘플학생2',className:'1SB',school:'샘플중',grade:'중2'}],
  scores:[{id:uid(),studentId:a,date:'2026-12-01',exam:'샘플시험',수학A:70,수학B:65,물리:50,화학:60,생물:55,지구:80}],
  attend:[{id:uid(),studentId:a,date:'2026-12-01',status:'출석'}],
  homework:[{id:uid(),studentId:a,date:'2026-12-01',title:'샘플과제',status:'완료'}],
  notes:[{id:uid(),studentId:a,date:'2026-12-01',cat:'상담',text:'샘플 메모입니다.'}],exams:[],gradings:[]};
  save();render();};
render();
