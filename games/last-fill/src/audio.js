import locationMix from './sound/station-walk.mp3';
import thunderRoll from './sound/thunder-roll.mp3';
import craftPass from './sound/craft-pass.mp3';
import {strikeTime} from './thunder.js';
import {beamLevel,mainsLevel} from './power.js';

// The dying ballasts and the beam's standing hum follow the same curves as the
// picture, so the sound cannot drift from the lights.
const gridStart=28.9,gridLength=16.6;
function gridCue(ctx){
  const rate=ctx.sampleRate,n=Math.floor(gridLength*rate),buffer=ctx.createBuffer(1,n,rate);
  const out=buffer.getChannelData(0),step=Math.round(rate/500);
  let sag=0,beam=0,target=0,beamTarget=0,arc=0,body=0,state=6011;
  for(let i=0;i<n;i++){
    const t=i/rate;
    if(i%step===0){
      const next=1-mainsLevel(gridStart+t);
      if(Math.abs(next-target)>.10)arc=1;
      target=next;beamTarget=beamLevel(gridStart+t);
    }
    sag+=(target-sag)*.002;beam+=(beamTarget-beam)*.0004;arc*=.9985;
    const w=2*Math.PI*t,noise=2*((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296)-1;body+=(noise-body)*.03;
    const buzz=Math.sin(120*w)+.55*Math.sin(240*w+.4)+.38*Math.sin(360*w)+.22*Math.sin(600*w);
    const hum=Math.sin(55*w)+.7*Math.sin(55.7*w)+.42*Math.sin(110.4*w)+.16*Math.sin(165.9*w+Math.sin(.8*w))+.9*body;
    const edge=Math.min(1,t/.05,(gridLength-t)/.3);
    out[i]=edge*(.020*buzz*sag+.030*noise*arc+.050*hum*beam);
  }
  return buffer;
}

export async function loadTrack(ctx,track){
  if(track.synth)return track.synth(ctx);
  const response=await fetch(track.file);
  if(!response.ok)throw Error('Could not load '+track.file);
  return ctx.decodeAudioData(await response.arrayBuffer());
}

export function soundtrackTracks(){
  return [
    {file:locationMix,at:0},
    {file:craftPass,at:27.75,pan:'craft'},
    {synth:gridCue,at:gridStart,pan:'craft'},
    {file:thunderRoll,at:strikeTime+.86,pan:'thunder'}
  ];
}

export function soundtrack(){
  const tracks=soundtrackTracks();
  let ctx,loading,bus,origin=0,voices=[],audible=false;

  function boot(){
    if(!ctx)ctx=new AudioContext();
    ctx.resume().catch(()=>{});
    if(!loading){
      loading=Promise.all(tracks.map(async track=>{
        if(track.buffer)return;
        track.buffer=await loadTrack(ctx,track);
      })).catch(err=>{loading=null;console.warn('Soundtrack:',err)});
    }
  }

  function stop(){
    if(!bus)return;
    const now=ctx.currentTime,level=bus.gain.value;
    bus.gain.cancelScheduledValues(now);
    bus.gain.setValueAtTime(level,now);
    bus.gain.linearRampToValueAtTime(0,now+.012);
    for(const voice of voices)voice.stop(now+.013);
    bus=null;voices=[];
  }

  function start(time,stage){
    const now=ctx.currentTime;
    origin=now-time;bus=ctx.createGain();bus.connect(ctx.destination);
    const group=bus;
    let remaining=0;
    bus.gain.setValueAtTime(0,now);bus.gain.linearRampToValueAtTime(.84,now+.015);
    for(const track of tracks){
      const offset=Math.max(0,time-track.at);
      if(offset>=track.buffer.duration)continue;
      const voice=ctx.createBufferSource();voice.buffer=track.buffer;
      let output=bus;
      if(track.pan){
        const pan=ctx.createStereoPanner();
        pan.pan.value=stage[track.pan];pan.connect(bus);output=pan;track.panner=pan;
      }
      voice.connect(output);voice.start(Math.max(now,origin+track.at),offset);
      remaining++;
      voice.onended=()=>{
        voice.disconnect();
        if(track.pan){
          output.disconnect();
          if(track.panner===output)track.panner=null;
        }
        if(--remaining===0)group.disconnect();
      };
      voices.push(voice);
    }
    if(!remaining)group.disconnect();
  }

  return {boot,stop,setAudible(value){audible=value;if(!value)stop()},tick(time,stage){
    if(!audible||ctx?.state!=='running'||!tracks.every(track=>track.buffer))return;
    if(bus&&Math.abs(ctx.currentTime-origin-time)>.16)stop();
    if(!bus)start(time,stage);
    for(const track of tracks)if(track.panner)track.panner.pan.setTargetAtTime(stage[track.pan],ctx.currentTime,.045);
  }};
}
