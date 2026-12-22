// Exercise the real project codec and local saves in two isolated browsers.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {deflateRawSync, deflateSync} = require('node:zlib');
const read = file => fs.readFileSync(path.join(__dirname,'src',file+'.js'),'utf8');
const ui = read('06-ui');
const code = [
  ...['survey','03-state','03b-renovated','budget-scenario','project-storage','gulv-rom','share-data','share-project'].map(read),
  ui.slice(ui.indexOf('const LS ='),ui.indexOf('function newDesign(')),
  'let state = {v:STATE_VERSION, surveyVersion:SURVEY_VERSION, settings:{...SETTINGS}, walls:survey.walls,',
  '  rooms:[{id:"r_dining",name:"Spisestue",anchor:[4.6,2]}],',
  '  items:[{id:"myChair",type:"chair",x:4,z:2,rot:0,w:.44,d:.51,h:.92}]};',
  'let history=[], future=[], lastSnap=null;',
  'store.active="local"; store.designs=[{id:"local",name:"Mørk eik"}]; saveNow();',
  '({store,get state(){return state},makeProject,projectToken,decodeProject,readProjectLink,checkedProject,',
  'installProject,selectedProjectPrefix,shareLimit,shareLinkLimit,floorKey,survey,shareBase,readIndex})'
].join('\n');

function browser(address) {
  const data = new Map();
  const localStorage = {
    get length(){return data.size;}, key:i=>[...data.keys()][i],
    getItem:key=>data.get(key) ?? null, removeItem:key=>data.delete(key),
    setItem(key,value) {
      if (this.reject?.(key,value)) throw Error('Quota exceeded');
      data.set(key,value);
    }
  };
  const noop = () => {};
  const api = vm.runInNewContext(code,{
    localStorage, Blob, Response, TextEncoder, TextDecoder, CompressionStream, DecompressionStream, atob, btoa,
    URL, fetch:async()=>({json:async()=>({address})}),
    crypto:require('node:crypto').webcrypto, Date:{now:()=>1000}, clearTimeout,
    CAT:{chair:{}}, view:{}, LAMPS_ON:{}, FILM:{}, $:noop, afterReplace:noop, toast:noop,
    addEventListener:noop, document:{addEventListener:noop}
  });
  return {api,data,localStorage};
}

module.exports = async function checkShare() {
  const {api:sender,data} = browser(), {api:receiver,data:target,localStorage} = browser();
  const wifi = 'http://192.168.1.2:8778/abcdefghijklmnopqrstuv/';
  const local = 'http://127.0.0.1:8765/?room=bed#old';
  assert.equal(await browser(wifi).api.shareBase(local),wifi);
  assert.equal(await browser('https://example.com/').api.shareBase(local),'https://mor-smes-veg.vercel.app/');
  assert.equal(await sender.shareBase(wifi+'?room=bed#old'),wifi);
  assert.equal(await sender.shareBase('https://example.org/plan/?shots=1#old'),'https://example.org/plan/');
  const geometry = sender.floorKey({...sender.survey.guide,border:true});
  const trial = 'palermo.prove.v2.'+geometry;
  const records = {
    calibration:{ceilH:2.55}, budgetState:{diy:{floor:true},rooms:{r_living:false}},
    'palermo.kjokken.v1':{shift_soverom2:'-5,5',border:true},
    'walk.v1':{format:'msv-palermo-v1',measurements:[{id:'wide',mm:1935,source:'manual'}]},
    'palermo.60002246.v1':{waste:'15 %',product:true}, 'guide.checks.v1':{r1:true},
    'palermo.kjokken.v1.resume':{url:'#stue-1',geometry}, [trial]:['A1','B2']
  };
  for(const [k,v] of Object.entries(records)) data.set('msv11c.'+k,JSON.stringify(v));
  data.set('msv11c.quotes',JSON.stringify([{id:'kitchen',vendor:'Privat',amount:55000,status:'received'}]));
  data.set('msv11c.theme','dark');
  data.set('msv11c.set.p1234567.quotes','unrelated');
  data.set('msv11c.d.second',data.get('msv11c.d.local'));
  sender.state.items[0].x=4.72; // pending edit newer than the saved copy
  const selected = [...sender.store.designs,{id:'second',name:'Lys eik'}];
  const full = sender.makeProject(selected,true);
  assert.deepEqual(Object.keys(full.data).sort(),Object.keys(records).sort());
  assert.ok(!JSON.stringify(full).includes('Privat'));
  assert.equal(Object.keys(sender.makeProject(selected,false,true).data).length,0);
  const token = await sender.projectToken(sender.makeProject(selected,true,true));
  const project = await receiver.readProjectLink('#prosjekt='+token);
  assert.equal(project.data.quotes[0].vendor,'Privat');
  assert.equal(project.data.budgetState.diy.floor,true);
  assert.equal(project.data.budgetState.rooms.r_living,false);
  assert.deepEqual(structuredClone(project.plans.map(p=>p.state.items[0].x)),[4.72,4]);
  assert.equal(project.plans[0].name,'Mørk eik');
  const legacy = Buffer.from(JSON.stringify({v:1,name:'Før',state:sender.state}));
  for(const [mode,bytes] of [['p',legacy],['z',deflateRawSync(legacy)]]) {
    const copy = await receiver.readProjectLink('#design='+mode+'.'+bytes.toString('base64url'));
    assert.equal(copy.plans[0].name,'Før');
    assert.equal(copy.plans[0].state.items[0].x,4.72);
  }

  const before = new Map(target);
  for(const invalid of [{active:'local'},{'d.local':{}},{calibration:{ceilH:100}},{[trial]:['unknown']}]) {
    assert.throws(()=>receiver.checkedProject({...project,data:invalid}));
  }
  const huge = 'x'.repeat(receiver.shareLimit+1);
  await assert.rejects(sender.projectToken(huge));
  await assert.rejects(receiver.decodeProject('p.'+'a'.repeat(receiver.shareLinkLimit)));
  await assert.rejects(receiver.decodeProject('d.'+deflateSync(JSON.stringify(huge)).toString('base64url')),/for stort/);
  assert.deepEqual(target,before);

  // Fail after project data has been staged and then after writing the new index.
  for (const fail of [k=>k.startsWith('msv11c.d.p'),(k,v)=>k==='msv11c.active' && v!=='local']) {
    localStorage.reject=fail;
    assert.throws(()=>receiver.installProject(project),/lagre/);
    assert.deepEqual(target,before);
    assert.equal(receiver.store.active,'local');
    assert.equal(receiver.store.designs.length,1);
    assert.equal(receiver.state.items[0].x,4);
  }
  localStorage.reject=null;
  const rows = receiver.installProject(project), prefix = receiver.selectedProjectPrefix();
  assert.equal(rows.length,2);
  assert.equal(rows[0].project,rows[1].project);
  assert.notEqual(rows[0].name,'Mørk eik');
  assert.notEqual(prefix,'msv11c.');
  assert.equal(receiver.state.items[0].x,4.72);
  assert.equal(target.get('msv11c.d.local'),before.get('msv11c.d.local'));
  for(const [k,v] of Object.entries(project.data)) assert.equal(target.get(prefix+k),JSON.stringify(v));
  assert.equal(JSON.stringify(receiver.makeProject(rows,true).data),JSON.stringify(full.data));
  target.delete('msv11c.index');
  assert.equal(receiver.readIndex().find(d=>d.id===rows[0].id).project,rows[0].project);
  console.log('  ok: Project links, private quotes, legacy designs, import limits, isolated copies and storage rollback');
};
