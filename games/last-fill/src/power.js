// Shared with the soundtrack, which loads ahead of the 3D bundle. Keep three out.
const smooth=(a,b,t)=>{const u=Math.min(1,Math.max(0,(t-a)/(b-a)));return u*u*(3-2*u)};

// The station's supply, 0..1, as a pure function of film time so scrubbing and
// the fixed-frame export agree. The craft drags the line down as it passes and
// holds it low while the beam is lit.
const chatter=t=>.5+.5*Math.sin(t*71.3)*Math.sin(t*43.7+1.3)*Math.sin(t*17.9+.4);
export function mainsLevel(t){
  // A tired ballast stutters once while the walker crosses the forecourt.
  const stutter=smooth(11.30,11.33,t)*(1-smooth(11.62,11.66,t))*(chatter(t)>.52?.55:.08);
  const pass=smooth(29.0,29.25,t)*(1-smooth(29.9,30.25,t));
  const drain=smooth(34.3,34.75,t)*(1-smooth(44.35,45.2,t));
  const strike=smooth(44.35,44.5,t)*(1-smooth(45.1,45.3,t));
  const flutter=.55+.45*chatter(t);
  return Math.max(.02,1-stutter-pass*(.35+.55*chatter(t))-drain*(.72+.16*flutter)*(1-.5*strike*chatter(t*1.3)));
}
// Courtesy lamp follows the driver's door switch.
export const courtesyLevel=t=>smooth(19.86,19.98,t)*(1-smooth(27.42,27.62,t));
export const beamLevel=t=>smooth(34.5,35.7,t)*(1-smooth(43.73,44,t));
// Shutter opens on the first frame of the store and closes on the empty road.
export const shutter=t=>smooth(.05,1.35,t)*(1-smooth(46.7,47.85,t));
