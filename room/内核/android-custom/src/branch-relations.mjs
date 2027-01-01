// 《钦定四库全书·六壬大全》卷一，刑、冲、破、害、合专文；不替换排盘的神煞表。
const branches = '子丑寅卯辰巳午未申酉戌亥';
const kinds = ['刑','冲','破','害','合'];
const titles = {out:'主动', in:'被动', self:'自刑'};
const records = [];

function directed(kind, pair, type, meaning) {
 const [from,to] = pair;
 records.push({kind,from,to,type,term:from+(kind==='害'?'加':kind)+to,meaning});
}

function common(kind, members, type, term, meaning) {
 records.push({kind,members,type,term,meaning});
}

for (const z of '辰亥午酉') common('刑',z,'自刑',`${z}刑${z}`,'自刑，书中以自逞自作、反致落败来说明。');
directed('刑','子卯','互刑','死败相刑，门户不正，尊卑不睦。');
directed('刑','卯子','互刑','明入晦出，子息不律，水陆不通。');
for (const [pair,meaning] of [
 ['丑戌','刑中有鬼：贵贱相侮，病狱交臻。'],['戌未','刑中有破：长幼不和，身家零落。'],
 ['寅巳','刑中有害：举动艰难，灾讼骈至。'],['巳申','刑中有破：长幼不和，身家零落。']
]) directed('刑',pair,'朋刑',meaning);

for (const [pair,meaning] of [
 ['子午','奔走变迁，举动多有差失。'],['丑未','弟兄两意，谋事难成。'],
 ['寅申','古书以邪祟、夫妻异心为象。'],['卯酉','分离、失脱或门户更改。'],
 ['辰戌','悲喜未明，奴仆逃走。'],['巳亥','顺去逆来，所求多而所得少。']
]) common('冲',pair,'六冲',`${pair}相冲`,`两支对宫，取动移反复之意。此组：${meaning}`);

for (const [pair,meaning] of [
 ['午卯','门户破败。'],['辰丑','墙墓颓圮。'],['酉子','阴小灾悔。'],['戌未','人物刑伤。'],
 ['亥寅','破中有合，败而复成。'],['申巳','破中有合，败而复成。']
]) {
 const [a,b] = pair;
 directed('破',pair,'六破',`正文正举：${meaning}`);
 directed('破',b+a,'六破',`据“六反皆然”反查，取散、移之意；本组正文正举 ${a}破${b}，不另立反向专断。`);
}

for (const [pair,meaning] of [
 ['子未','事无终始，官非口舌。'],['未子','营谋阻滞，暗里生灾。'],
 ['丑午','公讼不利，夫妻不和。'],['午丑','事不分明，终难成就。'],
 ['寅巳','出行改动，退利进阻。'],['巳寅','谋事阻难，口舌忧疑。'],
 ['卯辰','事有虚争，好中生斗。'],['辰卯','求谋多阻，干事无终。'],
 ['申亥','先阻后得，事必有终。'],['亥申','图谋未遂，事必无始。'],
 ['酉戌','门户损伤，阴小灾疾。'],['戌酉','暗中不美，奴婢邪谋。']
]) directed('害',pair,'六害',meaning);

for (const pair of ['子丑','寅亥','卯戌','辰酉','巳申','午未']) {
 const special = pair==='寅亥'?'破合':pair==='巳申'?'刑合':'';
 common('合',pair,'六合',`${pair}六合`,special
  ? `${special}：书中有合而不合、成而不成之说；另有贵、青、德、禄等吉助时仍可顺利。`
  : '两支相合，不分先后；六合取和顺、成就之意，不能脱离课中条件单断吉凶。');
}
for (const [members,phase,meaning] of [
 ['亥卯未','木','繁冗驳杂'],['寅午戌','火','侣党不正'],['巳酉丑','金','矫革离异'],['申子辰','水','流动无滞']
]) common('合',members,'三合',`${members} · ${phase}合`,`三支成组，单见所选地支不等于成合。书中以“${meaning}”述此${phase}合之象。`);

export function branchRelations(branch) {
 if (typeof branch!=='string'||branch.length!==1||!branches.includes(branch)) return [];
 return kinds.map(kind=>{
  const rows = records.filter(row=>row.kind===kind);
  const entry = ({term,type,meaning},side)=>({term,type,meaning,side:titles[side]||''});
  return {kind,entries:[
   ...rows.filter(row=>row.from===branch).map(row=>entry(row,'out')),
   ...rows.filter(row=>row.to===branch).map(row=>entry(row,'in')),
   ...rows.filter(row=>row.members?.includes(branch)).map(row=>entry(row,row.type==='自刑'?'self':''))
  ]};
 });
}

// 立成 is a directional two-branch lookup: row → column. Its compact labels
// do not change the underlying relationships or the chart-line filters.
export function branchRelationMatrix() {
 const commonPair=(r,a,b)=>r.members?.includes(a)&&r.members.includes(b);
 return [...branches].map(from=>[...branches].map(to=>{
  if(from===to)return records.some(r=>r.type==='自刑'&&r.members===from)?'自刑':'比和';
  if(from==='巳'&&to==='申')return '刑破'; // Keep 六合 in the source data; omit it in this cell only.
  const labels=kinds.slice(0,-1).filter(kind=>records.some(r=>r.kind===kind&&(r.members?commonPair(r,from,to):r.from===from&&r.to===to)));
  if(records.some(r=>r.type==='六合'&&commonPair(r,from,to)))return labels.length?labels.join('')+'合':'六合';
  if(records.some(r=>r.type==='三合'&&commonPair(r,from,to)))labels.push('半合');
  return labels.join('')||'　';
 }));
}

// One visible edge per pair of positions. A one-way 刑 keeps its arrow even
// if the same two branches also combine or break in both directions.
export function chartBranchLink(from,to,hidden) {
 if (typeof from!=='string'||from.length!==1||!branches.includes(from)||typeof to!=='string'||to.length!==1||!branches.includes(to)) return null;
 const shown = r=>!hidden?.has(r.type==='三合'?'三合':r.kind);
 const direct = (a,b,kind)=>records.some(r=>shown(r)&&r.from===a&&r.to===b&&(!kind||r.kind===kind));
 const forward = direct(from,to,'刑'), backward = direct(to,from,'刑');
 if (forward!==backward) return forward?'out':'in';
 if (forward||direct(from,to)||direct(to,from)||records.some(r=>{
  if (!r.members||!shown(r)) return false;
  if (from===to) return r.type==='自刑'&&r.members===from;
  return r.members.includes(from)&&r.members.includes(to);
 })) return 'mutual';
 return null;
}

// Distinct visible kinds for one pair. A 三合 filter denotes membership in
// the same group, not proof that all three members are present on the chart.
export function linkKinds(a,b,hidden){
 if(!a||!b)return [];
 const matches=records.filter(r=>r.members ? (a===b?r.type==='自刑'&&r.members===a:r.members.includes(a)&&r.members.includes(b)) :
   (r.from===a&&r.to===b)||(r.from===b&&r.to===a));
 const types=new Set(matches.map(r=>r.type==='三合'?'三合':r.kind));
 return ['刑','冲','害','破','合','三合'].filter(k=>types.has(k)&&!hidden?.has(k));
}
