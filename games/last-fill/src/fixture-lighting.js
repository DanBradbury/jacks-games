import {ShaderChunk} from 'three';
import './light-culling.js';

// At a distance a fixture subtends a small solid angle. Integrate it as a
// single incident direction on rough paint, concrete, bark and glass. Keep
// the full rectangular reflection on polished metal and clear-coated paint.
const fixtureLighting = `
#if NUM_RECT_AREA_LIGHTS > 0
void fixtureLight(RectAreaLight light, vec3 position, vec3 normal, vec3 viewDir,
                  vec3 coatNormal, PhysicalMaterial material, inout ReflectedLight result) {
  vec3 offset = light.position - position;
  float distanceSq = max(dot(offset, offset), 0.0001);
  vec3 direction = offset * inversesqrt(distanceSq);
  vec3 areaVector = 4.0 * cross(light.halfWidth, light.halfHeight);
  float projectedArea = dot(areaVector, direction);
  if (projectedArea <= 0.0) return;
  // Close to a window or fluorescent tube its edges span multiple directions.
  float extentSq = dot(light.halfWidth, light.halfWidth) + dot(light.halfHeight, light.halfHeight);
  float farWeight = smoothstep(4.0 * extentSq, 9.0 * extentSq, distanceSq);
  vec3 radiance = light.color;
  if (farWeight < 1.0) {
    light.color = radiance * (1.0 - farWeight);
    RE_Direct_RectArea_Physical(light, position, normal, viewDir, coatNormal, material, result);
    if (farWeight == 0.0) return;
  }
  if (dot(direction, normal) <= 0.0) return;
  IncidentLight incident;
  incident.visible = true;
  incident.direction = direction;
  incident.color = radiance * farWeight * projectedArea / (distanceSq + extentSq);
  RE_Direct_Physical(incident, position, normal, viewDir, coatNormal, material, result);
}
#undef RE_Direct_RectArea
#define RE_Direct_RectArea fixtureLight
#endif
`;

// Three's area lights skip the clearcoat, which left wet lacquer with no tube
// reflections. Integrate the fixture over the coat's tight lobe, where its shape
// is visible, and treat it as a single direction for the broad base underneath.
const lacquerLighting = `
#if NUM_RECT_AREA_LIGHTS > 0
void lacquerLight(RectAreaLight light, vec3 position, vec3 normal, vec3 viewDir,
                  vec3 coatNormal, PhysicalMaterial material, inout ReflectedLight result) {
  vec3 offset = light.position - position;
  float distanceSq = max(dot(offset, offset), 0.0001);
  vec3 direction = offset * inversesqrt(distanceSq);
  float extentSq = dot(light.halfWidth, light.halfWidth) + dot(light.halfHeight, light.halfHeight);
  float projectedArea = max(0., dot(4.0 * cross(light.halfWidth, light.halfHeight), direction));
  vec3 irradiance = light.color * projectedArea / (distanceSq + extentSq) * saturate(dot(normal, direction));
  result.directDiffuse += irradiance * BRDF_Lambert(material.diffuseColor);
  result.directSpecular += irradiance * BRDF_GGX(direction, viewDir, normal, material);
  #ifdef USE_CLEARCOAT
    vec3 corners[4];
    corners[0] = light.position + light.halfWidth - light.halfHeight;
    corners[1] = light.position - light.halfWidth - light.halfHeight;
    corners[2] = light.position - light.halfWidth + light.halfHeight;
    corners[3] = light.position + light.halfWidth + light.halfHeight;
    vec2 uv = LTC_Uv(coatNormal, viewDir, material.clearcoatRoughness);
    vec4 t1 = texture2D(ltc_1, uv), t2 = texture2D(ltc_2, uv);
    mat3 lobe = mat3(vec3(t1.x, 0., t1.y), vec3(0., 1., 0.), vec3(t1.z, 0., t1.w));
    clearcoatSpecularDirect += light.color * (.04 * t2.x + .96 * t2.y) *
      LTC_Evaluate(coatNormal, viewDir, position, lobe, corners);
  #endif
}
#undef RE_Direct_RectArea
#define RE_Direct_RectArea lacquerLight
#endif
`;

// Trees, pasture and livestock stand beyond the canopy's reach, and walls hide it
// from the shop's stock. Leave the area lights out of those programs altogether.
export function beyondCanopy(...materials){
  for (const material of materials) material.userData.noAreaLights = true;
}
const areaBlock=/#if \( NUM_RECT_AREA_LIGHTS > 0 \) && defined\( RE_Direct_RectArea \)[\s\S]*?#pragma unroll_loop_end\s*#endif/;

export function optimizeFixtureLighting(scene){
  const materials = new Set();
  scene.traverse(object => {
    if (object.isMesh) materials.add(object.material);
  });
  const chunk = ShaderChunk.lights_fragment_begin, shaded = chunk.replace(areaBlock, '');
  if (shaded === chunk) throw Error('Area light loop changed in this version of three');
  for (const material of materials) {
    if (!material.isMeshStandardMaterial) continue;
    const dark = material.userData.noAreaLights;
    const coated = material.clearcoat > 0;
    if (!dark && !coated && material.roughness < .26) continue;
    const compile = material.onBeforeCompile;
    const key = material.customProgramCacheKey();
    material.customProgramCacheKey = () => key + (dark ? ':dark' : coated ? ':lacquer' : ':fixtures');
    material.onBeforeCompile = function(shader, renderer) {
      compile.call(this, shader, renderer);
      if (dark) {
        shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_begin>', shaded);
        return;
      }
      const include = '#include <lights_physical_pars_fragment>';
      shader.fragmentShader = shader.fragmentShader.replace(include, include + '\n' + (coated ? lacquerLighting : fixtureLighting));
    };
  }
}
