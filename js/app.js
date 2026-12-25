// app.js — 화면 전용: 입력 수집과 표시만. 계산·판정·검증은 core.js(서버 분리 대상)에서 가져온다.
import {SUBJECTS,validateStudent,validateScore,average,trend,attendanceRate,homeworkRate,totalScore} from './core.js';
const KEY='student-manager-v1';
let db=JSON.parse(localStorage.getItem(KEY)||'{"students":[],"scores":[],"attend":[],"homework":[],"notes":[]}');
let tab='students';
const view=document.getElementById('view');
const save=()=>localStorage.setItem(KEY,JSON.stringify(db));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const nameOf=id=>db.students.find(s=>s.id===id)?.name||'(삭제됨)';
function studentOptions(sel=''){return db.students.map(s=>`<option value="${s.id}" ${s.id===sel?'selected':''}>${esc(s.name)} (${esc(s.className)})</option>`).join('')}

function render(){
  document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.tab===tab));
  if(tab==='students') renderStudents();
  else if(tab==='scores') renderScores();
  else if(tab==='attend') renderAttend();
  else renderNotes();
}
function renderStudents(){
  const classes=[...new Set(db.students.map(s=>s.className))];
  view.innerHTML=`
  <section class="card"><h2>학생 추가</h2><form id="f">
    <div class="row"><input name="name" placeholder="이름" required><input name="className" placeholder="반 (예: 1SA)" required></div>
    <div class="row"><input name="school" placeholder="학교"><input name="grade" placeholder="학년 (예: 중2)"></div>
    <button class="primary">추가</button></form></section>
  ${classes.length?classes.map(c=>`<section class="card"><h2>${esc(c)} <span class="badge">${db.students.filter(s=>s.className===c).length}명</span></h2>
    <table>${db.students.filter(s=>s.className===c).map(s=>`<tr><td>${esc(s.name)}</td><td class="muted">${esc(s.school)} ${esc(s.grade)}</td>
    <td><button class="del" data-del="${s.id}">삭제</button></td></tr>`).join('')}</table></section>`).join('')
  :'<section class="card muted">아직 학생이 없습니다. 위에서 추가하거나 샘플 보기를 눌러보세요.</section>'}`;
  view.querySelector('#f').onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));
    const err=validateStudent(d); if(err) return alert(err);
    db.students.push({id:uid(),...d}); save(); render();};
  view.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{if(confirm('삭제할까요?')){db.students=db.students.filter(s=>s.id!==b.dataset.del);save();render();}});
}
function renderScores(){
  view.innerHTML=`
  <section class="card"><h2>성적 입력</h2><form id="f">
    <div class="row"><select name="studentId">${studentOptions()}</select><input name="date" type="date" required></div>
    <input name="exam" placeholder="시험명 (예: 1차 반편성고사)">
    <div class="row">${SUBJECTS.map(s=>`<input name="${s}" type="number" min="0" max="100" placeholder="${s} (100점 만점)">`).join('')}</div>
    <button class="primary">저장</button></form></section>
  ${db.students.map(st=>{const rows=db.scores.filter(x=>x.studentId===st.id).sort((a,b)=>a.date.localeCompare(b.date));
    if(!rows.length) return '';
    const totals=rows.map(r=>({date:r.date,total:totalScore(r)}));
    const t=trend(totals);
    return `<section class="card"><h2>${esc(st.name)} <span class="muted">${esc(st.className)}</span></h2>
    <p class="muted">평균 총점 ${average(totals.map(x=>x.total))?.toFixed(0)} / 600${t!==null?` · 처음 대비 ${t>=0?'+':''}${t}점`:''}</p>
    <table><tr><th>날짜</th><th>시험</th>${SUBJECTS.map(s=>`<th>${s}</th>`).join('')}<th>총점</th></tr>
    ${rows.map(r=>`<tr><td>${esc(r.date)}</td><td>${esc(r.exam)}</td>${SUBJECTS.map(s=>`<td>${esc(r[s]??'')}</td>`).join('')}<td><b>${totalScore(r)}</b></td></tr>`).join('')}
    </table></section>`}).join('')||'<section class="card muted">성적 기록이 없습니다.</section>'}`;
  view.querySelector('#f').onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));
    for(const s of SUBJECTS){ if(d[s]!==''){const err=validateScore(d[s]); if(err) return alert(s+': '+err);} d[s]=d[s]===''?null:Number(d[s]); }
    db.scores.push({id:uid(),...d}); save(); render();};
}
function renderAttend(){
  const today=new Date().toISOString().slice(0,10);
  view.innerHTML=`
  <section class="card"><h2>출결 기록</h2><form id="fa">
    <div class="row"><select name="studentId">${studentOptions()}</select><input name="date" type="date" value="${today}"></div>
    <select name="status"><option>출석</option><option>지각</option><option>결석</option></select>
    <button class="primary">기록</button></form></section>
  <section class="card"><h2>과제 검사</h2><form id="fh">
    <div class="row"><select name="studentId">${studentOptions()}</select><input name="date" type="date" value="${today}"></div>
    <input name="title" placeholder="과제명">
    <select name="status"><option>완료</option><option>미완</option><option>미제출</option></select>
    <button class="primary">기록</button></form></section>
  <section class="card"><h2>학생별 요약</h2><table><tr><th>학생</th><th>출석률</th><th>과제 완료율</th></tr>
  ${db.students.map(s=>`<tr><td>${esc(s.name)}</td>
    <td>${attendanceRate(db.attend.filter(r=>r.studentId===s.id))?.toFixed(0)??'-'}%</td>
    <td>${homeworkRate(db.homework.filter(r=>r.studentId===s.id))?.toFixed(0)??'-'}%</td></tr>`).join('')}
  </table></section>
  <section class="card"><h2>최근 기록</h2>
  ${[...db.attend.map(r=>({...r,kind:'출결'})),...db.homework.map(r=>({...r,kind:'과제'}))]
    .sort((a,b)=>b.date.localeCompare(a.date)).slice(0,20)
    .map(r=>`<p>${esc(r.date)} · ${esc(nameOf(r.studentId))} · ${r.kind} ${esc(r.title||'')} <b>${esc(r.status)}</b></p>`).join('')||'<p class="muted">기록이 없습니다.</p>'}
  </section>`;
  view.querySelector('#fa').onsubmit=e=>{e.preventDefault();db.attend.push({id:uid(),...Object.fromEntries(new FormData(e.target))});save();render();};
  view.querySelector('#fh').onsubmit=e=>{e.preventDefault();db.homework.push({id:uid(),...Object.fromEntries(new FormData(e.target))});save();render();};
}
function renderNotes(){
  view.innerHTML=`
  <section class="card"><h2>상담 메모 추가</h2><form id="f">
    <div class="row"><select name="studentId">${studentOptions()}</select><input name="date" type="date" value="${new Date().toISOString().slice(0,10)}"></div>
    <textarea name="text" rows="3" placeholder="상담 내용, 특이사항"></textarea>
    <button class="primary">저장</button></form></section>
  ${db.notes.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(n=>`
    <section class="card"><h2>${esc(nameOf(n.studentId))} <span class="muted">${esc(n.date)}</span></h2><p>${esc(n.text)}</p></section>`).join('')
    ||'<section class="card muted">메모가 없습니다.</section>'}`;
  view.querySelector('#f').onsubmit=e=>{e.preventDefault();db.notes.push({id:uid(),...Object.fromEntries(new FormData(e.target))});save();render();};
}
document.getElementById('tabs').onclick=e=>{if(e.target.dataset.tab){tab=e.target.dataset.tab;render();}};
document.getElementById('exportBtn').onclick=()=>{
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(db,null,2)],{type:'application/json'}));
  a.download='student-manager-backup.json'; a.click();};
document.getElementById('importFile').onchange=async e=>{
  try{const d=JSON.parse(await e.target.files[0].text());
    if(!Array.isArray(d.students)) throw 0;
    db={students:[],scores:[],attend:[],homework:[],notes:[],...d}; save(); render(); alert('가져왔습니다.');
  }catch{alert('파일 형식이 올바르지 않습니다.');}};
document.getElementById('sampleBtn').onclick=()=>{
  if(db.students.length&&!confirm('샘플 데이터로 바꿀까요? 기존 데이터는 지워집니다.'))return;
  const a=uid(),b=uid();
  db={students:[{id:a,name:'샘플학생1',className:'1SA',school:'샘플중',grade:'중2'},{id:b,name:'샘플학생2',className:'1SB',school:'샘플중',grade:'중2'}],
  scores:[{id:uid(),studentId:a,date:'2026-12-01',exam:'샘플시험',수학A:70,수학B:65,물리:50,화학:60,생물:55,지구:80}],
  attend:[{id:uid(),studentId:a,date:'2026-12-01',status:'출석'}],
  homework:[{id:uid(),studentId:a,date:'2026-12-01',title:'샘플과제',status:'완료'}],
  notes:[{id:uid(),studentId:a,date:'2026-12-01',text:'샘플 메모입니다.'}]};
  save(); render();};
render();
