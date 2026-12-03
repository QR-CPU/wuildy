'use strict';
// Release migration checks allow only reviewed schema additions and preserve every existing row.
const {createHash}=require('node:crypto');
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const quote=name=>'"'+name.replaceAll('"','""')+'"';
function snapshot(db){
 const tables=db.prepare("SELECT name,sql FROM sqlite_master WHERE type='table' ORDER BY name").all().map(({name,sql})=>({name,sql,columns:db.prepare('PRAGMA table_info('+quote(name)+')').all(),rows:db.prepare('SELECT * FROM '+quote(name)+' ORDER BY rowid').all()}));
 return {version:db.prepare('SELECT schema_version FROM schema_meta WHERE id=1').get().schema_version,tables};
}
const newTables={
 book_history:{minVersion:12,columns:['book_id','replacement_book_id','reason_json','original_plan_json','archived_at']},
 word_answer_policies:{minVersion:12,columns:['word_id','policy_json','content_sha256']},
 desktop_daily_workload:{minVersion:13,columns:['day','book_id','review_ids_json','new_target','catchup_until','forecast_json','deferred_ids_json','initial_new_ids_json','created_at']},
 worlds:{minVersion:15,columns:['id','name','subtitle','theme','description','map_asset','companion_asset','stage_count','created_at']},
 world_books:{minVersion:15,columns:['world_id','book_id','is_default','easter_egg_json','created_at']},
 world_stage_progress:{minVersion:15,columns:['world_id','stage_no','book_id','rounds_done','total_answered','first_correct','wrong_count','comment_tier','comment_text','cleared_at','updated_at']},
 world_card_collection:{minVersion:15,columns:['world_id','card_slug','count','first_earned_at','last_earned_at']},
 world_card_draws:{minVersion:15,columns:['id','world_id','day','card_slug','rarity','is_duplicate','new_count','pity_sr_before','pity_ur_before','created_at']},
 world_pity_state:{minVersion:15,columns:['world_id','since_sr','since_ur','total_draws']},
 user_achievements:{minVersion:15,columns:['achievement_id','world_id','progress_value','unlocked_at']},
 world_book_stage_progress:{minVersion:16,columns:['world_id','book_id','stage_no','rounds_done','total_answered','first_correct','wrong_count','comment_tier','comment_text','cleared_at','updated_at']},
 user_stat_counters:{minVersion:17,columns:['key','value','updated_at']},
};
const v18WordColumns=[
 {name:'phrases_json',sqlDef:"phrases_json TEXT NOT NULL DEFAULT '[]'",type:'TEXT',notnull:1,dflt_value:"'[]'",rowDefault:'[]'},
 {name:'exam_example',sqlDef:"exam_example TEXT NOT NULL DEFAULT ''",type:'TEXT',notnull:1,dflt_value:"''",rowDefault:''},
 {name:'exam_example_translation',sqlDef:"exam_example_translation TEXT NOT NULL DEFAULT ''",type:'TEXT',notnull:1,dflt_value:"''",rowDefault:''},
 {name:'exam_example_source',sqlDef:"exam_example_source TEXT NOT NULL DEFAULT ''",type:'TEXT',notnull:1,dflt_value:"''",rowDefault:''},
];
const appendColumnsSql=(sql,defs)=>{
 const clause=', '+defs.join(', ');
 if(/,\s*UNIQUE\s*\(/i.test(sql))return sql.replace(/(,\s*UNIQUE\s*\()/i, clause+'$1');
 return sql.replace(/\)(\s*)$/, clause+')$1');
};
const ALLOWED_FROM=[11,12,13,14,15,16,17,18];
const ALLOWED_TO=[12,13,14,15,16,17,18];
function verifyUpgrade(before,after){
 if(!ALLOWED_FROM.includes(before.version)||!ALLOWED_TO.includes(after.version)||after.version<before.version)throw new Error('Unexpected release schema transition');
 const old=new Map(before.tables.map(t=>[t.name,t])),next=new Map(after.tables.map(t=>[t.name,t]));
 for(const [name,table]of old){
  const updated=next.get(name);
  const addsFamiliarMark=name==='progress'&&before.version<14&&after.version>=14;
  const addsWordEnrichment=name==='words'&&before.version<18&&after.version>=18;
  let expectedSql=table.sql;
  let expectedColumns=table.columns;
  if(addsFamiliarMark){
   expectedSql=appendColumnsSql(expectedSql,['familiar_mark TEXT']);
   expectedColumns=[...expectedColumns,{cid:expectedColumns.length,name:'familiar_mark',type:'TEXT',notnull:0,dflt_value:null,pk:0}];
  }
  if(addsWordEnrichment){
   expectedSql=appendColumnsSql(expectedSql,v18WordColumns.map(c=>c.sqlDef));
   expectedColumns=[...expectedColumns,...v18WordColumns.map((c,i)=>({cid:expectedColumns.length+i,name:c.name,type:c.type,notnull:c.notnull,dflt_value:c.dflt_value,pk:0}))];
  }
  if(!updated||expectedSql!==updated.sql||hash(expectedColumns)!==hash(updated.columns))throw new Error('Existing table structure changed: '+name);
  let expected=table.rows;
  if(name==='schema_meta')expected=table.rows.map(row=>row.id===1?{...row,schema_version:after.version}:row);
  else if(addsFamiliarMark)expected=table.rows.map(row=>({...row,familiar_mark:null}));
  else if(addsWordEnrichment)expected=table.rows.map(row=>({...row,phrases_json:'[]',exam_example:'',exam_example_translation:'',exam_example_source:''}));
  if(hash(expected)!==hash(updated.rows))throw new Error('Existing rows changed: '+name);
 }
 for(const [name,table]of next)if(!old.has(name)){
  const spec=newTables[name];
  const allowed=Boolean(spec&&before.version<spec.minVersion&&after.version>=spec.minVersion);
  if(!allowed||table.rows.length||JSON.stringify(table.columns.map(c=>c.name))!==JSON.stringify(spec.columns))throw new Error('Unexpected added table or rows: '+name);
 }
 for(const [name,spec] of Object.entries(newTables))if(after.version>=spec.minVersion&&!next.has(name))throw new Error('Migration table missing: '+name);
 return {from_schema:before.version,to_schema:after.version,existing_tables_checked:old.size,existing_rows_unchanged:true,new_tables_empty:Object.keys(newTables).filter(name=>next.has(name)&&!old.has(name))};
}
function patchedRows(table,patches,key,fields){
 const allowed=new Set(fields),byId=new Map();
 for(const patch of patches){if(!Number.isSafeInteger(patch.id)||patch.id<1||byId.has(patch.id)||!patch.changes||Object.keys(patch.changes).some(field=>!allowed.has(field)))throw Error('Invalid reviewed content update patch');byId.set(patch.id,patch.changes);}
 const seen=new Set(),rows=table.rows.map(row=>{if(!byId.has(row[key]))return row;seen.add(row[key]);return {...row,...byId.get(row[key])};});
 if(seen.size!==byId.size)throw Error('Reviewed content update identity missing');return rows;
}
function verifyContentUpdate(before,after,{words=[],builds=[]}={}){
 if(!ALLOWED_TO.includes(before.version)||after.version!==before.version)throw Error('Content update must follow schema migration');
 const old=new Map(before.tables.map(t=>[t.name,t])),next=new Map(after.tables.map(t=>[t.name,t]));
 if(old.size!==next.size||!old.has('words')||!old.has('vocabulary_builds'))throw Error('Content update changed table identities');
 for(const [name,table]of old){const updated=next.get(name);if(!updated||table.sql!==updated.sql||hash(table.columns)!==hash(updated.columns))throw Error('Content update changed table structure: '+name);
  const expected=name==='words'?patchedRows(table,words,'id',['pos','meaning','phonetic','example','example_translation']):name==='vocabulary_builds'?patchedRows(table,builds,'book_id',['content_version','audit_json']):table.rows;
  if(hash(expected)!==hash(updated.rows))throw Error('Unexpected content update rows: '+name);
 }
 return {schema:after.version,reviewed_word_ids:words.map(p=>p.id),reviewed_build_ids:builds.map(p=>p.id),all_other_rows_unchanged:true,all_table_structures_unchanged:true};
}
module.exports={snapshot,verifyUpgrade,verifyContentUpdate};
