// core.js — 핵심 로직 분리 모듈
// 서버 분리 지점: 이 파일의 함수들은 백엔드(API)로 옮길 대상이다.
// 화면(app.js)은 입력 수집과 결과 표시만 담당하고, 계산·판정·검증은 여기서만 한다.
export const SUBJECTS = ['수학A','수학B','물리','화학','생물','지구'];
export function validateStudent(s){
  if(!s.name?.trim()) return '이름을 입력하세요';
  if(!s.className?.trim()) return '반을 입력하세요';
  return null;
}
export function validateScore(v){
  const n = Number(v);
  if(v===''||Number.isNaN(n)||n<0||n>100) return '점수는 0~100 사이여야 합니다';
  return null;
}
export function average(nums){
  const a = nums.filter(n=>typeof n==='number'&&!Number.isNaN(n));
  return a.length ? a.reduce((x,y)=>x+y,0)/a.length : null;
}
export function trend(scores){ // [{date,total}] 시간순
  if(scores.length<2) return null;
  return scores[scores.length-1].total - scores[0].total;
}
export function attendanceRate(records){
  if(!records.length) return null;
  return records.filter(r=>r.status==='출석').length/records.length*100;
}
export function homeworkRate(records){
  if(!records.length) return null;
  return records.filter(r=>r.status==='완료').length/records.length*100;
}
export function totalScore(score){ return SUBJECTS.reduce((a,k)=>a+(Number(score[k])||0),0); }
