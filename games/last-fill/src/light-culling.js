import * as T from 'three';

// Three evaluates the full BRDF for every light on every pixel, including
// pixels outside a spot's cone, behind a one-sided area light, or facing away.
// With seventeen fixtures on the lot that was most of the frame. These early
// outs skip terms that evaluate to zero. Area lights, which have no falloff
// distance of their own, also ease out between 13 and 17 metres.
const direct='RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
const area='RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
const chunk=T.ShaderChunk.lights_fragment_begin;
if(!chunk.includes(direct)||!chunk.includes(area))throw Error('Light loop changed in this version of three');
const facing=(direction,slack)=>`(dot(geometryNormal,${direction})>${slack}||dot(geometryClearcoatNormal,${direction})>${slack})`;
T.ShaderChunk.lights_fragment_begin=chunk
  .replaceAll(direct,`if(directLight.visible&&any(greaterThan(directLight.color,vec3(1e-5)))&&${facing('directLight.direction','0.')}){${direct}}`)
  .replace(area,`{
    vec3 toLamp=rectAreaLight.position-geometryPosition;float reach=length(toLamp);
    // The slack covers the lamp's own extent when it straddles the horizon.
    float extent=length(rectAreaLight.halfWidth)+length(rectAreaLight.halfHeight);
    if(reach<17.&&dot(cross(rectAreaLight.halfWidth,rectAreaLight.halfHeight),toLamp)>0.&&${facing('toLamp','-extent')}){
      rectAreaLight.color*=1.-smoothstep(13.,17.,reach);
      ${area}
    }}`);
