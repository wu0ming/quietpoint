class QuietInput extends AudioWorkletProcessor{
 constructor(){super();this.buf=new Float32Array(4096);this.n=0}
 process(inputs,outputs){
  const frame=inputs[0]?.[0];
  if(frame){
   if(!this.n)this.pos=currentFrame;
   for(const v of frame){
    this.buf[this.n++]=v;
    if(this.n===this.buf.length){this.port.postMessage({at:this.pos,x:this.buf},[this.buf.buffer]);this.buf=new Float32Array(4096);this.n=0}
   }
  }
  return true;
 }
}
registerProcessor('quiet-input',QuietInput);
