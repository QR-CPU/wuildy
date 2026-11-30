'use strict';
// Installs the actual EXE into an owned path; never points at an existing user's installation.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {execFile}=require('node:child_process'),{promisify}=require('node:util'),{DatabaseSync}=require('node:sqlite');
const run=promisify(execFile),root=path.resolve(__dirname,'..'),output=path.join(root,'output/releases');
const version=process.argv.find(arg=>arg.startsWith('--version='))?.slice('--version='.length)||require('../package.json').version;
if(!/^\d+\.\d+\.\d+$/.test(version))throw Error('Invalid installer version');
const installer=path.join(output,'installers/WordMaster-'+version+'-Windows-x64-Setup.exe');
const reportFile=path.join(output,'installer-'+version+'-acceptance.json');
function assert(ok,message){if(!ok)throw Error(message);}
function digest(file){
 const db=new DatabaseSync(file,{readOnly:true});
 try{return crypto.createHash('sha256').update(JSON.stringify(db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all().map(({name})=>[name,db.prepare('SELECT * FROM "'+name.replaceAll('"','""')+'" ORDER BY rowid').all()]))).digest('hex');}finally{db.close();}
}
async function launch(directory){
 const {stdout}=await run(path.join(directory,'WordMaster.exe'),['--headless'],{cwd:directory,windowsHide:true,timeout:60000});
 const result=JSON.parse(stdout.trim());assert(result.ready&&result.processId,'Installed launcher did not start a fresh service');return result;
}
async function halt(directory){await run(path.join(directory,'WordMaster.exe'),['--headless','--stop'],{cwd:directory,windowsHide:true,timeout:25000});}
async function main(){
 assert(process.platform==='win32','Windows required');
 if(process.argv.includes('--uninstall')){
  const report=JSON.parse(fs.readFileSync(reportFile)),directory=path.resolve(report.directory);
  assert(path.dirname(directory).startsWith(output+path.sep)&&path.basename(path.dirname(directory)).startsWith('installer-qa-'),'Not an owned installer QA directory');
  const beforeUninstall=digest(path.join(directory,'data/wordmaster.db'));
  await run(path.join(directory,'unins000.exe'),['/VERYSILENT','/SUPPRESSMSGBOXES','/NORESTART','/LOG='+path.join(path.dirname(directory),'uninstall.log')],{windowsHide:true,timeout:180000});
  // Inno's uninstaller may hand off to its temporary copy.
  for(let i=0;i<100&&fs.existsSync(path.join(directory,'WordMaster.exe'));i++)await new Promise(resolve=>setTimeout(resolve,100));
  assert(!fs.existsSync(path.join(directory,'WordMaster.exe')),'Uninstall left application EXE');
  assert(fs.readFileSync(path.join(directory,'data/installer-retention.txt'),'utf8')==='retain user files','Uninstall removed data marker');
  assert(digest(path.join(directory,'data/wordmaster.db'))===beforeUninstall,'Uninstall changed learning database');
  report.uninstall={applicationRemoved:true,learningDataRetained:true,customFilesRetained:true};
  fs.writeFileSync(reportFile,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));return;
 }
 const resume=process.argv.find(arg=>arg.startsWith('--resume='))?.slice('--resume='.length);
 const {stdout:registry}=await run('powershell.exe',['-NoProfile','-Command',"Test-Path 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\{79740D88-6949-4709-94D1-92E80CA72748}_is1'"],{windowsHide:true});
 assert(resume||registry.trim()==='False','An installed copy is registered; do not replace its uninstall registration during QA');
 const parent=resume?path.resolve(resume):fs.mkdtempSync(path.join(output,'installer-qa-')),directory=path.join(parent,'墨词 安装验证');
 assert(path.dirname(parent)===output&&path.basename(parent).startsWith('installer-qa-'),'Not an owned installer QA directory');
 async function install(name){
  await run(installer,['/VERYSILENT','/SUPPRESSMSGBOXES','/NORESTART','/DIR='+directory,'/GROUP=Moci QA '+path.basename(parent),'/TASKS=!desktopicon','/LOG='+path.join(parent,name+'.log')],{windowsHide:true,timeout:180000});
 }
 if(resume)await halt(directory);else await install('fresh');
 const manifest=JSON.parse(fs.readFileSync(path.join(directory,'release-manifest.json')));
 for(const file of manifest.files){
  assert(!/\.(db|sqlite|sqlite3)(-|$)/i.test(file.path),'Personal database in payload');
  const target=path.resolve(directory,file.path);assert(target.startsWith(directory+path.sep),'Unsafe manifest path');
  const data=fs.readFileSync(target);assert(data.length===file.bytes&&crypto.createHash('sha256').update(data).digest('hex')===file.sha256,'Installed payload mismatch: '+file.path);
 }
 if(!resume)assert(!fs.existsSync(path.join(directory,'data/wordmaster.db')),'Installation contains a prepopulated user database');
 const first=await launch(directory),base='http://127.0.0.1:'+first.port;
 for(const page of ['/','/practice/','/adventure/journey.html','/adventure/battle.html?preview=1','/adventure/ending.html'])assert((await fetch(base+page)).ok,'Installed page failed: '+page);
 const cinema=await(await fetch(base+'/api/cinema/bt')).json();assert(cinema.available.downloader&&cinema.available.processor&&cinema.jobs.length===0,'Cinema runtime missing or personal download jobs included');
 const catalog=await(await fetch(base+'/practice/cinema/catalog.json')).json();
 const sources=Array.isArray(catalog)?catalog:catalog.btSources;
 assert(sources.length===5,'Installed film catalogue missing');
 await halt(directory);
 const database=path.join(directory,'data/wordmaster.db'),db=new DatabaseSync(database);
 assert(db.prepare('SELECT COUNT(*) n FROM progress').get().n===0,'Fresh install has learning progress');
 const word=db.prepare('SELECT id FROM words ORDER BY id LIMIT 1').get().id;
 db.prepare('INSERT INTO progress(word_id,correct,wrong,streak,last_review,next_due) VALUES(?,3,1,2,?,?)').run(word,'2026-11-10 12:00:00','2026-11-12 12:00:00');
 db.prepare('INSERT INTO wordbooks(name,is_builtin) VALUES(?,0)').run('安装升级验收词袋');db.close();
 fs.writeFileSync(path.join(directory,'data/installer-retention.txt'),'retain user files');
 const before=digest(database),beforeUpgrade=await launch(directory);
 await install('upgrade-while-running');
 assert(digest(database)===before,'Overlay upgrade changed saved rows');
 assert(fs.readFileSync(path.join(directory,'data/installer-retention.txt'),'utf8')==='retain user files','Overlay upgrade removed custom data');
 const reopened=await launch(directory);
 assert(digest(database)===before,'Upgrade reopen changed saved rows');
 const report={version:manifest.version,installer,directory,filesVerified:manifest.files.length,fresh:{noDatabaseInPayload:true,noInitialProgress:true,cinemaRuntimeIncluded:true,personalCinemaJobs:0},
  upgrade:{runningServiceClosed:true,oldPid:beforeUpgrade.processId,allRowsUnchanged:true,customFilesRetained:true},
  databaseDigest:before,browserPreview:{url:'http://127.0.0.1:'+reopened.port,processId:reopened.processId},uninstall:null};
 fs.writeFileSync(reportFile,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report,null,2));
}
main().catch(error=>{console.error(error);process.exitCode=1;});
