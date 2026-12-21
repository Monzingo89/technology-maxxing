import { readFile, writeFile, mkdir, access } from "node:fs/promises";
const key=process.env.ELEVENLABS_API_KEY, voice=process.env.VIDEO_VOICE_ID;
if (!key || voice!=="JBFqnCBsd6RMkjVDRZzb" || process.env.VIDEO_VOICE_MODEL!=="eleven_v4") throw Error("Original configured narrator not available");
const catalog=JSON.parse(await readFile("episodes.json","utf8"));
const jobs=catalog.flatMap(e=>[0,1].map(h=>({e,h})));
let failed=false;
async function synth({e,h}){
  const name=`rendered/${e.id}/${h}`;
  await mkdir(`rendered/${e.id}`,{recursive:true});
  if (await access(name+".json").then(()=>true,()=>false)) return;
  const text=e.scenes.slice(h*3,h*3+3).join(" ");
  const result=await fetch("https://api.elevenlabs.io/v1/text-to-dialogue/with-timestamps?output_format=mp3_44100_128",{
    method:"POST",redirect:"error",signal:AbortSignal.timeout(85000),
    headers:{"content-type":"application/json","xi-api-key":key},
    body:JSON.stringify({inputs:[{text,voice_id:voice}]})
  });
  if(!result.ok) throw Error(`Voice service returned HTTP ${result.status}`);
  const {audio_base64,alignment,normalized_alignment}=await result.json();
  const timing=alignment ?? normalized_alignment;
  if(!timing?.characters?.length || !audio_base64) throw Error("No media alignment");
  await writeFile(name+".mp3",Buffer.from(audio_base64,"base64"),{mode:0o600});
  await writeFile(name+".json",JSON.stringify({text,timing}),{mode:0o600});
  console.log(e.id,h,timing.characters.length,timing.character_end_times_seconds.at(-1));
}
await Promise.all(Array.from({length:3},async()=>{
  while(!failed && jobs.length){
    const job=jobs.shift();
    try {await synth(job)} catch(e){failed=true;console.error(job.e.id,job.h,e.message);}
  }
}));
if(failed) process.exitCode=2;
