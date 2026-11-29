export async function runConversation({services,message,profile,history,documents,facts,signal,onProgress=()=>{}}){
  onProgress('thinking');
  const plan=await services.plan({message,profile,history,documents},signal);
  const needsResearch=plan.needsResearch!==false;
  let research={sources:[],query:null,warning:null};
  if(needsResearch){onProgress('researching');try{research=await services.research({...plan,state:profile?.state},signal);}catch(error){if(signal?.aborted)throw error;research={sources:[],query:null,warning:error.status?error.message:'Official-source research could not be completed.'};}}
  onProgress('thinking');
  const result=await services.answer({message,history,profile,sources:research.sources,documents,confirmedFacts:facts,direct:needsResearch?null:plan.direct},signal);
  return {...result,sources:research.sources.map(({content,...source})=>source),researchUsed:needsResearch,researchWarning:research.warning||null,query:research.query,createdAt:new Date().toISOString()};
}
