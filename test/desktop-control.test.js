'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net');
const {identity,locations,serve,stop}=require('../app/desktop-control');
const {installationKey}=require('../app/runtime-info');
test('installer control stops only the matching local service with its private token',async t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'moci-control-')),database=path.join(root,'learner.db');
 let control,stops=0;t.after(()=>{control?.dispose();fs.rmSync(root,{recursive:true,force:true});});
 assert.equal(identity(root,database),installationKey(root,database));
 assert.deepEqual(await stop({root,database}),{stopped:false});
 control=await serve({root,database,onStop:()=>{stops++;control.dispose();}});
 const address=locations(root,database),record=JSON.parse(fs.readFileSync(address.record));
 const denied=await new Promise((resolve,reject)=>{
  const socket=net.connect(address.pipe);let answer='';socket.on('error',reject);
  socket.on('connect',()=>socket.write(JSON.stringify({action:'stop',token:'0'.repeat(64)})+'\n'));
  socket.on('data',data=>answer+=data);socket.on('end',()=>resolve(answer.trim()));
 });
 assert.equal(denied,'denied');assert.equal(stops,0);assert.ok(fs.existsSync(address.record));
 assert.deepEqual(await stop({root,database:path.join(root,'different.db')}),{stopped:false});assert.equal(stops,0);
 assert.deepEqual(await stop({root,database}),{stopped:true});assert.equal(stops,1);assert.ok(!fs.existsSync(address.record));
 assert.equal(record.key,address.key);
});
