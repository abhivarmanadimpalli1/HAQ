import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createApp } from '../server.mjs';
import { fields } from '../lib/domain.mjs';

test('saved pension journey, authorization, stale updates and approval invalidation', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'haqvoice-test-'));
  let server = createApp({directory}); await new Promise(r => server.listen(0,'127.0.0.1',r));
  let base = `http://127.0.0.1:${server.address().port}`;
  const request = async (path, body, cookie, method) => {
    const res = await fetch(base+'/api/v1'+path, { method:method || (body?'POST':'GET'), headers:{'Content-Type':'application/json','X-HaqVoice-Request':'1',...(cookie?{cookie}:{})},...(body?{body:JSON.stringify(body)}:{}) });
    return { res, data:res.headers.get('content-type')?.includes('application/json')?await res.json():await res.text() };
  };
  try {
    const guest = await request('/guest-sessions',{}); const cookie = guest.res.headers.get('set-cookie').split(';')[0];
    const other = await request('/guest-sessions',{}); const cookieB = other.res.headers.get('set-cookie').split(';')[0];
    assert.equal((await request('/cases',{storageConsent:false},cookie)).res.status,400);
    let {data:c} = await request('/cases',{storageConsent:true,locale:'te'},cookie);
    assert.equal(c.status,'intake');
    assert.equal((await request(`/cases/${c.id}`,null,cookieB)).res.status,404);
    assert.equal((await request(`/cases/${c.id}/plan`,{version:c.version},cookie)).res.status,400);
    const id=c.id;
    const turn={version:c.version,text:'నాకు మూడు నెలలుగా పెన్షన్ రావడం లేదు.',turnId:'stable-turn-1'};
    c=(await request(`/cases/${id}/turns`,turn,cookie)).data;
    const duplicate=(await request(`/cases/${id}/turns`,turn,cookie)).data;
    assert.equal(duplicate.turns.length,1);assert.equal(duplicate.version,c.version);
    const values=['Kakinada','Andhra Pradesh','Old-age pension','3 months','August 2026',''];
    const facts=Object.fromEntries(fields.map((key,i)=>[key,{value:values[i],confirmed:!!values[i]}]));
    assert.equal((await request(`/cases/${id}/facts`,{version:1,facts},cookie)).res.status,409);
    c=(await request(`/cases/${id}/facts`,{version:c.version,facts},cookie)).data;
    c=(await request(`/cases/${id}/plan`,{version:c.version},cookie)).data;
    assert.match(c.plan.cause,/Unknown/);assert.deepEqual(c.plan.sources,[]);
    c=(await request(`/cases/${id}/draft`,{version:c.version},cookie)).data;
    assert.match(c.draft.content,/Kakinada/);assert.match(c.draft.content,/Not confirmed/);
    assert.equal((await request(`/cases/${id}/export`,{version:c.version},cookie)).res.status,400);
    assert.equal((await request(`/cases/${id}/approve`,{version:c.version,hash:'wrong'},cookie)).res.status,409);
    c=(await request(`/cases/${id}/approve`,{version:c.version,hash:c.draft.hash},cookie)).data;
    c=(await request(`/cases/${id}/export`,{version:c.version},cookie)).data;
    assert.equal(c.status,'prepared');assert.notEqual(c.status,'submitted');
    const download=await request(`/cases/${id}/download`,null,cookie);assert.equal(download.res.status,200);assert.match(download.data,/NOT SUBMITTED/);
    assert.equal((await request(`/cases/${id}/download`,null,cookieB)).res.status,404);
    c=(await request(`/cases/${id}/edit-draft`,{version:c.version,content:c.draft.content+'\nReviewed correction.'},cookie)).data;
    assert.equal(c.draft.approvedHash,null);assert.equal((await request(`/cases/${id}/download`,null,cookie)).res.status,403);
    await new Promise(r=>server.close(r));
    server=createApp({directory});await new Promise(r=>server.listen(0,'127.0.0.1',r));base=`http://127.0.0.1:${server.address().port}`;
    c=(await request(`/cases/${id}`,null,cookie)).data;assert.match(c.draft.content,/Reviewed correction/);
    assert.equal((await request(`/cases/${id}/documents`,{version:c.version,name:'bad.png',documentConsent:true,base64:Buffer.from('<script>bad</script>').toString('base64')},cookie)).res.status,400);
    c=(await request(`/cases/${id}/documents`,{version:c.version,name:'synthetic.pdf',documentConsent:true,base64:Buffer.from('%PDF-1.4\nsynthetic').toString('base64')},cookie)).data;
    assert.equal(c.documents[0].status,'quarantined');assert.equal(c.draft,null);
    assert.equal((await fetch(base+'/data/quarantine/'+c.documents[0].id)).status,404);
    assert.equal((await request(`/cases/${id}/submitted`,{version:c.version},cookie)).res.status,404);
    assert.equal((await request(`/cases/${id}`,null,cookie,'DELETE')).res.status,200);
    assert.equal((await request(`/cases/${id}`,null,cookie)).res.status,404);
    const csrf=await fetch(base+'/api/v1/cases',{method:'POST',headers:{'Content-Type':'application/json',cookie},body:'{}'});assert.equal(csrf.status,403);
  } finally {await new Promise(r=>server.close(r));await rm(directory,{recursive:true,force:true});}
});
test('production startup fails closed',()=>{const old=process.env.APP_MODE;process.env.APP_MODE='production';try{assert.throws(()=>createApp(),/Production is blocked/);}finally{if(old===undefined)delete process.env.APP_MODE;else process.env.APP_MODE=old;}});

