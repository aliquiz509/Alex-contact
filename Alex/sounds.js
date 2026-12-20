let context, muted=false, volume=.12;
export function setSoundOptions(options={}) { if(typeof options.muted==="boolean")muted=options.muted;if(Number.isFinite(options.volume))volume=Math.max(0,Math.min(.3,options.volume)); }
export function playSound(kind="click") {
  if(muted||!volume||!window.AudioContext&&!window.webkitAudioContext)return;
  try { context ||= new (window.AudioContext||window.webkitAudioContext)(); if(context.state==="suspended")context.resume();
    const presets={click:[520,55],select:[660,75],success:[660,115,880,145],error:[230,130,180,150],export:[740,90,980,120]};const notes=presets[kind]||presets.click;
    for(let i=0;i<notes.length;i+=2){const osc=context.createOscillator(),gain=context.createGain(),start=context.currentTime+i/2*.11;osc.type="sine";osc.frequency.value=notes[i];gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(volume,start+.012);gain.gain.exponentialRampToValueAtTime(.0001,start+notes[i+1]/1000);osc.connect(gain);gain.connect(context.destination);osc.start(start);osc.stop(start+notes[i+1]/1000+.02);}
  }catch{}
}
document.addEventListener("click",e=>{if(e.target.closest("button,a"))playSound("click");},{passive:true});
