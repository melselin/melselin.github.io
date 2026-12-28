(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,59757,e=>{"use strict";var t=e.i(43476),r=e.i(71645);let o=`#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`,a=`#version 300 es
precision highp float;
precision highp int;

uniform vec2 uResolution;
uniform float uTime;
uniform float uPhase;
uniform float uIntensity;
uniform mat3 uOrient;
uniform int uColorCount;
uniform float uDistort;
uniform vec2 uOffset;
uniform sampler2D uGradient;
uniform float uNoiseAmount;
uniform int uRayCount;
uniform float uZoom;
uniform float uRayWidth;
uniform float uTwist;
uniform float uFlow;
uniform float uCenterFade;
uniform vec4 uPointer;
uniform vec4 uPulses[4];
uniform vec3 uIntro;
uniform float uEncode;
out vec4 outColor;

float hash21(vec2 p) {
  p = floor(p);
  float f = 52.9829189 * fract(dot(p, vec2(0.065, 0.005)));
  return fract(f);
}

mat2 rot30() {
  return mat2(0.8, -0.5, 0.5, 0.8);
}

float layeredNoise(vec2 fragPx) {
  vec2 p = mod(fragPx + vec2(uTime * 30.0, -uTime * 21.0), 1024.0);
  vec2 q = rot30() * p;
  float n = 0.0;
  n += 0.40 * hash21(q);
  n += 0.25 * hash21(q * 2.0 + 17.0);
  n += 0.20 * hash21(q * 4.0 + 47.0);
  n += 0.10 * hash21(q * 8.0 + 113.0);
  n += 0.05 * hash21(q * 16.0 + 191.0);
  return n;
}

float edgeFade(vec2 frag, vec2 res, vec2 offset) {
  vec2 toC = frag - 0.5 * res - offset;
  float r = length(toC) / (0.5 * min(res.x, res.y) * uCenterFade);
  float x = clamp(r, 0.0, 1.0);
  float q = x * x * x * (x * (x * 6.0 - 15.0) + 10.0);
  float s = q * 0.5;
  s = pow(s, 1.5);
  float tail = 1.0 - pow(1.0 - s, 2.0);
  s = mix(s, tail, 0.2);
  float dn = (layeredNoise(frag * 0.15) - 0.5) * 0.0015 * s;
  return clamp(s + dn, 0.0, 1.0);
}

vec2 rot2(vec2 v, float a) {
  float s = sin(a);
  float c = cos(a);
  return mat2(c, -s, s, c) * v;
}

float bendAngle(vec3 q, float t) {
  return 0.8 * sin(q.x * 0.55 + t * 0.6) + 0.7 * sin(q.y * 0.50 - t * 0.5) + 0.6 * sin(q.z * 0.60 + t * 0.7);
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  float t = uPhase;
  float jitterAmp = 0.1 * clamp(uNoiseAmount, 0.0, 1.0);
  vec2 centered = 2.0 * (frag - uOffset) - uResolution;
  vec3 dir = normalize(vec3(centered, uResolution.y * max(uZoom, 1e-3)));
  float marchT = 0.0;
  vec3 col = vec3(0.0);
  float n = layeredNoise(frag);
  float amp = clamp(uDistort, 0.0, 50.0) * 0.15;
  float edge = 0.5 - 0.35 * (uRayWidth - 1.0);
  mat2 twist = mat2(1.0);
  if (uTwist != 0.0) {
    float a = uTwist * length(centered) / uResolution.y;
    float c = cos(a);
    float s = sin(a);
    twist = mat2(c, s, -s, c);
  }

  for (int i = 0; i < 44; ++i) {
    vec3 P = marchT * dir;
    P.z -= 2.0;
    float rad = length(P);
    vec3 Pl = P * (10.0 / max(rad, 1e-6));
    if (uTwist != 0.0) Pl.xy = twist * Pl.xy;
    Pl = uOrient * Pl;

    float stepLen = min(rad - 0.3, n * jitterAmp) + 0.1;

    vec3 Pb = Pl;
    if (amp > 0.0) {
      float grow = smoothstep(0.35, 3.0, marchT);
      float a1 = amp * grow * bendAngle(Pl * 0.6, t);
      float a2 = 0.5 * amp * grow * bendAngle(Pl.zyx * 0.5 + 3.1, t * 0.9);
      Pb.xz = rot2(Pb.xz, a1);
      Pb.xy = rot2(Pb.xy, a2);
    }

    float rayPattern = smoothstep(
      edge,
      edge + 0.2,
      sin(Pb.x + cos(Pb.y) * cos(Pb.z)) * sin(Pb.z + sin(Pb.y) * cos(Pb.x + t))
    );

    if (uRayCount > 0) {
      float ang = atan(Pb.y, Pb.x);
      float comb = 0.5 + 0.5 * cos(float(uRayCount) * ang);
      comb = pow(comb, 3.0);
      rayPattern *= smoothstep(0.15, 0.95, comb);
    }

    float depth = marchT - uFlow;
    vec3 spectral;
    if (uColorCount > 0) {
      float saw = fract(depth * 0.25);
      float tRay = saw * saw * (3.0 - 2.0 * saw);
      spectral = 2.0 * texture(uGradient, vec2(clamp(tRay, 0.0, 1.0), 0.5)).rgb;
    } else {
      spectral = 1.0 + cos(depth * 3.0 + vec3(0.0, 1.0, 2.0));
    }

    col += (0.05 / (0.4 + stepLen)) * smoothstep(5.0, 0.0, rad) * spectral * rayPattern;
    marchT += stepLen;
  }

  col *= edgeFade(frag, uResolution, uOffset);
  col *= uIntensity;

  float unit = 0.5 * min(uResolution.x, uResolution.y);
  float radius = length(frag - 0.5 * uResolution - uOffset) / unit;
  float lift = 1.0;
  for (int k = 0; k < 4; k++) {
    vec4 pulse = uPulses[k];
    if (pulse.y <= 0.0) continue;
    float d = (radius - pulse.x) / pulse.z;
    lift += pulse.y * exp(-d * d) + pulse.w;
  }
  if (uPointer.z > 0.0) {
    vec2 m = (frag - uPointer.xy) / unit;
    lift += uPointer.z * exp(-dot(m, m) / max(uPointer.w * uPointer.w, 1e-4));
  }
  if (uIntro.z > 0.0) {
    vec2 toC = frag - 0.5 * uResolution - uOffset;
    float ang = atan(toC.y, toC.x);
    float streak = 0.5 + 0.22 * sin(ang * 5.0 + 1.3) + 0.16 * sin(ang * 13.0 + 4.1) + 0.12 * sin(ang * 29.0 + 2.2);
    float front = uIntro.x * (0.7 + 0.3 * streak);
    float d = (radius - front) / 0.2;
    lift += uIntro.y * exp(-d * d);
    lift *= smoothstep(front, front - 0.5, radius);
  }

  outColor = vec4(col * lift * uEncode, 1.0);
}`,i=`#version 300 es
precision highp float;
uniform sampler2D uSource;
uniform vec2 uTarget;
uniform vec2 uTexel;
uniform float uLimit;
out vec4 outColor;

void main() {
  vec2 uv = gl_FragCoord.xy / uTarget;
  vec3 color = texture(uSource, uv - uTexel).rgb;
  color += texture(uSource, uv + uTexel).rgb;
  color += texture(uSource, uv + vec2(uTexel.x, -uTexel.y)).rgb;
  color += texture(uSource, uv + vec2(-uTexel.x, uTexel.y)).rgb;
  outColor = vec4(min(color * 0.25, vec3(uLimit)), 1.0);
}`,u=`#version 300 es
precision highp float;
uniform sampler2D uSource;
uniform vec2 uTarget;
uniform vec2 uStep;
out vec4 outColor;

void main() {
  vec2 uv = gl_FragCoord.xy / uTarget;
  vec3 color = texture(uSource, uv).rgb * 0.181862;
  color += (texture(uSource, uv + uStep * 1.423135).rgb + texture(uSource, uv - uStep * 1.423135).rgb) * 0.284316;
  color += (texture(uSource, uv + uStep * 3.326702).rgb + texture(uSource, uv - uStep * 3.326702).rgb) * 0.106598;
  color += (texture(uSource, uv + uStep * 5.242989).rgb + texture(uSource, uv - uStep * 5.242989).rgb) * 0.018156;
  outColor = vec4(color, 1.0);
}`,n=`#version 300 es
precision highp float;
uniform sampler2D uScene;
uniform vec2 uSceneSize;
uniform sampler2D uBloom0;
uniform sampler2D uBloom1;
uniform sampler2D uBloom2;
uniform sampler2D uBloom3;
uniform vec2 uView;
uniform float uExact;
uniform float uDecode;
uniform float uBloom;
uniform float uFade;
uniform float uLightMode;
out vec4 outColor;

vec3 tap(vec2 uv) {
  return textureLod(uScene, uv, 0.0).rgb;
}

vec3 bicubic(vec2 uv) {
  vec2 position = uv * uSceneSize;
  vec2 center = floor(position - 0.5) + 0.5;
  vec2 f = position - center;
  vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f));
  vec2 w1 = 1.0 + f * f * (-2.5 + 1.5 * f);
  vec2 w2 = f * (0.5 + f * (2.0 - 1.5 * f));
  vec2 w3 = f * f * (-0.5 + 0.5 * f);
  vec2 w12 = w1 + w2;
  vec2 t0 = (center - 1.0) / uSceneSize;
  vec2 t3 = (center + 2.0) / uSceneSize;
  vec2 t12 = (center + w2 / w12) / uSceneSize;
  vec3 result = tap(vec2(t0.x, t0.y)) * w0.x * w0.y;
  result += tap(vec2(t12.x, t0.y)) * w12.x * w0.y;
  result += tap(vec2(t3.x, t0.y)) * w3.x * w0.y;
  result += tap(vec2(t0.x, t12.y)) * w0.x * w12.y;
  result += tap(vec2(t12.x, t12.y)) * w12.x * w12.y;
  result += tap(vec2(t3.x, t12.y)) * w3.x * w12.y;
  result += tap(vec2(t0.x, t3.y)) * w0.x * w3.y;
  result += tap(vec2(t12.x, t3.y)) * w12.x * w3.y;
  result += tap(vec2(t3.x, t3.y)) * w3.x * w3.y;
  return max(result, 0.0);
}

float smootherstep01(float t) {
  t = clamp(t, 0.0, 1.0);
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uView;
  vec3 col = uExact > 0.5 ? texelFetch(uScene, ivec2(gl_FragCoord.xy), 0).rgb : bicubic(uv);
  if (uBloom > 0.0) {
    vec3 halo = texture(uBloom0, uv).rgb * 0.42;
    halo += texture(uBloom1, uv).rgb * 0.3;
    halo += texture(uBloom2, uv).rgb * 0.18;
    halo += texture(uBloom3, uv).rgb * 0.1;
    col += halo * uBloom * (uLightMode > 0.5 ? 0.25 : 1.0);
  }
  col = clamp(col * uDecode, 0.0, 1.0);

  float mask = 1.0;
  float edge = uFade * 0.5;
  if (edge > 0.0) {
    mask *= smootherstep01(uv.x / edge) * smootherstep01((1.0 - uv.x) / edge);
    mask *= smootherstep01(uv.y / edge) * smootherstep01((1.0 - uv.y) / edge);
  }

  if (uLightMode > 0.5) {
    float energy = max(max(col.r, col.g), col.b);
    vec3 hue = col / max(energy, 0.0001);
    float neutral = min(hue.r, min(hue.g, hue.b));
    hue = max(hue - vec3(neutral * 0.68), vec3(0.0));
    hue /= max(max(hue.r, max(hue.g, hue.b)), 0.0001);
    vec3 pigment = mix(hue, hue * hue, 0.24) * 0.64;
    float coverage = smoothstep(0.001, 0.32, energy);
    coverage = pow(coverage, 0.72) * 0.92 * mask;
    outColor = vec4(pigment * coverage, coverage);
  } else {
    col *= mask;
    outColor = vec4(col, max(col.r, max(col.g, col.b)));
  }
}`,l={low:.35,medium:.5,high:.7},f={rotate:0,rotate3d:1,hover:2},c=(e,t,r)=>Math.min(r,Math.max(t,e)),s=e=>{if(null==e)return 0;if("number"==typeof e)return e;let t=parseFloat(String(e).trim().replace("px",""));return Number.isNaN(t)?0:t},m=e=>{let t=Math.cos(e),r=Math.sin(e);return[1,0,0,0,t,-r,0,r,t]},h=e=>{let t=Math.cos(e),r=Math.sin(e);return[t,0,r,0,1,0,-r,0,t]},d=(e,t)=>{let r=new Float32Array(9);for(let o=0;o<3;o++)for(let a=0;a<3;a++)r[3*o+a]=e[a]*t[3*o]+e[3+a]*t[3*o+1]+e[6+a]*t[3*o+2];return r},v=(e,t,r)=>{let o=e.createShader(t);return o?(e.shaderSource(o,r),e.compileShader(o),e.getShaderParameter(o,e.COMPILE_STATUS))?o:(e.deleteShader(o),null):null},x=(e,t)=>{let r=v(e,e.VERTEX_SHADER,o),a=v(e,e.FRAGMENT_SHADER,t),i=e.createProgram();if(!r||!a||!i)return null;if(e.attachShader(i,r),e.attachShader(i,a),e.bindAttribLocation(i,0,"aPosition"),e.linkProgram(i),e.deleteShader(r),e.deleteShader(a),!e.getProgramParameter(i,e.LINK_STATUS))return e.deleteProgram(i),null;let u={},n=e.getProgramParameter(i,e.ACTIVE_UNIFORMS);for(let t=0;t<n;t++){let r=e.getActiveUniform(i,t);r&&(u[r.name.replace(/\[0\]$/,"")]=e.getUniformLocation(i,r.name))}return{program:i,uniforms:u}};e.s(["default",0,({colors:e,intensity:o=2,speed:v=.5,animationType:g="rotate3d",distort:p=0,rayCount:E=0,rayWidth:T=1,zoom:w=1,twist:y=0,flow:R=0,centerFade:b=1,grain:M=.8,glow:P=0,offset:A,mouseInteraction:S=!0,mouseStrength:_=.5,hoverDampness:C=.25,clickBurst:F=!0,intro:L=!0,fade:D=0,quality:X="high",resolution:I,lightMode:U=!1,mixBlendMode:k,paused:B=!1,dpr:N,className:z="",style:G})=>{let O=(0,r.useRef)(null),q=(0,r.useRef)(null),Y=(0,r.useRef)(null),[W,V]=(0,r.useState)(0),j={colors:Array.isArray(e)?e.slice(0,64).map(String):[],intensity:Math.max(0,o),speed:v,animation:f[g]??f.rotate3d,distort:Math.max(0,p),rayCount:Math.max(0,Math.floor(E??0)),rayWidth:c(T,.2,2.5),zoom:Math.max(.05,w),twist:y,flow:R,centerFade:c(b,.5,3),grain:c(M,.3,1),glow:Math.max(0,P),offsetX:s(A?.x),offsetY:s(A?.y),mouseInteraction:S,mouseStrength:Math.max(0,_),hoverDampness:c(C,0,1),clickBurst:F,intro:L,fade:c(D,0,1),scale:c(I??l[X]??l.high,.2,1),lightMode:U,paused:B,dpr:N},H=(0,r.useRef)(j);return(0,r.useEffect)(()=>{H.current=j}),(0,r.useEffect)(()=>{let e=O.current,t=q.current,r=t?.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1,powerPreference:"high-performance"});if(!e||!t||!r)return;let o=!!r.getExtension("EXT_color_buffer_float"),l=x(r,a),f=x(r,i),s=x(r,u),v=x(r,n);if(!l||!f||!s||!v)return;let g=e=>{e.preventDefault()},p=()=>V(e=>e+1);t.addEventListener("webglcontextlost",g),t.addEventListener("webglcontextrestored",p);let E=r.createBuffer(),T=r.createVertexArray();r.bindVertexArray(T),r.bindBuffer(r.ARRAY_BUFFER,E),r.bufferData(r.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),r.STATIC_DRAW),r.enableVertexAttribArray(0),r.vertexAttribPointer(0,2,r.FLOAT,!1,0,0);let w=o?r.RGBA16F:r.RGBA8,y=o?1:.25,R=()=>({texture:null,framebuffer:r.createFramebuffer(),width:0,height:0}),b=R(),M=Array.from({length:4},()=>[R(),R()]),P=(e,t,o)=>{e.texture&&e.width===t&&e.height===o||(e.texture&&r.deleteTexture(e.texture),e.texture=r.createTexture(),e.width=t,e.height=o,r.bindTexture(r.TEXTURE_2D,e.texture),r.texStorage2D(r.TEXTURE_2D,1,w,t,o),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MIN_FILTER,r.LINEAR),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MAG_FILTER,r.LINEAR),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_S,r.CLAMP_TO_EDGE),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_T,r.CLAMP_TO_EDGE),r.bindFramebuffer(r.FRAMEBUFFER,e.framebuffer),r.framebufferTexture2D(r.FRAMEBUFFER,r.COLOR_ATTACHMENT0,r.TEXTURE_2D,e.texture,0))},A=(e,o)=>(r.bindFramebuffer(r.FRAMEBUFFER,e?e.framebuffer:null),r.viewport(0,0,e?e.width:t.width,e?e.height:t.height),r.useProgram(o.program),o.uniforms),S=(e,t)=>{r.activeTexture(r.TEXTURE0+e),r.bindTexture(r.TEXTURE_2D,t)},_=r.createTexture(),C=null,F=document.createElement("canvas").getContext("2d",{willReadFrequently:!0}),L=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches??!1,D={x:0,y:0,inside:!1},X={time:0,phase:0,flow:0,kick:0,intro:H.current.intro&&!L?0:1,hoverX:.5,hoverY:.5,smoothX:0,smoothY:0,touch:0,governor:1,slow:0,quick:0},I=[],U=new Float32Array(16),k=0,B=0,N=!0,z=()=>{let o,a=H.current,i=t.width,u=t.height,n=Math.max(1,e.clientWidth),c=Math.max(1,e.clientHeight),x=Math.max(.2,a.scale*X.governor),g=Math.max(1,Math.round(i*x)),p=Math.max(1,Math.round(u*x)),E=g===i&&p===u;r.bindVertexArray(T),P(b,g,p),M.forEach((e,t)=>{let r=Math.max(1,Math.round(n/2**(t+1))),o=Math.max(1,Math.round(c/2**(t+1)));P(e[0],r,o),P(e[1],r,o)}),(e=>{let t=e.join("|");if(t===C)return;C=t;let o=Math.max(1,e.length),a=new Uint8Array(4*o).fill(255);e.forEach((e,t)=>a.set((e=>{if(!F)return[255,255,255];F.clearRect(0,0,1,1),F.fillStyle="#ffffff",F.fillStyle=e,F.fillRect(0,0,1,1);let[t,r,o]=F.getImageData(0,0,1,1).data;return[t,r,o]})(e),4*t)),r.bindTexture(r.TEXTURE_2D,_),r.pixelStorei(r.UNPACK_ALIGNMENT,1),r.texImage2D(r.TEXTURE_2D,0,r.RGBA,o,1,0,r.RGBA,r.UNSIGNED_BYTE,a),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MIN_FILTER,r.LINEAR),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MAG_FILTER,r.LINEAR),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_S,r.CLAMP_TO_EDGE),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_T,r.CLAMP_TO_EDGE)})(a.colors);let w=g/n,R=a.mouseInteraction?X.touch:0,L=n>0?X.smoothX/n*2-1:0,D=c>0?X.smoothY/c*2-1:0,k=.06*a.mouseStrength*R*Math.min(g,p)*.5,B=a.offsetX*w+L*k,N=a.offsetY*w-D*k,z=X.phase;if(0===a.animation){let e=.2*z,t=Math.cos(e);o=[t,0,Math.cos(e+11),0,1,0,Math.cos(e+33),0,t]}else if(1===a.animation){var G;let e,t;o=d(d((e=Math.cos(G=.17*z),[e,-(t=Math.sin(G)),0,t,e,0,0,0,1]),h(.21*z)),m(.31*z))}else{let e=2*X.hoverX-1,t=2*X.hoverY-1;o=d(h(.6*e),m(.6*t))}if(2!==a.animation&&R>0){let e=.3*a.mouseStrength*R;o=d(o,d(h(L*e),m(D*e)))}U.fill(0),I.forEach((e,t)=>{let r=e.age/1.5;U.set([1.7*e.age,1.6*Math.pow(1-r,1.6),.2+.16*e.age,.35*Math.exp(-(7*e.age))],4*t)});let O=.5*Math.min(g,p),q=Math.hypot(.5*g+Math.abs(B),.5*p+Math.abs(N))/Math.max(O,1),Y=1-Math.pow(1-X.intro,3),W=A(b,l);if(S(0,_),r.uniform1i(W.uGradient,0),r.uniform2f(W.uResolution,g,p),r.uniform1f(W.uTime,X.time),r.uniform1f(W.uPhase,z),r.uniform1f(W.uIntensity,a.intensity),r.uniformMatrix3fv(W.uOrient,!1,o),r.uniform1i(W.uColorCount,a.colors.length),r.uniform1f(W.uDistort,a.distort),r.uniform2f(W.uOffset,B,N),r.uniform1f(W.uNoiseAmount,a.grain),r.uniform1i(W.uRayCount,a.rayCount),r.uniform1f(W.uZoom,a.zoom),r.uniform1f(W.uRayWidth,a.rayWidth),r.uniform1f(W.uTwist,a.twist),r.uniform1f(W.uFlow,X.flow),r.uniform1f(W.uCenterFade,a.centerFade*Math.max(1,a.zoom)),r.uniform4f(W.uPointer,X.smoothX*w,(c-X.smoothY)*w,a.mouseInteraction?.7*a.mouseStrength*R:0,.45),r.uniform4fv(W.uPulses,U),r.uniform3f(W.uIntro,Y*(q+.6)/.7,1.6*(1-X.intro),+(X.intro<1)),r.uniform1f(W.uEncode,y),r.drawArrays(r.TRIANGLES,0,3),a.glow>0){let e=b;M.forEach(([t,o])=>{let a=A(t,f);S(0,e.texture),r.uniform1i(a.uSource,0),r.uniform2f(a.uTarget,t.width,t.height),r.uniform2f(a.uTexel,1/e.width,1/e.height),r.uniform1f(a.uLimit,3*y),r.drawArrays(r.TRIANGLES,0,3);let i=A(o,s);S(0,t.texture),r.uniform1i(i.uSource,0),r.uniform2f(i.uTarget,o.width,o.height),r.uniform2f(i.uStep,1/t.width,0),r.drawArrays(r.TRIANGLES,0,3),i=A(t,s),S(0,o.texture),r.uniform1i(i.uSource,0),r.uniform2f(i.uTarget,t.width,t.height),r.uniform2f(i.uStep,0,1/o.height),r.drawArrays(r.TRIANGLES,0,3),e=t})}let V=A(null,v);S(0,b.texture),r.uniform1i(V.uScene,0),M.forEach(([e],t)=>{S(t+1,e.texture),r.uniform1i(V[`uBloom${t}`],t+1)}),r.uniform2f(V.uSceneSize,g,p),r.uniform2f(V.uView,i,u),r.uniform1f(V.uExact,+!!E),r.uniform1f(V.uDecode,1/y),r.uniform1f(V.uBloom,a.glow),r.uniform1f(V.uFade,a.fade),r.uniform1f(V.uLightMode,+!!a.lightMode),r.drawArrays(r.TRIANGLES,0,3);for(let e=4;e>=0;e--)S(e,null)},G=t=>{var r;if(k=0,!N||document.hidden)return;let o=H.current,a=B?Math.min(.05,(t-B)/1e3):1/60;B&&((r=(t-B)/1e3)>1/40?(X.slow+=1,X.quick=0):r<1/55&&(X.quick+=1,X.slow=0),X.slow>20?(X.governor=Math.max(.5,.85*X.governor),X.slow=0):X.quick>180&&X.governor<1&&(X.governor=Math.min(1,1.1*X.governor),X.quick=0)),B=t,!o.intro||L?X.intro=1:X.intro<1&&(X.intro=Math.min(1,X.intro+a/2.4));let i=3*Math.pow(1-X.intro,2),u=!o.paused&&!L;u&&(X.time+=a,X.phase+=a*o.speed*(1+i)+X.kick*a,X.flow+=a*o.flow*1.2),X.kick*=Math.exp(-(3.5*a)),X.kick<.001&&(X.kick=0);let n=o.mouseInteraction&&D.inside&&!L,l=1-Math.exp(-a/(.02+.5*o.hoverDampness));if(n&&X.touch<.01&&(X.smoothX=D.x,X.smoothY=D.y),X.smoothX+=(D.x-X.smoothX)*l,X.smoothY+=(D.y-X.smoothY)*l,X.touch+=(!!n-X.touch)*(1-Math.exp(-a*(n?5:2.5))),2===o.animation&&D.inside){let t=Math.max(1,e.clientWidth),r=Math.max(1,e.clientHeight);X.hoverX+=(c(D.x/t,0,1)-X.hoverX)*l,X.hoverY+=(c(D.y/r,0,1)-X.hoverY)*l}for(let e=I.length-1;e>=0;e--)I[e].age+=a,I[e].age>1.5&&I.splice(e,1);z();let f=X.intro<1||I.length>0||X.kick>0||Math.abs(!!n-X.touch)>.002||Math.abs(D.x-X.smoothX)+Math.abs(D.y-X.smoothY)>.2;u&&(0!==o.speed||o.grain>0||0!==o.flow)||f?k=requestAnimationFrame(G):B=0},W=()=>{k||!N||document.hidden||(k=requestAnimationFrame(G))},j=()=>{let r=H.current,o=Math.max(1,e.clientWidth),a=Math.max(1,e.clientHeight),i=Math.min(r.dpr||window.devicePixelRatio||1,2);t.width=Math.max(1,Math.round(o*i)),t.height=Math.max(1,Math.round(a*i)),z(),W()},K=t=>{let r=e.getBoundingClientRect(),o=t.clientX-r.left,a=t.clientY-r.top;return{x:o,y:a,inside:o>=0&&a>=0&&o<=r.width&&a<=r.height}},$=e=>{let t=K(e);D.x=t.x,D.y=t.y,D.inside=t.inside,W()},Z=e=>{let t=K(e);if(!t.inside)return;D.x=t.x,D.y=t.y,D.inside=!0;let r=H.current;r.mouseInteraction&&r.clickBurst&&!L&&(I.length>=4&&I.shift(),I.push({age:0}),X.kick=Math.min(5,X.kick+2.4)),W()},J=()=>{D.inside=!1,W()},Q=()=>{B=0,W()},ee=new ResizeObserver(j);ee.observe(e);let et=new IntersectionObserver(e=>{(N=e.some(e=>e.isIntersecting))&&(B=0,W())});et.observe(e),window.addEventListener("pointermove",$,{passive:!0}),window.addEventListener("pointerdown",Z,{passive:!0}),document.documentElement.addEventListener("pointerleave",J),document.addEventListener("visibilitychange",Q),j();let er=H.current.dpr;return Y.current=()=>{let e=H.current;if(e.dpr!==er){er=e.dpr,j();return}k||z(),W()},()=>{cancelAnimationFrame(k),Y.current=null,t.removeEventListener("webglcontextlost",g),t.removeEventListener("webglcontextrestored",p),ee.disconnect(),et.disconnect(),window.removeEventListener("pointermove",$),window.removeEventListener("pointerdown",Z),document.documentElement.removeEventListener("pointerleave",J),document.removeEventListener("visibilitychange",Q),[b,...M.flat()].forEach(e=>{e.texture&&r.deleteTexture(e.texture),r.deleteFramebuffer(e.framebuffer)}),r.deleteTexture(_),[l,f,s,v].forEach(e=>r.deleteProgram(e.program)),r.deleteBuffer(E),r.deleteVertexArray(T),t.isConnected||r.isContextLost()||r.getExtension("WEBGL_lose_context")?.loseContext()}},[W]),(0,r.useEffect)(()=>{Y.current?.()}),(0,t.jsx)("div",{ref:O,className:`prismatic-burst-container${z?` ${z}`:""}`,style:G,children:(0,t.jsx)("canvas",{ref:q,className:"prismatic-burst-canvas",style:k&&"none"!==k?{mixBlendMode:k}:void 0,"aria-hidden":"true"})})}])},22451,function(e){e.n(e.i(59757))}]);