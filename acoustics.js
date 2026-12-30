'use strict';
const QP=(()=>{
const TAU=2*Math.PI, bands=[48.8,142.5,190], timings=[2,2.89,3.94,5.26,6.65],dur={A:60,B:64,C:45};
const pulse=t=>t<0||t>=.16?0:.018*Math.sin(Math.PI*t/.16)**2*Math.sin(TAU*t*(720+2100*t/.32));
const sync=(t,rev)=>t<0||t>=.32?0:.012*Math.sin(Math.PI*t/.32)**2*Math.sin(TAU*t*((rev?1240:480)+(rev?-760:760)*t/.64));
const med=(a,q=.5)=>{let b=Array.from(a).sort((x,y)=>x-y),i=(b.length-1)*q;return b[Math.floor(i)]+(i%1)*(b[Math.ceil(i)]-b[Math.floor(i)])};
const db=v=>20*Math.log10(Math.max(1e-8,v)),fix=(x,n=2)=>Number(x.toFixed(n)), signs=[1,-1,-1,1,-1,1,1,-1];
function sound(mode,fs=48000){
 let x=new Float32Array(dur[mode]*fs);
 if(mode==='C'){for(let g=0;g<3;g++)for(let offset of timings){
 let k=Math.round((18*g+offset)*fs);for(let j=0;j<fs*.16;j++)x[j+k]=pulse(j/fs);
 }}else if(mode==='B'){
 for(let j=0;j<fs*.32;j++){x[j+fs]=sync(j/fs,false);x[j+62*fs]=sync(j/fs,true)}
 for(let i=14*fs;i<50*fs;i++){let t=i/fs,u=t-14,k=Math.floor(u/.75),s=u-k*.75;
 x[i]=(.5-.5*Math.cos(Math.PI*Math.min(1,s/.075,(.75-s)/.075)))*signs[k%8]*(k%16<8?.0125:.025)*Math.cos(TAU*bands[k>>4]*t)}
 }
 return x;
}
function wav(x,fs){
 let b=new ArrayBuffer(44+2*x.length),v=new DataView(b);
 const wr=(i,s)=>Array.from(s).forEach((c,k)=>v.setUint8(i+k,c.charCodeAt(0))),u=(i,n)=>v.setUint32(i,n,true);
 wr(0,'RIFF');u(4,b.byteLength-8);wr(8,'WAVEfmt ');u(16,16);u(20,65537);u(24,fs);u(28,fs*2);u(32,1048578);wr(36,'data');u(40,2*x.length);
 for(let i=0;i<x.length;i++)v.setInt16(44+2*i,Math.round(Math.max(-1,Math.min(1,x[i]))*32767),true);
 return b;
}
function fft(r,i,back=false){
 const n=r.length;
 for(let a=1,b=0;a<n;a++){let h=n>>1;while(b&h){b^=h;h>>=1}b|=h;if(a<b){let t=r[a];r[a]=r[b];r[b]=t;t=i[a];i[a]=i[b];i[b]=t}}
 for(let m=2;m<=n;m*=2){
 let theta=(back?1:-1)*TAU/m,cr=Math.cos(theta),ci=Math.sin(theta);
 for(let a=0;a<n;a+=m){let c=1,s=0;for(let l=a;l<a+m/2;l++){
 let j=l+m/2,v=c*r[j]-s*i[j],w=s*r[j]+c*i[j];r[j]=r[l]-v;i[j]=i[l]-w;r[l]+=v;i[l]+=w;
 let old=c;c=c*cr-s*ci;s=s*cr+old*ci;}}}
 if(back)for(let k=0;k<n;k++){r[k]/=n;i[k]/=n}
}
function down(x,fs,to){
 let step=fs/to,n=Math.floor(x.length/step),m=Math.max(1,Math.floor(step)),a=new Float64Array(m),b=new Float64Array(m),u=0,v=0,w=0,s=1/m**3,k=0,t=0,p=0,y=new Float32Array(n);
 for(let j=0;j<x.length&&k<n;j++){let l=j%m;u+=x[j]-(j>=m?x[j-m]:0);v+=u-a[l];a[l]=u;w+=v-b[l];b[l]=v;
 if(t<=j){y[k++]=(w+(p-w)*(j-t))*s;t+=step}p=w}return y;
}
function survey(x,fs,times){
 if(x.length/fs<8)throw Error('录音过短，请至少保留 8 秒。');
 let y=down(x,fs,2048),l=8192,frames=[],edge=y.length>=25*2048?4:1;
 if(!times){times=[];for(let t=edge;t+4<=y.length/2048-edge;t+=2)times.push(t)}
 for(let offset of times){
 let r=new Float64Array(l),i=new Float64Array(l);
 for(let j=0;j<l;j++)r[j]=y[j+Math.round(offset*2048)]*(1-Math.cos(TAU*j/l));
 fft(r,i);frames.push(Array.from({length:721},(_,k)=>db(2*Math.hypot(r[k+80],i[k+80])/l)));
 }
 let plot=frames[0].map((_,k)=>fix(med(frames.map(b=>b[k])),1));
 const rows=bands.map(f=>{
  let k=Math.round((f-20)*4),hz=[],amp=[],con=[];
  for(let b of frames){let j=k;for(let l=k-3;l<=k+3;l++)if(b[l]>b[j])j=l;
   let u=b[j-1]-2*b[j]+b[j+1],d=u<-.001?Math.max(-.5,Math.min(.5,.5*(b[j-1]-b[j+1])/u)):0;
   let level=b[j]-.25*(b[j-1]-b[j+1])*d;hz.push(20+(j+d)*.25);amp.push(level);
   con.push(level-med([...b.slice(k-26,k-8),...b.slice(k+9,k+27)]));
  }
  let hits=con.filter((v,i)=>v>10&&amp[i]>-100&&Math.abs(hz[i]-f)<.85).length/con.length,span=med(hz,.9)-med(hz,.1);
  return {target:f,found:hits>=.65&&span<=.8,frequency:fix(med(hz)),level:fix(med(amp),1),span:fix(span),variation:fix(med(amp,.9)-med(amp,.1),1),hits:Math.round(hits*100)};
 });
 let maxima=[];plot.map((v,k)=>[v,k]).filter(([v,k])=>k>0&&k<720&&v>plot[k-1]&&v>=plot[k+1]&&v>-110).sort((a,b)=>b[0]-a[0]).forEach(([v,k])=>{let f=20+k/4;if(maxima.length<4&&maxima.every(p=>Math.abs(f-p)>3))maxima.push(f)});
 return {rows,plot,maxima};
}
// Normalized acoustic matched filter on differentiated samples. No network timestamps.
function correlate(y,temp){
 const m=temp.length;let n=1;while(n<y.length+m)n*=2;
 let a=new Float64Array(n),b=new Float64Array(n),c=new Float64Array(n),d=new Float64Array(n),p=new Float64Array(y.length+1),s=0;
 for(let j=1;j<y.length;j++){a[j]=y[j]-y[j-1];p[j+1]=p[j]+a[j]*a[j]}
 for(let j=1;j<m;j++){c[m-1-j]=temp[j]-temp[j-1];s+=c[m-1-j]**2}
 fft(a,b);fft(c,d);
 for(let j=0;j<n;j++){let r=a[j]*c[j]-b[j]*d[j];b[j]=a[j]*d[j]+b[j]*c[j];a[j]=r}
 fft(a,b,true);
 let q=new Float32Array(Math.max(0,y.length-m));
 for(let j=0;j<q.length;j++)q[j]=Math.abs(a[j+m-1])/Math.sqrt(Math.max(1e-15,s*(p[j+m]-p[j])));
 return q;
}
function peak(q,l,r){
 let v=0,index=-1;for(let j=Math.max(0,Math.round(l));j<=Math.min(q.length-1,Math.round(r));j++)if(q[j]>v){v=q[j];index=j}
 return {v,index};
}
function clock(x,fs,near,distance){
 if(x.length/fs<42)throw Error('缺少完整时间码。请从第一组开始前录到最后一组结束。');
 if(!(near>=.2&&near<=1.5))throw Error('请填写实际的近点距离，范围为 0.2 至 1.5 米。');
 const F=8000,q=correlate(down(x,fs,F),Float64Array.from({length:1280},(_,j)=>pulse(j/F)));
 const schedule=[0,18,36].flatMap(g=>timings.map(v=>v+g));
 let candidates=[];for(let j=0;j<q.length;j+=800){let h=peak(q,j,j+799);if(h.v>.13)candidates.push(h)}
 let best=0,offset=0;
 for(let b of candidates.sort((u,v)=>v.v-u.v).slice(0,28)){
  for(let t of schedule){let k=b.index-t*F;if(k<-.15*F||k+42.6*F>q.length+.05*F)continue;
   let score=0;for(let st of schedule){let center=k+st*F;let h=peak(q,center-720,center+720);if(h.v>=.14)score+=.5+h.v}
   if(score>best){best=score;offset=k}
  }
 }
 const fail='时间码不完整或不稳定。确认用电脑外放、全程连续录音，每组 5 声时手机静止，再测一次。';
 if(best<7.5)throw Error(fail);
 const groups=[[],[],[]];
 schedule.forEach((t,j)=>{
   let center=offset+t*F,h=peak(q,center-720,center+720);
   if(h.v<.14)return;
   // Prefer the earliest comparable local peak near the strongest arrival.
   let k=h.index;for(let r=Math.max(1,k-64);r<k;r++)if(q[r]>=Math.max(.14,.53*h.v)&&q[r]>q[r-1]&&q[r]>=q[r+1]){k=r;break}
   groups[Math.floor(j/5)].push({t,arrival:k/F,q:fix(q[k],3)});
 });
 if(groups.some(g=>g.length<4))throw Error(fail);
 const first=groups[0],last=groups[2],slopes=first.flatMap(a=>last.map(b=>(b.arrival-a.arrival)/(b.t-a.t)));
 let rate=med(slopes);if(Math.abs(rate-1)>.0015)throw Error(fail);
 const delays=groups.map(g=>g.map(p=>p.arrival/rate-p.t)),centers=delays.map(d=>med(d)),spread=delays.map(d=>1000*(med(d,.9)-med(d,.1)));
 let difference=1000*(centers[1]-(centers[0]+centers[2])*.5),ms=difference+1000*near/343;
 if(Math.max(...spread)>1.2||ms<.1||ms>45)throw Error(fail);
 if(Math.abs(difference)<.05&&groups.flat().every(p=>p.q>.98))throw Error('三组标记完全相同，请使用移动过手机的实录，勿导入原始测试文件。');
 return {near,delta:fix(difference),ms:fix(ms),distance,expected:distance?fix(1000*distance/343):null,spread:fix(Math.max(...spread)),ppm:fix(1e6*(rate-1),1),counts:groups.map(g=>g.length),marks:groups,
 phase:fix((ms*48.8*.36)%360,1),method:'基于近点距离、两次近点夹测及 343 m/s 的单程声学估计；组内离散不代表总误差'};
}
function tone(x,start,hz){
 let a=0,b=0;const n=1640;
 for(let j=0;j<n;j++){const k=start+j,r=x[k]*(1-Math.cos(TAU*j/n)),t=TAU*k*hz/4000;a+=r*Math.cos(t);b-=r*Math.sin(t)}
 return [2*a/n,2*b/n];
}
const ang=(a,b)=>Math.abs(Math.atan2(a[1]*b[0]-b[1]*a[0],a[0]*b[0]+a[1]*b[1]));
function estimate(y,j,k){
 const z=signs.map((_,m)=>tone(y,(14+j*12+k*6)*4000+m*3000+920,bands[j]));
 const sum=(off,coef)=>[0,1].map(axis=>coef.reduce((s,v,i)=>s+v*z[off+i][axis],0));
 const h=[0,4].map(off=>sum(off,signs.slice(off,off+4).map(v=>v/4)));
 const v=[0,1].map(a=>(h[0][a]+h[1][a])/2),amp=Math.hypot(...v);
 const err=Math.max(1e-9,Math.hypot(h[0][0]-v[0],h[0][1]-v[1]),...[0,4].map(off=>Math.hypot(...sum(off,[1,-3,3,-1]))/Math.sqrt(80)));
 return {v,level:fix(db(amp),1),score:fix(amp/err),ok:amp/err>=3&&ang(h[0],h[1])<.55&&amp>1e-5};
}
function response(x,fs){
 if(x.length/fs<62)throw Error('试音录音不完整，请从电脑播放前录到结束后。');
 let y=down(x,fs,4000),corr=rev=>correlate(y,Float64Array.from({length:1280},(_,j)=>sync(j/4000,rev)));
 const q=corr(false),a=peak(q,0,q.length-61*4000+440);
 let b=peak(corr(true),a.index+61*4000-450,a.index+61*4000+450);
 let step=(b.index-a.index)/(61*4000);
 if(Math.min(a.v,b.v)<.19||Math.abs(step-1)>.0015)throw Error('没找到完整的首尾提示音。检查播放设备、手机收音与录音时长，再在近处试一次。');
 let u=Float32Array.from({length:64*4000},(_,j)=>{let t=a.index+(j-4000)*step,i=Math.floor(t);return i<0||i+1>=y.length?0:y[i]+(t-i)*(y[i+1]-y[i])});
 const result=survey(u,4000,[3,4,5,6,7,8,9,51,52,53,54,55,56,57]);
 let background=0;for(let i=12000;i<48000;i++)background+=u[i]*u[i];
 if(background<1e-10)throw Error('背景段没有有效声音。请导入手机实际录下的声音，不要导入播放用的测试文件。');
 result.bands=bands.map((hz,j)=>{
 let l=estimate(u,j,0),h=estimate(u,j,1),dif=h.level-l.level;
 let good=l.ok&&h.ok&&ang(l.v,h.v)<.6&&dif>2&&dif<10,r=result.rows[j];
 return {hz,good,low:l.level,high:h.level,scores:[l.score,h.score],ratio:good&&r.found&&Math.abs(r.frequency-hz)<.4&&r.variation<5?fix(10**((h.level-r.level)/20),3):null}
 });
 result.ppm=fix((step-1)*1e6,1);result.marks=[a.index/4000,b.index/4000];
 return result;
}
function analyze(x,fs,mode,near=.5,distance){
 let e=0,c=0;for(let v of x){e+=v*v;if(Math.abs(v)>.995)c++}
 if(!x.length||e/x.length<1e-12)throw Error('没有收到有效声音，请检查录音权限或改用手机自带录音机。');
 if(c>x.length*.00005)throw Error('信号过强，可能有碰撞或削波。放稳手机并降低外放音量后复测。');
 const r=mode==='C'?clock(x,fs,near,distance):mode==='B'?response(x,fs):survey(x,fs);
 return {mode,sampleRate:fs,seconds:fix(x.length/fs),...r};
}
return {sound,wav,analyze,dur,bands};
})();
if(typeof module!=='undefined')module.exports=QP;

