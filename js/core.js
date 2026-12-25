// core.js — 핵심 로직 분리 모듈 (서버 분리 대상)
// 화면(app.js)은 입력 수집과 표시만, 계산·판정·검증·파싱은 여기서만 한다.
export const SUBJECTS=['수학A','수학B','물리','화학','생물','지구'];
export const NOTE_CATS=['상담','학부모','특이사항','기타'];
export function validateStudent(s){if(!s.name?.trim())return '이름을 입력하세요';if(!s.className?.trim())return '반을 입력하세요';return null;}
export function validateScore(v,max=100){const n=Number(v);if(v===''||Number.isNaN(n)||n<0||n>max)return `점수는 0~${max} 사이여야 합니다`;return null;}
export function average(nums){const a=nums.filter(n=>typeof n==='number'&&!Number.isNaN(n));return a.length?a.reduce((x,y)=>x+y,0)/a.length:null;}
export function trend(scores){if(scores.length<2)return null;return scores[scores.length-1].total-scores[0].total;}
export function rate(records,ok){if(!records.length)return null;return records.filter(r=>r.status===ok).length/records.length*100;}
export function totalScore(score){return SUBJECTS.reduce((a,k)=>a+(Number(score[k])||0),0);}
// 명단 붙여넣기 파싱: 엑셀 표(탭), 번호 목록, 쉼표 나열, 괄호 학교
export function parseRoster(text){
  const out=[];const lines=String(text||'').split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
  for(const line of lines){
    if(/^(번호|이름|학생|no\.?|순번)/i.test(line)&&/이름|학생|학교/.test(line))continue;
    if(line.includes('\t')){
      const cells=line.split('\t').map(c=>c.trim()).filter(Boolean);
      const name=cells.find(c=>!/^\d+$/.test(c)&&!/^(중|고)\d$/.test(c));
      if(name)out.push({name,school:cells.find(c=>/중$|고$|학교$/.test(c))||'',grade:cells.find(c=>/^(중|고)\d$/.test(c))||''});
      continue;
    }
    if(line.includes(',')&&!line.includes('(')){
      line.split(',').map(s=>s.trim()).filter(Boolean).forEach(n=>out.push({name:stripNum(n),school:'',grade:''}));
      continue;
    }
    const m=line.match(/^(?:\d+[.)]\s*)?([^\s(]+)(?:\s*\(([^)]+)\))?/);
    if(m)out.push({name:m[1],school:m[2]||'',grade:''});
  }
  return out.filter(x=>x.name);
}
function stripNum(s){return s.replace(/^\d+[.)]\s*/,'');}
export function markDuplicates(parsed,existing,className){
  const names=new Set(existing.filter(s=>s.className===className).map(s=>s.name));
  return parsed.map(p=>({...p,dup:names.has(p.name)}));
}
// 사진채점: 정답 정규화·채점·등수
export function normAns(a){return String(a??'').trim().replace(/[①②③④⑤]/g,c=>String('①②③④⑤'.indexOf(c)+1)).replace(/\s+/g,'');}
export function gradeAnswers(answers,exam){
  let score=0,correct=0;const detail=exam.answers.map((ans,i)=>{
    const mine=normAns(answers[i]);const ok=mine!==''&&mine===normAns(ans);
    if(ok){score+=exam.points[i]||0;correct++;}
    return {no:i+1,mine,answer:ans,ok,point:exam.points[i]||0};
  });
  return {score,correct,detail,max:exam.points.reduce((a,b)=>a+b,0)};
}
export function rankRows(rows){ // [{studentId,score}]
  const sorted=[...rows].sort((a,b)=>b.score-a.score);
  return sorted.map((r,i)=>({...r,rank:i>0&&sorted[i-1].score===r.score?sorted[i-1].rank??i:i+1}));
}
export function examStats(rows){
  const s=rows.map(r=>r.score);
  return {count:s.length,avg:average(s),max:s.length?Math.max(...s):null,min:s.length?Math.min(...s):null};
}
export function toCSV(rows){return rows.map(r=>r.map(c=>`"${String(c??'').replace(/"/g,'""')}"`).join(',')).join('\n');}
