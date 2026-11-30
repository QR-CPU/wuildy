'use strict';
// Run while the desktop server is stopped. Original files and packages are kept.
// Usage: node scripts/import-cinema-downloads.js <isolated-download-directory> [title]
const fs=require('node:fs'),path=require('node:path');
const {createManager}=require('../app/cinema-bt');
async function main(){
 if(!process.argv[2])throw Error('请提供已完成下载的目录');
 const directory=process.env.WORDMASTER_CINEMA_DIR||path.join(path.dirname(path.resolve(process.env.WORDMASTER_DB_PATH||path.join(__dirname,'../data/wordmaster.db'))),'cinema-bt');
 const index=path.join(directory,'jobs.json');
 if(fs.existsSync(index))fs.copyFileSync(index,index+'.before-import-'+Date.now()+'.bak');
 const manager=createManager({directory});
 try{const job=await manager.importPrepared(path.resolve(process.argv[2]),process.argv[3]);console.log(JSON.stringify({id:job.id,title:job.title,state:job.state,selected:job.selected}));}finally{manager.close();}
}
if(require.main===module)main().catch(error=>{console.error(error.message);process.exitCode=1;});
