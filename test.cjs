'use strict';
// Deterministic synthetic data only. No audio hardware or files required.
const q=require('./acoustics.js'),assert=require('node:assert/strict');
const synth=(fs,n,F)=>Float32Array.from({length:n*fs},(_,i)=>F(i/fs));
const sin=(t,f)=>Math.sin(2*Math.PI*f*t);
const f=16000;
let a=synth(f,60,t=>.01*sin(t,48.78)+.0005*sin(t,190));
const report=q.analyze(a,f,'A');
assert(Math.abs(report.rows[0].frequency-48.78)<.02&&report.rows[0].found);
assert(!q.analyze(synth(f,22,t=>.01*sin(t,50)),f,'A').rows[0].found);
assert.throws(()=>q.analyze(new Float32Array(f*30),f,'A'));
assert.throws(()=>q.analyze(synth(f,22,t=>1.5*sin(t,50)),f,'A'));
assert.equal(q.wav(a,f).byteLength,44+2*a.length);
console.log('A: detected 48.78 Hz, rejected 50 Hz, silence and clipping. WAV length OK.');
let b=q.sound('B',f);
for(const k of [0,.63]){
 let sample=synth(f,71,t=>{
   const s=(t-3.35)*1.00015;
   return ((s<3||s>60)?.63:k)*(b[Math.round(f*s)]||0)+.009*sin(t,48.8)+.001*sin(t,142.46)+.0007*sin(t,190);
 });
 const result=q.analyze(sample,f,'B');
 assert(result.bands.every(v=>v.good===(k>0)));
}
assert.throws(()=>q.analyze(b,f,'B'));
console.log('B: recognized coded response and rejected markers without response and raw test file.');
for(const fs of [48000,44100,16000]){
 const y=q.sound('C',fs),rate=fs===44100?.99986:1.00014;
 const x=synth(fs,53,j=>{
    let t=(j-4.532)*rate,far=t>15&&t<34;
    const s=t-(far?3:.5)/343;
    const a=y[Math.round(fs*s)]||0,b=y[Math.round(fs*(s-.003))]||0;
    return (a+.3*b)*(far?.16:1)+.00006*sin(t,1779)+.02*sin(t,48.8);
 });
 const r=q.analyze(x,fs,'C',.5,2);
 assert(Math.abs(r.ms-3000/343)<.23);
 assert.equal(r.expected,5.83); // changing the theoretical distance does not change the estimate
 assert(r.counts.every(v=>v===5));
 console.log('C:',fs,'Hz, 3 m simulated,',r.ms,'ms measured,',r.delta,'ms difference.');
 if(fs===16000){
    x.fill(0,19*fs,32*fs);
    assert.throws(()=>q.analyze(x,fs,'C',.5));
 }
}
for(const m of ['B','C'])assert.throws(()=>q.analyze(synth(f,65,t=>.02*sin(t,48.78)),f,m));
console.log('Missing groups and missing time codes rejected.');

