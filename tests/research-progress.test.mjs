import test from 'node:test';
import assert from 'node:assert/strict';
import {createProviders} from '../lib/providers.mjs';
import {runConversation} from '../lib/conversation.mjs';

test('research progress follows actual provider execution and direct replies skip research',async()=>{
  const stages=[];
  const services={
    plan:async()=>({needsResearch:true,topic:'documents'}),
    research:async()=>{assert.equal(stages.at(-1),'researching');return {sources:[]};},
    answer:async()=>{assert.equal(stages.at(-1),'thinking');return {answer:'No verified rules found.'};}
  };
  await runConversation({services,message:'Documents?',history:[],documents:[],facts:{},profile:{},onProgress:stage=>stages.push(stage)});
  assert.deepEqual(stages,['thinking','researching','thinking']);
  stages.length=0;
  services.plan=async()=>({needsResearch:false,direct:{answer:'Hello'}});
  services.research=async()=>assert.fail('Direct replies must not research');
  await runConversation({services,message:'Hello',history:[],documents:[],facts:{},profile:{},onProgress:stage=>stages.push(stage)});
  assert.deepEqual(stages,['thinking','thinking']);
});

test('a failed scrape cannot promote a search snippet into official evidence',async()=>{
  const services=createProviders({env:{FIRECRAWL_API_KEY:'test-only'},fetcher:async(url)=>{
    if(url.endsWith('/search'))return Response.json({success:true,data:{web:[{url:'https://ap.gov.in/service',title:'Official service',description:'A plausible search snippet that is long enough but is not a retrieved government page.'}]}});
    return Response.json({success:false},{status:503});
  }});
  const result=await services.research({topic:'documents',state:'Andhra Pradesh'});
  assert.deepEqual(result.sources,[]);
  assert.match(result.warning,/could not be read/i);
});
