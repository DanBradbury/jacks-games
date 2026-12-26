import * as T from 'three';

export const waterLayer=1;
// Playback camera includes reflection surfaces. Their secondary cameras render layer 0.
export const reflectionLayer=2;

const bloomLevels=6;

// The camera negative. Everything up to `finish` stays in scene-linear light, so
// tubes and lightning carry more energy into the glare than gray sky or concrete.
//   picture  → opaque and transparent scene, multisampled, with resolved depth
//   ambient  → half-resolution contact occlusion from that depth
//   water    → rain and pane droplets refracting the picture
//   glare[]  → progressively halved mips of the bright sources, summed back up
//   finish   → occlusion, glare, lens falloff, tone curve, print grade and grain
export function cameraLens(renderer,samples){
  const depth=new T.DepthTexture(1,1,T.UnsignedIntType);
  const picture=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples,depthTexture:depth});
  const water=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false});
  const ambient=new T.WebGLRenderTarget(1,1,{depthBuffer:false});
  const ambientSoft=ambient.clone();
  const glare=Array.from({length:bloomLevels},()=>water.clone());
  const optics={backdrop:{value:picture.texture},surfaceDepth:{value:depth},resolution:{value:new T.Vector2()}};
  const camera=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const quad=new T.Mesh(new T.PlaneGeometry(2,2));quad.frustumCulled=false;
  const screen=new T.Scene();screen.add(quad);
  function pass(fragment,uniforms,props){
    return new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,toneMapped:false,...props,
      vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:'varying vec2 v;'+fragment});
  }
  const lensRange={value:new T.Vector2()},halfTexel={value:new T.Vector2()};
  const eyeDepth=`uniform sampler2D surfaceDepth;uniform vec2 lensRange;
    float eyeDepth(vec2 uv){float z=texture2D(surfaceDepth,uv).r;
      return lensRange.x*lensRange.y/(lensRange.y-z*(lensRange.y-lensRange.x));}`;

  // Horizon search along a rotated spiral in world-scaled steps. It settles the
  // pumps, tires, shelves and cabin trim onto the surfaces they touch.
  const occlude=pass(eyeDepth+`
    uniform vec2 halfTexel,frustum;
    vec3 at(vec2 uv){float d=eyeDepth(uv);return vec3((uv*2.-1.)*frustum*d,-d);}
    void main(){
      vec3 p=at(v);
      if(-p.z>38.){gl_FragColor=vec4(1.);return;}
      vec3 l=at(v-vec2(halfTexel.x,0.)),r=at(v+vec2(halfTexel.x,0.));
      vec3 b=at(v-vec2(0.,halfTexel.y)),t=at(v+vec2(0.,halfTexel.y));
      // Take the flatter neighbour on each axis so normals survive silhouettes.
      vec3 dx=abs(l.z-p.z)<abs(r.z-p.z)?p-l:r-p;
      vec3 dy=abs(b.z-p.z)<abs(t.z-p.z)?p-b:t-p;
      vec3 n=normalize(cross(dx,dy));
      float radius=mix(.16,.62,smoothstep(.5,5.,-p.z));
      float spin=6.2831853*fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
      float sum=0.;
      for(int i=0;i<12;i++){
        float k=(float(i)+.5)/12.,a=spin+float(i)*2.3999632;
        vec2 step_=vec2(cos(a),sin(a))*k*min(radius/(-p.z),.36)/frustum*.5;
        vec3 q=at(v+step_)-p;
        float d2=dot(q,q);
        float falloff=max(0.,1.-d2/(radius*radius));
        sum+=max(0.,dot(q,n)/sqrt(d2+1e-5)-.10)*falloff*falloff;
      }
      float ao=pow(clamp(1.-sum*.30,0.,1.),1.5);
      gl_FragColor=vec4(mix(ao,1.,smoothstep(16.,38.,-p.z)));
    }`,{surfaceDepth:{value:depth},lensRange,halfTexel,frustum:{value:new T.Vector2()}});
  const settle=pass(eyeDepth+`
    uniform sampler2D src;uniform vec2 halfTexel;
    void main(){
      float d=eyeDepth(v),sum=0.,weight=0.;
      for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++){
        vec2 uv=v+(vec2(x,y)-.5)*halfTexel;
        float w=max(.0005,1.-abs(eyeDepth(uv)-d)/(.03*d+.01));
        sum+=texture2D(src,uv).r*w;weight+=w;
      }
      gl_FragColor=vec4(sum/weight);
    }`,{src:{value:ambient.texture},surfaceDepth:{value:depth},lensRange,halfTexel});

  const composite=`uniform sampler2D src,waterImage,ambient;
    vec3 sceneColor(vec2 uv){
      vec4 w=texture2D(waterImage,uv);vec3 c=texture2D(src,uv).rgb;
      // Lamps, glare and lit fog sit in front of the crease, so they keep their value.
      float ao=mix(texture2D(ambient,uv).r,1.,smoothstep(.35,1.4,max(c.r,max(c.g,c.b))));
      return max(c*ao*(1.-w.a)+w.rgb,vec3(0.));
    }`;
  const images={src:{value:picture.texture},waterImage:{value:water.texture},ambient:{value:ambientSoft.texture}};
  const threshold=pass(composite+`uniform vec2 texel;void main(){
    // Weight the four taps by brightness. A single hot rain bead cannot flicker the glare.
    vec3 sum=vec3(0.);float total=0.;
    for(int i=0;i<4;i++){
      vec2 o=vec2(i<2?-.5:.5,(i==0||i==2)?-.5:.5)*texel;
      vec3 c=sceneColor(v+o);float peak=max(c.r,max(c.g,c.b));
      c*=smoothstep(.62,2.2,peak);
      float w=1./(1.+peak);sum+=min(c,vec3(24.))*w;total+=w;
    }
    gl_FragColor=vec4(sum/total,1.);
  }`,{...images,texel:{value:new T.Vector2()}});
  const shrink=pass(`uniform sampler2D src;uniform vec2 texel;void main(){
    vec3 c=texture2D(src,v).rgb*4.;
    c+=texture2D(src,v+texel).rgb+texture2D(src,v-texel).rgb;
    c+=texture2D(src,v+vec2(texel.x,-texel.y)).rgb+texture2D(src,v+vec2(-texel.x,texel.y)).rgb;
    gl_FragColor=vec4(c/8.,1.);
  }`,{src:{value:null},texel:{value:new T.Vector2()}});
  const spread=pass(`uniform sampler2D src;uniform vec2 texel;uniform float gain;void main(){
    vec3 c=vec3(0.);
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)
      c+=texture2D(src,v+vec2(x,y)*texel).rgb*float((2-abs(x))*(2-abs(y)));
    gl_FragColor=vec4(c/16.*gain,1.);
  }`,{src:{value:null},texel:{value:new T.Vector2()},gain:{value:1}},
    {transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendEquation:T.AddEquation});

  const finish=pass(composite+`uniform sampler2D glow;uniform float film,exposure,aspect;uniform vec2 resolution;
    float hash(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
    void main(){
      vec2 centered=(v-.5)*vec2(min(aspect,1.),min(1./aspect,1.))*vec2(1.,1.);
      float r2=dot(centered,centered);
      // Slight lateral colour at the edge of the field, none in the middle.
      vec2 fringe=(v-.5)*r2*.0055;
      vec3 c=sceneColor(v);
      if(r2>.06){c.r=sceneColor(v+fringe).r;c.b=sceneColor(v-fringe).b;}
      // Recover the edge contrast lost to scaling. Back off around lamps, where
      // an overshoot in linear light would ring.
      vec2 px=1./resolution;
      vec3 near=(texture2D(src,v+vec2(px.x,0.)).rgb+texture2D(src,v-vec2(px.x,0.)).rgb+
                 texture2D(src,v+vec2(0.,px.y)).rgb+texture2D(src,v-vec2(0.,px.y)).rgb)*.25;
      vec3 detail=texture2D(src,v).rgb-near;
      vec3 bright=max(near,c);float peak=max(bright.r,max(bright.g,bright.b));
      c=max(c+clamp(detail,-.35*c,.35*c)*.55/(1.+24.*peak*peak),0.);
      c+=texture2D(glow,v).rgb;
      c*=1.-1.05*smoothstep(.06,.62,r2);
      c*=exposure;
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      c=gl_FragColor.rgb;
      // Print grade: a gentle toe holds true black, shadows lean toward the
      // storm's blue-green and highlights toward tungsten.
      float y=dot(c,vec3(.2126,.7152,.0722));
      c=mix(vec3(y),c,1.13);
      c*=mix(vec3(.90,1.00,1.09),vec3(1.045,1.,.94),smoothstep(.015,.42,y));
      c=max(c-.0011,0.);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      // Grain rides on the exposed emulsion and advances at 24 frames a second.
      vec3 cell=vec3(gl_FragCoord.xy,mod(floor(film*24.),911.));
      float n=hash(cell)+hash(cell+57.3)-1.;
      float luma=dot(gl_FragColor.rgb,vec3(.299,.587,.114));
      gl_FragColor.rgb+=n*(.006+.030*sqrt(luma)*(1.-luma));
    }`,{...images,glow:{value:glare[0].texture},film:{value:0},resolution:optics.resolution,exposure:{value:1},aspect:{value:1}},{toneMapped:true});

  function run(material,target,clear=true){
    quad.material=material;renderer.setRenderTarget(target);
    const auto=renderer.autoClear;renderer.autoClear=clear;
    renderer.render(screen,camera);renderer.autoClear=auto;
  }
  return {
    optics,picture,
    async prepare(scene,view){
      // Compile later shots (hands, car and craft) against the same linear
      // render target used in playback, before the film clock starts.
      renderer.setRenderTarget(picture);
      try{await renderer.compileAsync(scene,view)}
      finally{renderer.setRenderTarget(null)}
    },
    resize(w,h){
      picture.setSize(w,h);water.setSize(w,h);optics.resolution.value.set(w,h);
      const hw=Math.ceil(w/2),hh=Math.ceil(h/2);
      ambient.setSize(hw,hh);ambientSoft.setSize(hw,hh);halfTexel.value.set(1/hw,1/hh);
      threshold.uniforms.texel.value.set(1/hw,1/hh);finish.uniforms.aspect.value=w/h;
      glare.forEach((level,i)=>level.setSize(Math.max(1,hw>>i),Math.max(1,hh>>i)));
    },
    draw(scene,view,film,exposure){
      renderer.setRenderTarget(picture);renderer.render(scene,view);
      const tan=Math.tan(view.fov*Math.PI/360);
      lensRange.value.set(view.near,view.far);
      occlude.uniforms.frustum.value.set(tan*view.aspect,tan);
      run(occlude,ambient);run(settle,ambientSoft);
      // Water samples the resolved scene and its depth. Keep it on a separate
      // transparent target to avoid reading pixels we are currently writing.
      const background=scene.background,mask=view.layers.mask,alpha=renderer.getClearAlpha();
      const update=scene.matrixWorldAutoUpdate;
      scene.matrixWorldAutoUpdate=false;scene.background=null;view.layers.set(waterLayer);
      renderer.setClearAlpha(0);renderer.setRenderTarget(water);renderer.render(scene,view);
      renderer.setClearAlpha(alpha);scene.background=background;view.layers.mask=mask;scene.matrixWorldAutoUpdate=update;
      run(threshold,glare[0]);
      for(let i=1;i<bloomLevels;i++){
        shrink.uniforms.src.value=glare[i-1].texture;
        shrink.uniforms.texel.value.set(1/glare[i-1].width,1/glare[i-1].height);
        run(shrink,glare[i]);
      }
      for(let i=bloomLevels-1;i>0;i--){
        spread.uniforms.src.value=glare[i].texture;
        spread.uniforms.texel.value.set(1/glare[i].width,1/glare[i].height);
        spread.uniforms.gain.value=i===1?.15:.92;
        // The sharpest mip would only fatten the source itself, so replace it.
        run(spread,glare[i-1],i===1);
      }
      finish.uniforms.film.value=film;finish.uniforms.exposure.value=exposure;
      run(finish,null);
    }
  };
}
