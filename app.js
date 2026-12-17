const $=id=>document.getElementById(id);
const synth=window.speechSynthesis;
let voices=[], currentUrl=null, chunkIndex=0, chunks=[];
const script=$('script');
function detectLanguage(text){
 const t=text.trim();
 if(/[\u0600-\u06FF]/.test(t)){
   // Urdu/Pashto share Arabic-derived script; do not pretend reliable auto-detection.
   return $('language').value==='auto'?'ur':$('language').value;
 }
 if(/[A-Za-z]/.test(t)) return 'en';
 return 'en';
}
function refreshVoices(){
 voices=synth?synth.getVoices():[];
 const select=$('voice'); select.innerHTML='';
 if(!voices.length){select.innerHTML='<option value="">No device voices found</option>';return}
 voices.forEach((v,i)=>{const o=document.createElement('option');o.value=i;o.textContent=`${v.name} — ${v.lang}`;select.appendChild(o)});
 renderVoiceCards();
}
function renderVoiceCards(){
 const wrap=$('voiceCards');wrap.innerHTML='';
 voices.slice(0,12).forEach(v=>{const el=document.createElement('div');el.className='voicecard';const av=document.createElement('span');av.className='avatar';av.textContent='◉';const b=document.createElement('b');b.textContent=v.name;const sm=document.createElement('small');sm.textContent=v.lang+(v.default?' • Default':'');el.append(av,b,sm);wrap.appendChild(el)});
 if(!voices.length)wrap.textContent='No speech voices are exposed by this browser.';
}
function update(){
 $('charCount').textContent=script.value.length.toLocaleString()+' characters';
 const long=script.value.length>450;
 $('lengthMode').textContent=long?'LONG SCRIPT':'SHORT SCRIPT';
 $('scriptHint').textContent=long?'Long text will be split into smaller chunks and spoken sequentially.':'Short/long mode is detected automatically.';
}
script.addEventListener('input',update);
$('clearBtn').onclick=()=>{script.value='';update();$('status').textContent='Text cleared.'};
$('textFile').onchange=async e=>{const f=e.target.files[0];if(f){script.value=await f.text();update();$('status').textContent='Text file imported.'}};
$('rate').oninput=e=>$('rateOut').textContent=Number(e.target.value).toFixed(2)+'×';
$('pitch').oninput=e=>$('pitchOut').textContent=Number(e.target.value).toFixed(2);
$('themeBtn').onclick=()=>document.body.classList.toggle('light');
function splitText(text,max=220){
 const parts=[];let remaining=text.trim();
 while(remaining.length>max){let cut=Math.max(remaining.lastIndexOf('. ',max),remaining.lastIndexOf('! ',max),remaining.lastIndexOf('? ',max),remaining.lastIndexOf('۔',max),remaining.lastIndexOf(' ',max));if(cut<80)cut=max;parts.push(remaining.slice(0,cut+1).trim());remaining=remaining.slice(cut+1).trim()}
 if(remaining)parts.push(remaining);return parts;
}
function speakNext(){
 if(chunkIndex>=chunks.length){$('status').textContent='Generation finished. Audio played in your browser.';return}
 const u=new SpeechSynthesisUtterance(chunks[chunkIndex++]);
 const selected=voices[Number($('voice').value)];
 if(selected)u.voice=selected;
 const lang=$('language').value==='auto'?detectLanguage(script.value):$('language').value;
 u.lang=lang;
 let rate=Number($('rate').value),pitch=Number($('pitch').value);
 const style=$('style').value;
 if(style==='calm'||style==='sad'){rate*=.88;pitch*=.94}
 if(style==='excited'||style==='playful'){rate*=1.12;pitch*=1.08}
 if(style==='romantic'){rate*=.92;pitch*=1.02}
 if(style==='professional'){rate*=.96}
 u.rate=Math.max(.5,Math.min(2,rate));u.pitch=Math.max(.5,Math.min(2,pitch));
 u.onstart=()=>{$('status').textContent=`Speaking part ${chunkIndex} of ${chunks.length}…`};
 u.onend=speakNext;
 u.onerror=e=>{$('status').textContent='Voice playback error: '+e.error+'. Try another available voice.'};
 synth.speak(u);
}
$('speakBtn').onclick=()=>{
 if(!('speechSynthesis'in window)){ $('status').textContent='This browser does not support speech synthesis. Try an updated browser.';return}
 const text=script.value.trim();if(!text){$('status').textContent='Please enter text first.';return}
 synth.cancel();chunks=splitText(text);chunkIndex=0;
 $('status').textContent='Preparing voice…';speakNext();
};
$('stopBtn').onclick=()=>{if(synth)synth.cancel();chunkIndex=chunks.length;$('status').textContent='Playback stopped.'};
$('mediaFile').onchange=e=>{
 const f=e.target.files[0];if(!f)return;
 if(currentUrl)URL.revokeObjectURL(currentUrl);currentUrl=URL.createObjectURL(f);
 $('fileInfo').textContent=`${f.name} • ${(f.size/1024/1024).toFixed(2)} MB`;
 const isVideo=f.type.startsWith('video/')||/\.(mp4|mov|webm)$/i.test(f.name);
 $('audioPreview').hidden=isVideo;$('videoPreview').hidden=!isVideo;
 $('audioPreview').removeAttribute('src');$('videoPreview').removeAttribute('src');
 const player=isVideo?$('videoPreview'):$('audioPreview');player.src=currentUrl;player.load();
};
if(synth){refreshVoices();synth.onvoiceschanged=refreshVoices}
update();
if('serviceWorker'in navigator && location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
