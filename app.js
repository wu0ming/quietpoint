'use strict';
(()=>{
const $=s=>document.getElementById(s),loc=$('location'),file=$('file'),safe=$('safe'),start=$('start'),load=$('load'),scope=$('scope'),notice=$('notice');
const modes=Array.from(document.querySelectorAll('[data-mode]'));
const mobile=matchMedia('(pointer:coarse)').matches||innerWidth<760;
let pc=new URLSearchParams(location.search).get('role')==='pc',mode=pc?'B':'A';
let active=null,last=null,wake=null,latest=null;
const text=(id,s)=>$(id).textContent=s;
const show=(id,on)=>$(id).hidden=!on;
// Optional placement presets use the local fragment, outside the request URL.
const presets=new URLSearchParams(location.hash.slice(1));
for(const [key,id,min,max] of [['d','dist',.2,15],['a','angle',-90,90]]){
 const v=presets.get(key);
 if(v!==null&&v.trim()&&Number.isFinite(+v)&&+v>=min&&+v<=max)$(id).value=String(+v);
}
function geometry(){
 const d=+$('dist').value,a=+$('angle').value;
 if(!Number.isFinite(a)||a< -90||a>90||!$('angle').value||!(d>=.2&&d<=15)){text('model','距离可填 0.2 至 15 米，角度可填 −90 至 90 度。');return null}
 const phi=a*Math.PI/180,x=172+Math.sin(phi)*92,y=35+Math.cos(phi)*92;
 $('ray').setAttribute('d','M172 35L'+x+' '+y);$('pillow').setAttribute('transform','translate('+x+' '+y+')');
 text('model','屏幕正前方为 0°，向左填负数。按 343 米/秒估算，直达声约需 '+(1000*d/343).toFixed(2)+' 毫秒。图仅示方向，距离和方向不参与实测。');
 return {d,a};
}
$('angle').oninput=$('dist').oninput=geometry;geometry();
const notify=(s,w=false)=>{notice.className=w?'warn':'';notice.textContent=s};
const fmt=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0');
const configs={
 A:['枕边录一分钟','听见轰鸣时，把手机放在耳朵平时的位置。电脑保持安静，录完自动分析。','重点检查 48.8 Hz 附近的低频','第一次怎么测','只用手机',[
 '手机保持前台，固定在耳朵附近，麦克风孔悬空，不压在枕头下。断开耳机，避免摩擦或说话。',
 '轻触“开始录音”并允许麦克风。录满 60 秒后查看频谱，保存 WAV 或分析文件。',
 '需要比较时，用同一手机测枕边左、右各 40 厘米和原位。每次先保存，再换一个位置。']],
 B:['检查外放能否到达枕边','手机放在枕边，先开始录音。再用电脑打开同一站点，选“电脑发声”和“外放测试”。','录完两声提示音，结束后再等 5 秒','两端怎样配合','64 秒试音',[
 '让电脑留在原位。在手机开始录音后 15 秒内，启动电脑的外放测试。一次只开一个播放器。',
 '两声短提示音之间，电脑依次测试 48.8、142.5 和 190 Hz，每个频率有两档。不要因为听不见就调高音量。',
 '最后的提示音结束后再等 5 秒，结束录音。若不能分离测试音，保持系统音量，在电脑前 0.5 米用同一手机复测。']],
 C:['测电脑到枕边的传播时间','准备一条卷尺，手机先放在距电脑左扬声器 0.5 米的位置。连续录三组标记音，中间不要停录。','近处 5 声 · 枕边 5 声 · 原位 5 声','跟着电脑的提示移动','45 秒时间码',[
 '量左扬声器到手机主麦克风的直线距离，填入近点距离。给近点做个标记。手机先开始录音，再让电脑播放“传播延迟”。',
 '听完第一组 5 声，约有 13 秒移到枕边。听完第二组 5 声，将手机放回原近点。每组都保持静止、朝向一致。',
 '听完第三组 5 声再等 3 秒，结束录音。估计值建议再测一次，标记混乱或结果相差超过 1 毫秒时暂不采信。']]
};
const desktop={
 B:['枕边外放响应测试','手机端选“外放测试”并开始录音。电脑保持原位，使用内置扬声器。','64 秒 · 首尾各一声短提示音'],
 C:['播放三组时间码','仅使用电脑左声道。手机先在已知近点录音，电脑再播放，按照下方提示移动。','45 秒 · 每组 5 个标记音']
};
function layout(){
 if(active)return;
 if(pc&&mode==='A')mode='B';
 $('pc').setAttribute('aria-pressed',String(pc));$('phone').setAttribute('aria-pressed',String(!pc));
 for(let b of modes){b.hidden=pc&&b.dataset.mode==='A';b.setAttribute('aria-pressed',String(b.dataset.mode===mode))}
 const conf=configs[mode],copy=pc?desktop[mode]:conf;
 text('title',copy[0]);text('lead',copy[1]);text('caption',copy[2]);text('how',conf[3]);text('stepTag',conf[4]);
 $('steps').replaceChildren(...conf[5].map(s=>{let li=document.createElement('li');li.textContent=s;return li}));
 show('confirm',pc);safe.checked=false;show('position',!pc&&mode!=='C');show('ref',!pc&&mode==='C');show('load',!pc);
 text('start',pc?'开始播放':mode==='A'?'开始录音':'开始连续录音');text('flag',pc?'等待播放':'准备录音');text('timer',fmt(pc?QP.dur[mode]:mode==='A'?60:0));
 text('format',pc?(mode==='C'?'仅左声道':'双声道'):'单声道 WAV');$('progress').firstElementChild.style.width='0%';
 const unavailable=!navigator.mediaDevices?.getUserMedia;
 show('alternative',!pc&&mobile);
 start.disabled=!pc&&unavailable;
 notify(pc?'使用系统当前输出。请先核对设备，在场观察，按 Esc 随时停止。':unavailable?'当前浏览器无法直接录制。请用系统录音机录制并导入。':'请保持页面在前台。录音不会自动发送。',!pc&&unavailable);
 latest=null;draw();
}
function pick(p,m){if(!active){pc=p;mode=m;layout()}}
$('phone').onclick=()=>pick(false,'A');$('pc').onclick=()=>pick(true,mode);
for(let b of modes)b.onclick=()=>pick(pc,b.dataset.mode);
function canvas(el){let w=el.clientWidth,h=el.clientHeight,d=Math.min(devicePixelRatio||1,2);if(!w||!h)return null;
 if(el.width!==Math.round(w*d)||el.height!==Math.round(h*d)){el.width=Math.round(w*d);el.height=Math.round(h*d)}
 let c=el.getContext('2d');c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);return {c,w,h}}
function draw(){
 let view=canvas(scope);if(!view)return;let {c,w,h}=view;
 c.fillStyle='#264457';c.fillRect(0,h/2,w,1);
 for(let x=0;x<w;x+=9)c.fillRect(x,h/2-2,1,5);
 if(!latest)return;
 let a=latest,scale=0;for(let z of a)scale=Math.max(scale,Math.abs(z));
 scale=h*.41/Math.max(.006,scale);c.lineWidth=1.8;c.strokeStyle='#80ecd3';c.beginPath();
 for(let j=0;j<w;j++){let y=h/2-a[Math.floor(j*a.length/w)]*scale;j?c.lineTo(j,y):c.moveTo(0,y)}c.stroke();
}
function plot(){
 if(!last?.result?.plot)return;
 let view=canvas($('spectrum'));if(!view)return;let {c,w,h}=view,p=last.result.plot;
 let x=f=>34+(w-55)*(f-20)/180,y=v=>8+(h-37)*Math.max(0,Math.min(1,-v/120));
 c.font='12px system-ui';c.fillStyle='#b9cbdb';c.strokeStyle='#284154';c.textAlign='left';
 for(let i=0;i>=-120;i-=30){c.fillText(i,0,y(i)+4);c.beginPath();c.moveTo(33,y(i));c.lineTo(w-19,y(i));c.stroke()}
 c.textAlign='center';for(let k of [20,80,140,200])c.fillText(k===200?'200 Hz':k,x(k),h-6);
 c.lineWidth=1.7;c.strokeStyle='#79e4c9';c.beginPath();p.forEach((v,i)=>i?c.lineTo(x(20+i/4),y(v)):c.moveTo(x(20),y(v)));c.stroke();
 let r=last.result.rows[0];if(r.found){c.fillStyle='#ffcb91';c.beginPath();c.arc(x(r.frequency),y(r.level),3.7,0,Math.PI*2);c.fill();c.fillText(r.frequency+' Hz',x(r.frequency)+28,Math.max(10,y(r.level)-10))}
}
window.addEventListener('resize',()=>{draw();plot()});
function lock(on){
 for(let el of [...modes,$('phone'),$('pc'),loc,$('near'),safe,load,$('external'),$('angle'),$('dist')])el.disabled=on;
 start.classList.toggle('stop',on);if(on)text('start',pc?'停止播放':'结束录音');
}
function room(s){
 if(s<7)return '第一组 · 手机放在已知近点';
 if(s<19)return '现在移到枕边，放稳手机';
 if(s<25)return '第二组 · 手机留在枕边';
 if(s<37)return '现在回到原近点，放稳手机';
 return '第三组 · 手机留在原近点';
}
function renderTime(run,t){
 text('timer',fmt(pc||mode==='A'?Math.max(0,Math.ceil(run.limit-t)):t));
 $('progress').firstElementChild.style.width=Math.min(100,t/run.limit*100)+'%';
 let tip=mode==='C'?room(t):t<2?'开始提示音':t<14?'测量播放前的背景':t<50?QP.bands[Math.floor((t-14)/12)]+' Hz · '+((t-14)%12<6?'第一档':'第二档'):t<62?'测量播放后的背景':'结束提示音';
 if(pc){text('caption',tip);let k=Math.max(0,Math.floor(t*run.fs));latest=run.samples.subarray(k,k+Math.round(.05*run.fs));if(!latest.length)latest=null;draw()}
}
function newCtx(){const A=window.AudioContext||window.webkitAudioContext;if(!A)throw Error('此浏览器缺少音频接口，请换用 Chrome。');return new A({latencyHint:'interactive'})}
function showError(e){notify(({NotAllowedError:'没有麦克风权限。请在手机浏览器中单独打开此页并允许麦克风，或用系统录音机录好后导入。',NotFoundError:'找不到麦克风，请检查设备。',NotReadableError:'麦克风正被占用，请关闭其他录音或通话应用。',NotSupportedError:'音频未能解码。请用手机原始 WAV / M4A 录音，也可直接发送原文件。'})[e.name]||e.message||'设备不可用，请重新打开页面。',true)}
async function cleanup(r){
 clearInterval(r.interval);clearTimeout(r.timeout);if(r.node?.port)r.node.port.onmessage=null;
 if(r.node)r.node.onaudioprocess=null;
 if(r.source){r.source.onended=null;try{r.source.stop()}catch{}}
 for(let n of [r.input,r.node,r.silent,r.source]){try{n?.disconnect()}catch{}}
 r.stream?.getTracks().forEach(t=>t.stop());if(r.ctx?.state!=='closed')await r.ctx?.close().catch(()=>{});
 try{await wake?.release()}catch{}wake=null;
}
async function finish(r,warning=''){
 if(active!==r||r.finishing)return;
 r.finishing=true;start.disabled=true;await cleanup(r);active=null;lock(false);layout();
 if(r.pc){start.disabled=false;notify(warning||'本轮外放已结束。请在手机端结束录音并查看测量结果。',!!warning);return}
 if(r.n>0){let a=r.samples.slice(0,r.n);await handle(a,r.fs,r.meta,warning||r.warning)}
 else{start.disabled=false;notify(warning||'没有收到音频，请检查麦克风权限。',true)}
}
async function go(){
 if(active){await finish(active,pc?'已停止播放。录音不完整时请重新测试。':'');return}
 if(pc&&!safe.checked){notify('请先断开耳机，核对外放音量并勾选确认。',true);return}
 if(!pc&&mode==='C'&&(!$('near').checkValidity()||!Number($('near').value))){notify('请填入 0.20 至 1.50 米的近点距离。',true);return}
 if(!pc&&last&&!confirm('新录音将替换当前结果。需要保存时请先取消并下载。'))return;
 let r={pc,limit:pc?QP.dur[mode]:mode==='A'?60:mode==='B'?105:90,n:0,meta:{created:new Date().toISOString(),capture:'microphone'}};
 active=r;lock(true);text('flag',pc?'准备播放':'等待麦克风');notify(pc?'正在准备测试信号…':'请允许使用麦克风。');
 try{
  const ctx=r.ctx=newCtx();await ctx.resume();if(active!==r||r.finishing)return;r.fs=ctx.sampleRate;
  if(navigator.wakeLock?.request)navigator.wakeLock.request('screen').then(w=>{if(active===r&&!r.finishing)wake=w;else w.release()}).catch(()=>{});
  if(pc){
   r.samples=QP.sound(mode,r.fs);const buf=ctx.createBuffer(2,r.samples.length,r.fs);buf.copyToChannel(r.samples,0);if(mode==='B')buf.copyToChannel(r.samples,1);
   const src=r.source=ctx.createBufferSource();src.buffer=buf;src.connect(ctx.destination);src.onended=()=>finish(r);
   r.beg=ctx.currentTime+.18;src.start(r.beg);text('flag','电脑正在外放');notify('保持本页前台和音量不变。若不适请按停止。');
   r.interval=setInterval(()=>renderTime(r,Math.max(0,ctx.currentTime-r.beg)),50);return;
  }
  if(!navigator.mediaDevices?.getUserMedia)throw Error('此页面没有麦克风权限。请在手机浏览器中打开 HTTPS 站点，或导入手机录音。');
  let stream=await navigator.mediaDevices.getUserMedia({video:false,audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false,channelCount:{ideal:1},sampleRate:{ideal:48000}}});
  if(active!==r||r.finishing){stream.getTracks().forEach(t=>t.stop());return}
  r.stream=stream;let track=stream.getAudioTracks()[0],s=track.getSettings();
  r.meta.requestedProcessing='off';r.meta.browser={sampleRate:s.sampleRate,channelCount:s.channelCount,echoCancellation:s.echoCancellation,noiseSuppression:s.noiseSuppression,autoGainControl:s.autoGainControl};
  const state=b=>b===true?'开启':b===false?'关闭':'未报告';
  let status='回声消除'+state(s.echoCancellation)+'，降噪'+state(s.noiseSuppression)+'，自动增益'+state(s.autoGainControl);
  text('settings',status+'。录音输出采样率 '+r.fs+' Hz。');text('format',r.fs/1000+' kHz · PCM');
  r.samples=new Float32Array(Math.ceil(r.limit*r.fs));
  const input=r.input=ctx.createMediaStreamSource(stream),mute=r.silent=ctx.createGain();mute.gain.value=0;mute.connect(ctx.destination);
  function receive(a,frame){
   if(r.finishing||active!==r)return;
   if(frame!==undefined&&r.next!==undefined&&frame!==r.next)r.warning='出现采样间断，请保持手机前台重测。';
   r.next=frame===undefined?undefined:frame+a.length;
   let count=Math.min(a.length,r.samples.length-r.n);r.samples.set(a.subarray(0,count),r.n);r.n+=count;
   if(!r.meta.started)r.meta.started=new Date().toISOString();
   latest=a;draw();renderTime(r,r.n/r.fs);if(r.n>=r.samples.length)finish(r);
  }
  try{
   await ctx.audioWorklet.addModule('capture.js');if(active!==r||r.finishing)return;
   const node=r.node=new AudioWorkletNode(ctx,'quiet-input',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1]});
   node.port.onmessage=e=>receive(e.data.x,e.data.at);r.meta.engine='AudioWorklet';
  }catch{
   if(active!==r||r.finishing)return;
   const node=r.node=ctx.createScriptProcessor(4096,1,1);node.onaudioprocess=e=>receive(e.inputBuffer.getChannelData(0).slice());r.meta.engine='ScriptProcessor';
  }
  input.connect(r.node);r.node.connect(mute);track.onended=()=>finish(r,'麦克风中断，请重测。');
  track.onmute=()=>{r.warning='系统暂停过麦克风，无法确认时间连续性，请重新录制。'};
  text('flag','正在录音');notify(status+'。'+(mode==='A'?'满 60 秒自动停止。':'现在启动电脑端测试，结束后点“结束录音”。')+([s.autoGainControl,s.noiseSuppression,s.echoCancellation].includes(true)?' 有处理功能开启，电平结果仅供参考。':''));
  r.timeout=setTimeout(()=>{if(!r.n)finish(r,'收音失败，请用系统录音机录好后导入。')},4500);
  r.interval=setInterval(()=>{if(ctx.state==='suspended')finish(r,'浏览器中断了录音，请保持前台重试。')},1500);
 }catch(e){if(active===r&&!r.finishing){await cleanup(r);active=null;lock(false);layout();showError(e)}}
}
start.onclick=go;
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&active)finish(active,'已手动终止。')});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)finish(active,'页面进入后台，已停止。本次录音可能不完整。')});
window.addEventListener('pagehide',()=>{if(active)finish(active,'页面关闭，测试已停止。')});
function metric(name,val){const row=document.createElement('div');row.className='row';for(let a of [name,val]){let el=document.createElement('span');el.textContent=a;row.append(el)}$('metrics').append(row)}
function results(r,err){
 show('result',true);text('resultLabel',last.meta.position);text('source',last.meta.mode+'  /  '+last.meta.seconds+' 秒');$('metrics').replaceChildren();
 show('spectrum',!!r?.plot);
 if(err){text('headline','需要复测');text('advice',err);show('json',false)}
 else{
  show('json',true);
  if(r.mode==='C'){
   text('headline','单程传播约 '+r.ms.toFixed(2)+' 毫秒');
   metric('枕边比近点多用',r.delta+' ms');metric('三组有效标记',r.counts.join(' / ')+' 声');metric('最大组内波动',r.spread+' ms');
   if(r.expected)metric('按 '+r.distance+' 米直达声推算',r.expected+' ms');metric('仅按传播时间折算 48.8 Hz',r.phase+'°');
   text('advice',(r.expected&&Math.abs(r.ms-r.expected)>2?'与预估相差较大，先排查反射与测距。':'建议保持相同位置再测一遍。')+'组内波动不包含系统误差。不能用该数值直接设置反相。');
  }else{
   let a=r.rows[0];text('headline',r.mode==='B'?(r.bands[0].good?'成功分离 48.8 Hz 试音':'未可靠分离 48.8 Hz 试音'):(a.found?'持续检出 '+a.frequency.toFixed(2)+' Hz':'未稳定检出 48.8 Hz'));
   if(r.mode==='B'){
    r.bands.forEach(p=>metric(p.hz+' Hz',p.good?(p.ratio===null?'可分离，背景偏弱或有变化':'第二档约为原声的 '+Math.round(p.ratio*100)+'%'):'未可靠分离'));
    text('advice','这是外放响应，不是降噪量。若枕边无法分离，保持同一音量，移到电脑前 0.5 米对照。');
   }else{
    r.rows.forEach(p=>metric(p.target+' Hz 附近',p.found?p.level+' dBFS · 检出 '+p.hits+'%':'没有稳定峰'));
    if(r.maxima.length)metric('主要峰值（Hz）',r.maxima.slice(0,3).join(' / '));
    text('advice',(r.seconds<25?'录音较短，建议录满一分钟。':'')+(a.found?'把手机左右各移 40 厘米再测。数字电平仅适合同一设备、增益一致时比较。':'先在电脑前 0.5 米对照。未检出也可能与手机低频滤波有关。'));
   }
  }
 }
 text('saveHint',err?'请先保存 WAV 以便复查。':'保存分析仅含数据，保存 WAV 含原声。关页或重录前请先保存。');show('share',!!navigator.share);plot();
 if(mobile)$('result').scrollIntoView({block:'start',behavior:'smooth'});
}
async function handle(a,fs,meta={},err=''){
 start.disabled=true;lock(true);start.classList.remove('stop');text('start','正在分析…');notify('仅在本机计算，稍候…');
 await new Promise(res=>setTimeout(res,45));
 meta={...meta,mode,position:mode==='C'?'近点 · 枕边 · 近点':loc.value,seconds:+(a.length/fs).toFixed(2),sampleRate:fs};
 last={a,fs,meta};
 try{if(err)throw Error(err);last.result=QP.analyze(a,fs,mode,Number($('near').value),geometry()?.d);results(last.result);notify('已在本机完成分析，请查看并保存。')}
 catch(e){results(null,e.message);notify('请查看复测建议，也可保存 WAV。',true)}
 finally{lock(false);start.disabled=!navigator.mediaDevices?.getUserMedia;text('start',mode==='A'?'开始录音':'开始连续录音');text('flag','采集已结束');text('timer',fmt(meta.seconds));text('format',fs/1000+' kHz · PCM')}
}
load.onclick=()=>{if(!last||confirm('导入会替换当前结果，确定继续吗？'))file.click()};
$('external').onclick=()=>{if(!last||confirm('导入会替换当前结果，确定继续吗？'))$('direct').click()};
$('direct').onchange=file.onchange=async e=>{
 let el=e.target,f=el.files[0];el.value='';if(!f)return;
 if(mode==='C'&&(!$('near').checkValidity()||!Number($('near').value))){notify('请填入实际的近点距离后重新导入。',true);return}
 if(f.size>120*1024*1024){notify('请选 120 MB 以内的音频。',true);return}
 lock(true);start.disabled=true;let ctx;
 try{
  if(/\.json$/i.test(f.name))throw Error('请导入录音原文件，分析 JSON 可直接发给我。');
  ctx=newCtx();const b=await ctx.decodeAudioData(await f.arrayBuffer());if(b.duration>180)throw Error('请选取 3 分钟以内的录音。');
  await handle(b.getChannelData(0).slice(),b.sampleRate,{capture:'import',created:new Date().toISOString(),channels:b.numberOfChannels})
 }catch(e){showError(e)}finally{await ctx?.close().catch(()=>{});lock(false);start.disabled=!navigator.mediaDevices?.getUserMedia;start.classList.remove('stop');text('start',mode==='A'?'开始录音':'开始连续录音')}
};
function asset(audio){
 const stamp=new Date(last.meta.created).toISOString().replace(/[-:]/g,'').slice(0,15);
 return new File([audio?QP.wav(last.a,last.fs):JSON.stringify({meta:last.meta,result:last.result},null,2)],'QP-'+last.meta.mode+'-'+last.meta.position+'-'+stamp+(audio?'.wav':'.json'),{type:audio?'audio/wav':'application/json'});
}
function save(audio){
 let f=asset(audio),a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 text('saveHint','已请求下载 '+f.name+'，请在浏览器下载列表确认。');
}
$('wav').onclick=()=>save(true);$('json').onclick=()=>save(false);
$('share').onclick=async()=>{let f=asset(true);try{
 if(navigator.canShare?.({files:[f]}))await navigator.share({files:[f],title:'枕边测量 WAV'});
 else save(true);
}catch(e){if(e.name!=='AbortError')save(true)}};
file.accept='audio/*,.m4a,.wav,.aac,.mp3,.mp4,.flac';
layout();
})();
