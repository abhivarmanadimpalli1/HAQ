import {spawnSync} from 'node:child_process';
import {existsSync,mkdirSync,cpSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {parseEnv} from 'node:util';

const root=resolve(import.meta.dirname,'..');
const remote='https://github.com/abhivarmanadimpalli1/HAQ.git';
const destination=resolve(root,'release',`github-upload-${Date.now()}`);
const run=(args,{cwd=destination,optional=false,quiet=false}={})=>{
  const result=spawnSync('git',args,{cwd,encoding:'utf8',stdio:quiet?'pipe':'inherit',windowsHide:true});
  if(result.error)throw new Error('Git could not start. Install Git for Windows and retry.');
  if(result.status&&!optional)throw new Error(`Git ${args[0]} failed. Nothing was force-pushed. Check the error above.`);
  return result;
};
try{
  mkdirSync(resolve(root,'release'),{recursive:true});
  console.log('Cloning the GitHub repository into an isolated upload folder...');
  run(['clone',remote,destination],{cwd:root});
  const hasHistory=run(['rev-parse','--verify','HEAD'],{optional:true,quiet:true}).status===0;
  if(!hasHistory)run(['checkout','-B','main']);
  const entries=['public','lib','scripts','tests','fixtures','examples','.github','server.mjs','package.json','package-lock.json','.gitignore','.env.example','Start-HaqVoice.cmd','Publish-HaqVoice.cmd','README.md','GITHUB-HANDOFF.md','RELEASE-NOTES.md','VOICE-EXPERIENCE.md','VOICE-SETUP.md','HaqVoice-product-specification.md'];
  for(const entry of entries){const from=resolve(root,entry);if(existsSync(from))cpSync(from,resolve(destination,entry),{recursive:true});}
  const pitch=resolve(root,'output/pdf/HaqVoice-Pitch-Deck.pdf');
  if(existsSync(pitch)){mkdirSync(resolve(destination,'output/pdf'),{recursive:true});cpSync(pitch,resolve(destination,'output/pdf/HaqVoice-Pitch-Deck.pdf'));entries.push('output/pdf/HaqVoice-Pitch-Deck.pdf');}
  run(['add','--',...entries]);
  const staged=run(['diff','--cached','--name-only','-z'],{quiet:true}).stdout.split('\0').filter(Boolean);
  const settings=existsSync(resolve(root,'.env'))?parseEnv(readFileSync(resolve(root,'.env'),'utf8')):{};
  const keys=Object.entries(settings).filter(([key,value])=>key.endsWith('_API_KEY')&&value.length>10).map(([,value])=>Buffer.from(value));
  for(const file of staged){
    if(/(^|\/)(\.env|data|node_modules|tmp|release)(\/|$)/.test(file))throw new Error('Private or generated file found in the upload. Upload stopped.');
    const bytes=readFileSync(resolve(destination,file));
    if(keys.some(key=>bytes.includes(key)))throw new Error('A saved API key was found in the upload. Upload stopped.');
  }
  if(!staged.length){console.log('The repository already matches these source files.');process.exit(0);}
  if(run(['config','user.name'],{quiet:true,optional:true}).status)run(['config','user.name','abhivarmanadimpalli1']);
  if(run(['config','user.email'],{quiet:true,optional:true}).status)run(['config','user.email','abhivarmanadimpalli1@users.noreply.github.com']);
  run(['commit','-m','Update HaqVoice conversation workspace and project handoff']);
  console.log('Uploading source and pitch deck. Git may request GitHub sign-in.');
  run(['push','--set-upstream','origin','HEAD']);
  console.log('Uploaded successfully: https://github.com/abhivarmanadimpalli1/HAQ');
}catch(error){console.error(error.message);process.exitCode=1;}
