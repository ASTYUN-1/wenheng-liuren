// Public symbol arithmetic only; no chart, files, strength weights or historical data.
export const ZHI=[...'子丑寅卯辰巳午未申酉戌亥'];
export const GAN=[...'甲乙丙丁戊己庚辛壬癸'];
export const GENERALS=['贵人','腾蛇','朱雀','六合','勾陈','青龙','天空','白虎','太常','玄武','太阴','天后'];
export const ELEMENTS=['木','火','土','金','水'];
const BRANCH_ELEMENT=['水','土','木','木','土','火','火','土','金','金','土','水'];
const STEM_ELEMENT=['木','木','火','火','土','土','金','金','水','水'];
const GENERAL_ELEMENT=['土','火','火','木','土','木','土','金','土','水','金','水'];
const fail=m=>{throw new Error('LIUREN_DETERMINISTIC: '+m);};
export function element(s){const i=ZHI.indexOf(s),j=GAN.indexOf(s),k=GENERALS.indexOf(s==='螣蛇'?'腾蛇':s);return i>=0?BRANCH_ELEMENT[i]:j>=0?STEM_ELEMENT[j]:k>=0?GENERAL_ELEMENT[k]:ELEMENTS.includes(s)?s:fail('unknown symbol '+s);}
export function fiveRelation(a,b){a=element(a);b=element(b);return a===b?'比和':ELEMENTS[(ELEMENTS.indexOf(a)+1)%5]===b?'生':ELEMENTS[(ELEMENTS.indexOf(a)+2)%5]===b?'克':ELEMENTS[(ELEMENTS.indexOf(b)+1)%5]===a?'被生':'被克';}
const paired=(a,b,pairs)=>pairs.some(p=>p.includes(a)&&p.includes(b)&&a!==b);
export function relations(a,b){
 const out=[{type:'five_elements',from:a,to:b,value:fiveRelation(a,b)}];
 if(ZHI.includes(a)&&ZHI.includes(b)){
  for(const [type,pairs] of [['六合',['子丑','寅亥','卯戌','辰酉','巳申','午未']],['六冲',['子午','丑未','寅申','卯酉','辰戌','巳亥']],['六害',['子未','丑午','寅巳','卯辰','申亥','酉戌']],['六破',['子酉','卯午','辰丑','未戌','寅亥','巳申']]])if(paired(a,b,pairs))out.push({type,from:a,to:b});
  if(['子卯','卯子','寅巳','巳申','申寅','丑戌','戌未','未丑'].includes(a+b))out.push({type:'刑',from:a,to:b,profile:'directed-pair; efficacy not decided'});
  if(a===b&&[...'辰午酉亥'].includes(a))out.push({type:'自刑候选',from:a,to:b,occurrence_scope:'source-conditioned; Beihai also permits single occurrence; see C06',efficacy:'not decided'});
 }
 if(GAN.includes(a)&&GAN.includes(b)&&paired(a,b,['甲己','乙庚','丙辛','丁壬','戊癸']))out.push({type:'天干五合',from:a,to:b});
 return out;
}

export const tripleFamilies=[['申子辰','水'],['亥卯未','木'],['寅午戌','火'],['巳酉丑','金']];
export const boardSigns=[...GAN,...ZHI,...GENERALS,...'木火土金水'];
const supported=new Set(boardSigns);
export function labelsForPair(a,b){
 if(!supported.has(a)||!supported.has(b))return null;
 const rs=relations(a,b),v=rs[0].value;
 const five=v==='被生'?b+'生'+a:v==='被克'?b+'克'+a:v==='比和'?a+'、'+b+'比和':a+v+b;
 const other=rs.slice(1).map(r=>r.type==='刑'?a+'刑'+b:r.type);
 if(a!==b&&relations(b,a).some(r=>r.type==='刑'))other.push(b+'刑'+a);
 if(ZHI.includes(a)&&ZHI.includes(b)&&a!==b)for(const [s,e] of tripleFamilies)if(s.includes(a)&&s.includes(b))other.push(a+b+'半合'+e+'（三合取二，缺'+[...s].find(x=>x!==a&&x!==b)+'）');
 return [five,...new Set(other)];
}
