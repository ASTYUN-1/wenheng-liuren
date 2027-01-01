"""Explicit research-only index adapter. Returns locators, never old judgments/outcomes."""
import json,sys,hashlib,uuid
from pathlib import Path
from case_retrieval import ensure_index as cases_index,retrieve as cases_query
from experience_retrieval import ensure_index as experience_index,retrieve as experience_query
ROOT=Path(__file__).resolve().parents[1]
def run(q):
 if q.get('mode')!='research' or q.get('researchAuthorized') is not True or q.get('blind') is not True or not isinstance(q.get('excludedCaseIds'),list):raise ValueError('explicit blinded research authorization required')
 limit=q.get('limit',6)
 if not isinstance(limit,int) or not 1<=limit<=20:raise ValueError('limit 1..20 required')
 results=[]
 if 'original_case' in q['sourceTypes']:
  index=cases_index();v=cases_query(index,q.get('query',''),limit=limit,exclude=q['excludedCaseIds'])
  for row in v['results']:
   c=row['case'];u=row['unit'];loc=u.get('question_location',{})
   results.append({'source_type':'original_case','source_id':c['id'],'canonical_source_id':row['source_group'],'case_id':c['id'],'locator':c['source']+':'+str(loc.get('line_start',1)),'conditions':['仅定位候选，原方法适用条件尚未审读'],'limitations':['metadata-only；旧断语、反馈、答案及题目原文不进入模型上下文','同案关联可能不完整，须独立审查来源身份'],'contains_outcome':False,'index_fingerprint':v.get('index_fingerprint'),'relevance_score':row['relevance_score']})
 if 'experience' in q['sourceTypes']:
  index=experience_index();v=experience_query(index,q.get('query',''),limit=limit,exclude=q['excludedCaseIds'])
  for row in v['results']:
   e=row['entry']
   if any(x and x in ' '.join(e.get('case_refs',[])) for x in q['excludedCaseIds']):continue
   results.append({'source_type':'experience','source_id':e['id'],'canonical_source_id':row['source_group'],'locator':e['source']+':'+str(e.get('line_start',1)),'conditions':['仅定位候选；原方法条件、排除、反证待受控审读'],'limitations':['metadata-only；旧AI解释、称验、总结与反馈均未作为专业证据传入','索引/hash通过不证明语义精读、适用性或预测有效'],'contains_outcome':False,'relevance_score':row['relevance_score']})
 for row in results:
  row['sealed_evaluation']=False
  row.setdefault('case_id',None)
 excluded=set(q['excludedCaseIds'])
 results=[row for row in results if not excluded.intersection(str(value) for key in ['source_id','canonical_source_id','case_id','locator'] for value in [row.get(key)] if value is not None)]
 if q.get('blind'):
  mappings=[]
  for row in results:
   original={key:row.get(key) for key in ['source_id','canonical_source_id','case_id','locator']}
   opaque=lambda value,prefix:prefix+'-'+hashlib.sha256(str(value).encode('utf-8')).hexdigest()[:24]
   row['source_id']=opaque(original['source_id'],'source')
   row['canonical_source_id']=opaque(original['canonical_source_id'],'group')
   row['case_id']=opaque(original['case_id'],'case') if original['case_id'] is not None else None
   row['locator']=opaque(original['locator'],'locator')
   row['limitations'].append('blind定位为opaque ID；真实路径仅保留宿主独立映射，不传入待测模型')
   mappings.append({'opaque_source_id':row['source_id'],'original':original})
  results=[row for row in results if not excluded.intersection(str(row.get(key)) for key in ['source_id','canonical_source_id','case_id','locator'] if row.get(key) is not None)]
  folder=ROOT/'output/liuren-cognitive-research/private-source-maps';folder.mkdir(parents=True,exist_ok=True)
  with (folder/(str(uuid.uuid4())+'.json')).open('x',encoding='utf-8') as target:json.dump({'schema':'liuren-research-host-source-map-v1','mappings':mappings},target,ensure_ascii=False,indent=2)
 return results
if __name__=='__main__':
 try:print(json.dumps(run(json.load(sys.stdin)),ensure_ascii=False))
 except Exception as e:print(json.dumps({'error':str(e)},ensure_ascii=False));sys.exit(1)
