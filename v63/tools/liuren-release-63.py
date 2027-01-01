"""Build/verify/activate/rollback the local 63 release. No network/model calls."""
from pathlib import Path
import argparse,copy,hashlib,json,shutil,sys

ROOT=Path(__file__).resolve().parents[1]
RELEASE='20261116-cognitive-runtime-63'
OUT=ROOT/'output/liuren-dynamic-upgrade-20261116/release-63'
RUNTIME=ROOT/'runtime/liuren'/RELEASE
BASE=ROOT/'runtime/liuren/20261115-class-selection-62'
OLD=ROOT/'runtime/liuren/20261114-tool-reliability-55'
def load(p):return json.loads(p.read_text('utf-8-sig'))
def dump(p,v):p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def identity(files):return hashlib.sha256(json.dumps(files,sort_keys=True).encode()).hexdigest()

def build():
 OUT.mkdir(parents=True,exist_ok=True)
 # This new directory belongs exclusively to this release builder. Frozen sources stay read-only.
 if not RUNTIME.exists():shutil.copytree(BASE,RUNTIME)
 manifest=load(BASE/'manifest.json');contract=load(BASE/'loader-contract.json')
 pointer=load(ROOT/'.opencode/liuren-active.json')
 if pointer['release']==RELEASE:pointer=load(OUT/'before/.opencode/liuren-active.json')
 provenance=[]
 for rel in sorted(p.relative_to(BASE).as_posix() for p in BASE.rglob('*') if p.is_file()):
  older=OLD/rel;newer=BASE/rel
  provenance.append({'path':rel,'source55':sha(older) if older.is_file() else None,'source62':sha(newer),'source':('identical55and62' if older.is_file() and sha(older)==sha(newer) else '62'),'reason':'retain full professional modules and latest source updates; trial controls are disabled separately'})
 decisions={
 'entry.md':('55+63','恢复55完整交接/单裁决/五review/一次补核/全文；新增63动态原生入口，62短答限制不带入'),
 'reading-route.json':('55+63','恢复55完整专业读路由；新增cognitive-professional并与manifest顺序一致，按实际loader验证'),
 'loader-contract.json':('generated-63','从已核62合同重新绑定本轮实际实现；不修改冻结合同或伪造旧hash'),
 'manifest.json':('generated-63','按最终文件字节生成唯一版本身份，去除trial模块路由；不是专业理解或预测证明'),
 'references/confirmed-policy-register.json':('62+63','保留62 U02采用记录；U10明确替换为本轮用户原盘不可被未来反写约束，旧证据不冒充此修正来源'),
 'references/judgment-core.md':('55-complete-obligations+62-U02+63','保留两版相同完整义务及62 U02最新倾向，追加条件化专业证据/子孙任务；U10双向时间限制覆盖旧句，开放数值/profile未擅裁'),
 'references/shensha-authority-evidence.json':('62-unchanged-body','55/62仅release身份差；保留原神煞起法/证据，不改算法'),
 'references/shensha-policy.json':('62-unchanged-rules+63-release','55/62仅release元数据差；63只更新release绑定，不改变神煞规则')}
 for row in provenance:
  if row['path'] in decisions:row['source'],row['reason']=decisions[row['path']]
 for rel in ['entry.md','reading-route.json']:
  shutil.copy2(OLD/rel,RUNTIME/rel)
 policy_path=ROOT/'output/liuren-dynamic-upgrade-20261116/professional/条件化专业规则-63.md'
 if policy_path.exists():shutil.copy2(policy_path,RUNTIME/'references/cognitive-professional.md')
 else:(RUNTIME/'references/cognitive-professional.md').write_text('# 63专业规则\n\n专业包正文尚未到位；此候选不得激活。\n',encoding='utf-8')
 # Copy unchanged source modules on each rebuild so appending is idempotent.
 for rel in ['references/judgment-core.md','methods/adjudication.md','methods/report.md']:
  if not (BASE/rel).is_file():continue
  text=(BASE/rel).read_text('utf-8-sig')
  if rel.endswith('judgment-core.md'):
   lines=text.splitlines()
   for i,line in enumerate(lines):
    if line.startswith('- **U10 '):lines[i]='- **U10 时间推进（63用户明确修正）。**原盘旺衰、旬空及作用事实固定，不因未来出旬、填空、月令变化、转旺或转衰而取消原盘状态，亦不据未来转吉或转凶反写、翻转原盘成败。保留依原盘判断未来发展与应期：明确结果形成、评定、通知、兑现与后患各自节点、值冲合条件和范围；应期候选不反向保证结果。不以未来重新起盘/换盘改写本盘。视用/视末仍依《理法简易》985分阶段；新事实或纠盘按新版本记录，不伪装成单纯时间推进。'
   text='\n'.join(lines)+'\n'
  text+='\n## 63动态运行与专业证据合同\n\n基础准备与可信盘完成后启动动态认知，持续到回答核查结束。按本包cognitive-professional执行专业证据、主反证与作用范围；程序只查来源/版本/结构，模型承担理解及裁决。行动须有目标、缺口、公开依据和预期改变，状态变化使依赖的旧判断、报告及review失效。完整流程保留一名独立裁决者、五项实质review、原会话一次recheck；短呈现不跳过专业义务或阻断数量/应期。正常结束、信息不足、资源终止和故障分开。普通占断禁两库，研究模式须显式开启且不泄漏答案。\n'
  if rel.endswith('judgment-core.md') and policy_path.exists():text+='\n'+policy_path.read_text('utf-8-sig')
  (RUNTIME/rel).write_text(text,encoding='utf-8')
 for k in list(manifest['modules']):
  if k=='class-selection-trial' or k.startswith('trial-domain-'):del manifest['modules'][k]
 manifest['modules']['cognitive-professional']={'file':'references/cognitive-professional.md','required':True,'requires':[],'trigger':'63 shared evidence, temporal and convergence obligations'}
 manifest['required']=list(dict.fromkeys([*load(OLD/'manifest.json')['required'],'cognitive-professional']))
 route=load(RUNTIME/'reading-route.json');route['stages'][-1]['required'].append('cognitive-professional');route['labels']['cognitive-professional']='63条件化专业证据与动态合同';dump(RUNTIME/'reading-route.json',route)
 manifest.update(release=RELEASE,parentRelease='20261115-class-selection-62',scope='local-opencode-and-codex')
 contract.update(release=RELEASE,defaultMode='cognitive-professional',professionalCorrectness='unverified',predictiveValidationCount=0)
 for f in list(contract.get('sourceHashes',{})):
  if (ROOT/f).is_file():contract['sourceHashes'][f]=sha(ROOT/f)
 for folder in ['tools/cognitive-runtime','tools/liuren-cognitive-professional']:
  for p in (ROOT/folder).glob('*.mjs'):contract['sourceHashes'][p.relative_to(ROOT).as_posix()]=sha(p)
 for f in ['tools/liuren-cognitive.mjs','tools/liuren-cognitive-host.mjs','tools/liuren-cognitive-capabilities.mjs','tools/liuren-cognitive-evaluate.mjs','tools/liuren-cognitive-research.mjs','tools/liuren-cognitive-research-backend.py']:
  if (ROOT/f).is_file():contract['sourceHashes'][f]=sha(ROOT/f)
 dump(RUNTIME/'loader-contract.json',contract)
 sp=load(RUNTIME/'references/shensha-policy.json');sp['release']=RELEASE;dump(RUNTIME/'references/shensha-policy.json',sp)
 files={p.relative_to(RUNTIME).as_posix():sha(p) for p in sorted(RUNTIME.rglob('*')) if p.is_file() and p.name!='manifest.json'}
 manifest['files']=files;manifest['version']=identity(files);dump(RUNTIME/'manifest.json',manifest)
 dump(OUT/'fusion-provenance.json',provenance)
 staged=OUT/'candidate';staged.mkdir(exist_ok=True)
 for rel in ['integrations/codex/daliuren-codex/SKILL.md','docs/大六壬63动态运行与宿主边界.md']:
  (staged/rel).parent.mkdir(parents=True,exist_ok=True);shutil.copy2(ROOT/rel,staged/rel)
 # Stage current user-facing docs; activation applies these only after acceptance.
 for rel in ['README.md','目录总索引.md','docs/本机六壬完整研判流程.md']:
  text=(ROOT/rel).read_text('utf-8-sig');lines=text.splitlines()
  for i,line in enumerate(lines):
   if line.startswith('当前本机OpenCode默认为62版') or line.startswith('当前OpenCode新会话按58版'):
    lines[i]='当前本机采用63版动态认知完整流程：融合55完整交接与62专业更新。准备可信盘及必读材料后，按实际缺口进行认知行动；一名独立裁决者、全文读取、五项review、原会话最多一次recheck与完整交付保留。原问的数量、应期照需处理；普通占断禁两库。详见[63动态运行与宿主边界]('+('大六壬63动态运行与宿主边界.md' if rel.startswith('docs/') else 'docs/大六壬63动态运行与宿主边界.md')+')。'
   elif line.startswith('本轮六壬活动指针为'):
    lines[i]='本轮六壬活动指针为 [.opencode/liuren-active.json](.opencode/liuren-active.json)，指向 `20261116-cognitive-runtime-63`。55/62冻结用于追溯及回滚；八字active已迁出。'
   elif line.startswith('底层沿用55版工具参数'):
    lines[i]='底层保留55完整流程和工具可靠性修复，专业核心采用62更新并加入63条件化证据与原盘时间约束。完全退出并重开OpenCode后加载，首次workflow帮助须确认execution_health.ready；Codex CLI身份敏感动作的限制见63宿主边界。'
  text='\n'.join(lines).replace('runtime/liuren/20261115-class-selection-62/','runtime/liuren/20261116-cognitive-runtime-63/')+'\n'
  if rel.startswith('docs/'):
   text=text.replace('准备读judgment-core、adjudication、本问domain','准备读judgment-core、adjudication、cognitive-professional、本问domain')
   text=text.replace('5. **独立裁决**：packet','5. **独立裁决**：准备后packet启动动态run；按context→request→decide和真实回执持续行动，dispatch/submit/read_report/review/recheck/deliver均先授权。packet')
   text+='\n63的Codex CLI仍缺可信caller/dispatch适配，身份敏感动作fail closed；不得按历史spawn/bind段落绕过。OpenCode生产裁决保持DeepSeek/high及393216；工程测试不证明专业正确或预测有效。\n'
  target=staged/rel;target.parent.mkdir(parents=True,exist_ok=True);target.write_text(text,encoding='utf-8')
 skill=(OLD/'entry.md').read_text('utf-8-sig')+'\n\n基础准备完成后调用liuren_cognitive初始化动态状态；先看context，模型提出行动，guard执行后依据回执更新。原盘时间约束以63 U10和cognitive-professional为准。不能通过旧工具绕过已启用动态门禁。完整报告交付前read→review→deliver。\n'
 p=staged/'.opencode/skills/liuren/daliuren/SKILL.md';p.parent.mkdir(parents=True,exist_ok=True);p.write_text(skill,encoding='utf-8')
 config=load(ROOT/'opencode.json');agent=config['agent']['liuren'];agent['description']='63动态认知与完整专业研判；独立裁决、实质核对、全文交付。'
 agent['prompt']='只认.opencode/liuren-active.json。先tool_help(workflow)确认就绪，读judgment-core/adjudication/cognitive-professional和本问专项；report交付前读。保留原问/当事人/阶段/成功标准；使用可信全盘。基础准备完成后liuren_cognitive初始化，持续context→模型诊断→合法行动→回执更新，专业义务固定，路径可变。packet保存中性材料，一名独立裁决者；完整领取后五项review，具体违规原会话一次recheck，忠实完整交付。原问需要的分数/名次/应期必须有据处理。不得因未来出旬/填空/月令转旺转衰取消原盘状态或双向翻转成败；依原盘看未来和应期保留。普通占断禁两库与旧答案，原书按缺口查。专业原则由绑定正文控制，程序不选类、不裁成败。'
 perm=agent['permission']
 for name in ['liuren_cognitive','liuren_adjudication_packet','liuren_adjudication_result','task_result']:perm[name]='allow'
 perm.setdefault('task',{})['liuren-adjudicator']='allow'
 for prefix in [RUNTIME.as_posix()+'/*',str(RUNTIME)+'\\*',f'runtime/liuren/{RELEASE}/*',f'runtime\\liuren\\{RELEASE}\\*']:perm['read'][prefix]='allow'
 dump(staged/'opencode.json',config)
 slim=load(ROOT/'.opencode/oh-my-opencode-slim.jsonc');slim['agents']['liuren-adjudicator']['prompt']+='\n63动态合同：读cognitive-professional。原盘状态不可由未来出旬、填空、月令转旺转衰取消，禁止未来转吉/转凶反写成败。依原盘论未来应期保留。依当前证据裁最强反证和制救，禁止固定权重或数票。旧报告/review不为前提变更后的新报告背书。提交前用liuren_cognitive request/decide处理具体证据缺口，并授权submit动作；宿主仅采用本裁决者结构化专业结果与公开报告。\n';slim['agents']['liuren-adjudicator']['permission']['liuren_cognitive']='allow';dump(staged/'.opencode/oh-my-opencode-slim.jsonc',slim)
 # Freeze every modified shared implementation into the reviewable candidate.
 for src in (OUT/'source-before').rglob('*'):
  if src.is_file():
   rel=src.relative_to(OUT/'source-before')
   if rel.parts[0]=='tools' or rel.as_posix().startswith('.opencode/plugins/'):
    (staged/rel).parent.mkdir(parents=True,exist_ok=True);shutil.copy2(ROOT/rel,staged/rel)
 # Bind staged configuration, not the still-active 62 configuration.
 for f in contract['sourceHashes']:
  if (staged/f).is_file():contract['sourceHashes'][f]=sha(staged/f)
 dump(RUNTIME/'loader-contract.json',contract)
 register=load(BASE/'references/confirmed-policy-register.json');register['release']=RELEASE
 for rule in register['rules']:
  if rule['id']=='U10':rule['revision']='63-original-chart-temporal-invariant';rule['authority']='用户2026-11-16明确修正；未来转吉/凶均不得取消原盘状态或翻转成败；依原盘论未来与应期保留'
 dump(RUNTIME/'references/confirmed-policy-register.json',register)
 files={p.relative_to(RUNTIME).as_posix():sha(p) for p in sorted(RUNTIME.rglob('*')) if p.is_file() and p.name!='manifest.json'};manifest['files']=files;manifest['version']=identity(files);dump(RUNTIME/'manifest.json',manifest)
 pointer.update(release=RELEASE,status='candidate',runtime=RUNTIME.relative_to(ROOT).as_posix(),methodVersion=manifest['version'],previousRelease='20261115-class-selection-62',defaultMode='cognitive-professional',localOnlyActivation=True)
 pointer['classSelectionTrial']['enabled']=False;pointer['classSelectionTrial']['adjudicationEnabled']=True;pointer['classSelectionTrial']['quantityEnabled']=True;pointer['classSelectionTrial']['timingEnabled']=True
 pointer['classSelectionTrial']['directAnswer']=False;pointer['classSelectionTrial']['decisionBasis']['enabled']=False
 pointer['cognitiveRuntime']={'enabled':True,'schema':'liuren-cognitive-runtime-v1','entry':'tools/liuren-cognitive.mjs','tool':'liuren_cognitive','ordinaryLibraries':False,'hostIdentity':'OpenCode verified context; Codex CLI unavailable fail-closed','predictiveValidationCount':0}
 for f in list(pointer['workflowImplementation']):
  if (ROOT/f).is_file():pointer['workflowImplementation'][f]=sha(staged/f) if (staged/f).is_file() else sha(ROOT/f)
 for f,h in contract['sourceHashes'].items():
  if f.startswith('tools/cognitive-runtime/') or f.startswith('tools/liuren-cognitive-professional/') or f in ['tools/liuren-cognitive.mjs','tools/liuren-cognitive-host.mjs','tools/liuren-cognitive-capabilities.mjs','tools/liuren-cognitive-evaluate.mjs','tools/liuren-cognitive-research.mjs','tools/liuren-cognitive-research-backend.py']:pointer['workflowImplementation'][f]=h
 for f in pointer['files']:pointer['files'][f]=sha(staged/'.opencode/skills'/f) if (staged/'.opencode/skills'/f).is_file() else sha(ROOT/'.opencode/skills'/f)
 for f in pointer.get('bookRetrieval',{}).get('files',{}):pointer['bookRetrieval']['files'][f]=sha(staged/f) if (staged/f).is_file() else sha(ROOT/f)
 dump(staged/'.opencode/liuren-active.json',pointer)
 dump(OUT/'build.json',{'release':RELEASE,'runtime':str(RUNTIME),'methodVersion':manifest['version'],'professionalPolicyPresent':policy_path.exists(),'activeChanged':False,'modelsCalled':0,'predictiveValidationCount':0})
 return verify()

def verify():
 manifest=load(RUNTIME/'manifest.json');p=load(OUT/'candidate/.opencode/liuren-active.json');errors=[]
 for f,h in manifest['files'].items():
  if not (RUNTIME/f).is_file() or sha(RUNTIME/f)!=h:errors.append('runtime:'+f)
 if identity(manifest['files'])!=manifest['version'] or p['methodVersion']!=manifest['version']:errors.append('manifest identity')
 if '尚未到位' in (RUNTIME/'references/cognitive-professional.md').read_text('utf-8'):errors.append('professional policy missing')
 for f,h in p['workflowImplementation'].items():
  if sha(OUT/'candidate'/f if (OUT/'candidate'/f).is_file() else ROOT/f)!=h:errors.append('implementation:'+f)
 result={'ok':not errors,'errors':errors,'release':RELEASE,'activeRelease':load(ROOT/'.opencode/liuren-active.json')['release'],'runtimeFiles':len(manifest['files']),'predictiveValidationCount':0}
 dump(OUT/'verification.json',result);return result

def activate():
 result=verify()
 if not result['ok']:raise ValueError('candidate verification failed: '+str(result['errors']))
 staged=OUT/'candidate';before=OUT/'before';destinations=[p.relative_to(staged) for p in staged.rglob('*') if p.is_file()]
 if before.exists():raise ValueError('activation backup exists; use rollback or explicit next release')
 for rel in destinations:
  dest=ROOT/rel
  if dest.exists():(before/rel).parent.mkdir(parents=True,exist_ok=True);shutil.copy2(OUT/'source-before'/rel if (OUT/'source-before'/rel).is_file() else dest,before/rel)
 dump(OUT/'activation-files.json',[{'path':str(r),'candidate':sha(staged/r),'before':sha(before/r) if (before/r).exists() else None} for r in destinations])
 for rel in sorted(destinations,key=lambda r:r.name=='liuren-active.json'):
  (ROOT/rel).parent.mkdir(parents=True,exist_ok=True);shutil.copy2(staged/rel,ROOT/rel)
 return {'activated':RELEASE,'scope':'local files; restart OpenCode; no server deployment'}

def rollback():
 rows=load(OUT/'activation-files.json');blocked=[]
 for row in rows:
  dest=ROOT/row['path']
  if not dest.is_file() or sha(dest)!=row['candidate']:blocked.append(row['path'])
 if blocked:raise ValueError('local edits since activation; refusing overwrite: '+str(blocked))
 for row in sorted(rows,key=lambda x:Path(x['path']).name=='liuren-active.json'):
  if row['before'] is not None:shutil.copy2(OUT/'before'/row['path'],ROOT/row['path'])
 return {'rolledBack':True,'runtimeRetained':str(RUNTIME),'historicalTasksChanged':False}

def install_skill():
 installed=Path.home()/'.codex/skills/daliuren-codex/SKILL.md';source=ROOT/'integrations/codex/daliuren-codex/SKILL.md';baseline=OUT/'source-before/integrations/codex/daliuren-codex/SKILL.md'
 record=OUT/'global-skill-install.json'
 if record.exists():
  old=load(record)
  if sha(installed)==old['afterSha256']:return {'installed':True,'alreadyCurrent':True,'sha256':old['afterSha256']}
  raise ValueError('installed skill differs since recorded install; refusing overwrite')
 if sha(installed)!=sha(baseline):raise ValueError('installed skill differs from inspected baseline; refusing overwrite')
 backup=OUT/'global-skill-before/SKILL.md';backup.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(installed,backup)
 before=sha(installed);shutil.copy2(source,installed)
 dump(record,{'installedPath':str(installed),'beforeSha256':before,'afterSha256':sha(installed),'backup':str(backup),'scope':'only daliuren-codex SKILL.md; no other global configuration changed'})
 return {'installed':True,'path':str(installed),'sha256':sha(installed)}

def rollback_skill():
 row=load(OUT/'global-skill-install.json');installed=Path(row['installedPath'])
 if sha(installed)!=row['afterSha256']:raise ValueError('global skill changed after installation; refusing overwrite')
 shutil.copy2(row['backup'],installed);return {'globalSkillRestored':True,'sha256':sha(installed)}

if __name__=='__main__':
 parser=argparse.ArgumentParser();parser.add_argument('action',choices=['build','verify','activate','rollback','install_skill','rollback_skill']);args=parser.parse_args()
 try:value=globals()[args.action]();print(json.dumps(value,ensure_ascii=False,indent=2));sys.exit(0 if value.get('ok',True) else 1)
 except Exception as e:print(json.dumps({'ok':False,'error':str(e)},ensure_ascii=False));sys.exit(1)
