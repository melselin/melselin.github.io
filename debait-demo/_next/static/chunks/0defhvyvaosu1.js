(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,8582,e=>{"use strict";var t=e.i(43476),o=e.i(71645);let r=`#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`,a=`#version 300 es
precision highp float;
uniform vec2 uView;
uniform float uZoom;
uniform float uPhase;
uniform float uTwinkleClock;
uniform float uRings;
uniform vec3 uColors[8];
uniform int uColorCount;
uniform int uStreakCount;
uniform int uColumns;
uniform float uWidth;
uniform float uTail;
uniform float uTwinkle;
uniform float uHead;
uniform float uDepth;
uniform vec4 uMouse;
uniform vec3 uLens;
uniform float uLightMode;
uniform float uEncode;
out vec4 outColor;

const vec3 CAMERA = vec3(0.0, -0.8888889, -0.2222222);
const float TAU = 6.28318530718;
const float SPACING = 0.005;
const float REACH = 0.32;

uint scramble(uint x) {
  x ^= x >> 16;
  x *= 0x7feb352du;
  x ^= x >> 15;
  x *= 0x846ca68bu;
  x ^= x >> 16;
  return x;
}

float unit(uint x) {
  return float(x & 0xffffu) / 65535.0;
}

float stroke(float d, float w) {
  float s = max(0.75 * w, 0.55);
  return 0.75 * w / s * exp(-0.5 * d * d / (s * s));
}

float orb(float d, float r) {
  float s = max(0.6 * r, 0.7);
  float e = 0.6 * r / s;
  return e * e * exp(-0.5 * d * d / (s * s));
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 screen = (2.0 * frag - uView) / uView.x;
  vec2 p = screen;
  mat2 warp = mat2(1.0);
  if (uLens.z > 0.0) {
    vec2 o = p - uLens.xy;
    float e = uLens.z * exp(-dot(o, o) / (REACH * REACH));
    p -= o * e;
    warp = mat2(1.0 - e) + outerProduct(o, o) * (2.0 * e / (REACH * REACH));
  }

  vec3 dir = vec3(p, uZoom);
  vec3 exits = (1.0 - CAMERA * sign(dir)) / max(abs(dir), vec3(1e-6));
  float u = min(exits.x, min(exits.y, exits.z));
  for (int i = 0; i < 5; i++) {
    vec3 h = CAMERA + u * dir;
    vec3 h2 = h * h;
    u -= (dot(h2, h2) - 1.0) / (4.0 * dot(dir, h2 * h));
  }
  vec3 hit = CAMERA + u * dir;
  vec3 normal = hit * hit * hit;
  float facing = dot(normal, dir);
  vec3 stepX = u * (vec3(1.0, 0.0, 0.0) - dir * (normal.x / facing));
  vec3 stepY = u * (vec3(0.0, 1.0, 0.0) - dir * (normal.y / facing));
  float ring = hit.y * hit.y + hit.z * hit.z;
  float theta = atan(hit.z, hit.y);
  mat2 jacobian = mat2(
    stepX.x,
    (hit.y * stepX.z - hit.z * stepX.y) / ring,
    stepY.x,
    (hit.y * stepY.z - hit.z * stepY.y) / ring
  ) * warp * (2.0 / uView.x);

  vec2 gradX = vec2(jacobian[0][0], jacobian[1][0]);
  vec2 gradTheta = vec2(jacobian[0][1], jacobian[1][1]);
  float scale = max(length(gradX), 1e-8);
  float det = max(abs(gradX.x * gradTheta.y - gradX.y * gradTheta.x), 1e-12);
  float along = scale / det;
  float skew = dot(gradX, gradTheta) / det;
  float spacing = SPACING / scale;
  float detail = smoothstep(1.6, 3.2, spacing);
  if (detail <= 0.0) {
    outColor = vec4(0.0, 0.0, 0.0, 1.0);
    return;
  }
  float halfWidth = min(uWidth / scale, 0.2 * spacing);
  float headRadius = min(2.0 * uWidth / scale, 0.35 * spacing);
  float headReach = 4.0 * max(0.6 * headRadius, 0.7);
  float edge = uColumns > 1 ? 1.0 : 0.5;
  float period = TAU / uRings;
  float fog = exp(-max(u * length(dir) - 0.6, 0.0) * 1.6 * uDepth);

  float boost = 1.0;
  if (uMouse.z > 0.0) {
    vec2 m = screen - uMouse.xy;
    boost += 2.0 * uMouse.z * exp(-dot(m, m) / max(uMouse.w * uMouse.w, 1e-4));
  }

  int count = max(uColorCount, 1);
  vec3 total = vec3(0.0);
  for (int layer = 0; layer < 16; layer++) {
    if (layer >= uStreakCount) break;
    float x = hit.x + float(layer) * SPACING / 8.0;
    float nearest = floor(x / SPACING + 0.5);
    float side = x >= nearest * SPACING ? 1.0 : -1.0;
    for (int k = 0; k < 2; k++) {
      if (k >= uColumns) break;
      float column = nearest + side * float(k);
      float across = (x - column * SPACING) / scale;
      uint seed = scramble(uint(int(column) + 65536) + uint(layer) * 0x9e3779b9u);
      uint next = scramble(seed);
      float hue = unit(seed >> 16);
      float delta = theta - uPhase * (1.0 + floor(unit(seed) * 16.0) / 16.0) - unit(next) * period;
      delta -= period * floor(delta / period + 0.5);
      float ahead = delta * along - across * skew;
      if (abs(ahead) > headReach && (delta > 0.0 || -delta * uTail > 3.2)) continue;
      float behind = max(-delta, 0.0);
      float fall = exp(-uTail * behind) * (1.0 - smoothstep(0.5, 0.95, behind / (0.5 * period)));
      fall *= 1.0 - smoothstep(1.2, 3.2, uTail * behind);
      float reach = length(vec2(across, ahead));
      float trail = stroke(ahead > 0.0 ? reach : abs(across), halfWidth * mix(0.4, 1.0, fall)) * fall;
      float glint = orb(reach, headRadius) * mix(3.0, 1.8, uLightMode);
      float weight = mix(1.5, 1.0 + sin(uTwinkleClock + 7.0 * hue + 4.0), uTwinkle);
      weight *= 1.0 - smoothstep(0.72 * edge, edge, abs(across) / spacing);
      vec3 color = uColors[min(int(hue * float(count)), count - 1)];
      vec3 hot = mix(color, vec3(1.0), uHead * (1.0 - uLightMode));
      total += (trail * color + glint * hot) * weight;
    }
  }

  outColor = vec4(total * fog * boost * detail * uEncode, 1.0);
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
uniform sampler2D uBloom0;
uniform sampler2D uBloom1;
uniform sampler2D uBloom2;
uniform sampler2D uBloom3;
uniform vec2 uView;
uniform float uDecode;
uniform float uGlow;
uniform float uBloom;
uniform float uPresence;
uniform float uOpacity;
uniform float uFade;
uniform float uLightMode;
uniform vec3 uTopColor;
uniform float uTopGlow;
out vec4 outColor;

float smootherstep01(float t) {
  t = clamp(t, 0.0, 1.0);
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uView;
  vec3 light = texelFetch(uScene, ivec2(gl_FragCoord.xy), 0).rgb;
  if (uBloom > 0.0) {
    vec3 halo = texture(uBloom0, uv).rgb * 0.42;
    halo += texture(uBloom1, uv).rgb * 0.3;
    halo += texture(uBloom2, uv).rgb * 0.18;
    halo += texture(uBloom3, uv).rgb * 0.1;
    light += halo * uBloom * (uLightMode > 0.5 ? 0.2 : 1.0);
  }
  light *= uDecode * uGlow * uPresence;

  if (uLightMode < 0.5 && uTopGlow > 0.0) {
    float aspect = uView.x / uView.y;
    vec2 q = vec2((uv.x - 0.5) * aspect, 1.04 - uv.y);
    float spread = 0.34 * max(aspect, 0.75);
    float core = exp(-q.x * q.x / (spread * spread) - q.y * q.y / 0.06);
    float halo = exp(-q.x * q.x / (3.6 * spread * spread) - q.y * q.y / 0.18);
    light += uTopColor * uTopGlow * (core * 0.85 + halo * 0.3) * uPresence;
  }

  vec3 lit = max(light, 0.0);
  vec3 mapped = sqrt(1.0 - exp(-1.3 * lit * lit / (lit + 0.025)));
  float peak = max(mapped.r, max(mapped.g, mapped.b));

  float mask = uOpacity;
  float edge = uFade * 0.5;
  if (edge > 0.0) {
    mask *= smootherstep01(uv.x / edge) * smootherstep01((1.0 - uv.x) / edge);
    mask *= smootherstep01(uv.y / edge) * smootherstep01((1.0 - uv.y) / edge);
  }
  float grain = (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;

  if (uLightMode > 0.5) {
    float coverage = clamp(smoothstep(0.0, 0.5, peak) * mask * 0.94 + grain, 0.0, 1.0);
    vec3 chroma = sqrt(clamp(lit / max(max(lit.r, max(lit.g, lit.b)), 1e-6), 0.0, 1.0));
    chroma = pow(chroma, vec3(1.35));
    chroma /= max(max(chroma.r, max(chroma.g, chroma.b)), 1e-4);
    float saturation = 1.0 - min(chroma.r, min(chroma.g, chroma.b));
    chroma = mix(vec3(0.3), chroma, smoothstep(0.08, 0.35, saturation));
    outColor = vec4(chroma * coverage, coverage);
  } else {
    vec3 color = clamp(mapped + grain, 0.0, 1.0) * mask;
    outColor = vec4(color, max(color.r, max(color.g, color.b)));
  }
}`,l=2*Math.PI,f=(e,t,o)=>Math.min(o,Math.max(t,e)),m=(e,t,o)=>{let r=e.createShader(t);return r?(e.shaderSource(r,o),e.compileShader(r),e.getShaderParameter(r,e.COMPILE_STATUS))?r:(e.deleteShader(r),null):null},c=(e,t)=>{let o=m(e,e.VERTEX_SHADER,r),a=m(e,e.FRAGMENT_SHADER,t),i=e.createProgram();if(!o||!a||!i)return null;if(e.attachShader(i,o),e.attachShader(i,a),e.bindAttribLocation(i,0,"aPosition"),e.linkProgram(i),e.deleteShader(o),e.deleteShader(a),!e.getProgramParameter(i,e.LINK_STATUS))return e.deleteProgram(i),null;let u={},n=e.getProgramParameter(i,e.ACTIVE_UNIFORMS);for(let t=0;t<n;t++){let o=e.getActiveUniform(i,t);o&&(u[o.name.replace(/\[0\]$/,"")]=e.getUniformLocation(i,o.name))}return{program:i,uniforms:u}};e.s(["default",0,({colors:e=["#ffffff"],backgroundColor:r="#94a3b8",speed:m=.3,streakCount:s=2,streakWidth:d=.8,streakLength:h=1,glow:x=1,density:g=.6,twinkle:p=.3,zoom:v=3,backgroundGlow:w=.1,headGlow:T=.6,depth:E=.5,bloom:b=.35,opacity:A=1,mouseInteraction:M=!0,mouseStrength:R=.4,mouseRadius:C=.45,mouseDampening:y=.15,lens:S=.5,holdToWarp:L=!0,intro:k=!0,fade:P=0,lightMode:_=!1,mixBlendMode:F,paused:X=!1,dpr:D,className:G="",style:I})=>{let B=(0,o.useRef)(null),U=(0,o.useRef)(null),N=(0,o.useRef)(null),[V,W]=(0,o.useState)(0),Y={colors:(Array.isArray(e)&&e.length?e:["#ffffff"]).slice(0,8).map(String),backgroundColor:String(r),speed:m,streakCount:Math.round(f(s,1,16)),streakWidth:Math.max(.05,d),streakLength:Math.max(.05,h),glow:Math.max(0,x),density:g,twinkle:f(p,0,1),zoom:Math.max(.1,v),backgroundGlow:Math.max(0,w),headGlow:f(T,0,1),depth:Math.max(0,E),bloom:Math.max(0,b),opacity:f(A,0,1),mouseInteraction:M,mouseStrength:Math.max(0,R),mouseRadius:Math.max(.01,C),mouseDampening:Math.max(0,y),lens:f(S,0,1),holdToWarp:L,intro:k,fade:f(P,0,1),lightMode:_,paused:X,dpr:D},z=(0,o.useRef)(Y);return(0,o.useEffect)(()=>{z.current=Y}),(0,o.useEffect)(()=>{let e=B.current,t=U.current,o=t?.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1,powerPreference:"high-performance"});if(!e||!t||!o)return;let r=!!o.getExtension("EXT_color_buffer_float"),f=c(o,a),m=c(o,i),s=c(o,u),d=c(o,n);if(!f||!m||!s||!d)return;let h=e=>{e.preventDefault()},x=()=>W(e=>e+1);t.addEventListener("webglcontextlost",h),t.addEventListener("webglcontextrestored",x);let g=o.createBuffer(),p=o.createVertexArray();o.bindVertexArray(p),o.bindBuffer(o.ARRAY_BUFFER,g),o.bufferData(o.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),o.STATIC_DRAW),o.enableVertexAttribArray(0),o.vertexAttribPointer(0,2,o.FLOAT,!1,0,0);let v=r?o.RGBA16F:o.RGBA8,w=r?1:.25,T=()=>({texture:null,framebuffer:o.createFramebuffer(),width:0,height:0}),E=T(),b=Array.from({length:4},()=>[T(),T()]),A=(e,t,r)=>{e.texture&&e.width===t&&e.height===r||(e.texture&&o.deleteTexture(e.texture),e.texture=o.createTexture(),e.width=t,e.height=r,o.bindTexture(o.TEXTURE_2D,e.texture),o.texStorage2D(o.TEXTURE_2D,1,v,t,r),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_MIN_FILTER,o.LINEAR),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_MAG_FILTER,o.LINEAR),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_WRAP_S,o.CLAMP_TO_EDGE),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_WRAP_T,o.CLAMP_TO_EDGE),o.bindFramebuffer(o.FRAMEBUFFER,e.framebuffer),o.framebufferTexture2D(o.FRAMEBUFFER,o.COLOR_ATTACHMENT0,o.TEXTURE_2D,e.texture,0))},M=(e,r)=>(o.bindFramebuffer(o.FRAMEBUFFER,e?e.framebuffer:null),o.viewport(0,0,e?e.width:t.width,e?e.height:t.height),o.useProgram(r.program),r.uniforms),R=(e,t)=>{o.activeTexture(o.TEXTURE0+e),o.bindTexture(o.TEXTURE_2D,t)},C=document.createElement("canvas").getContext("2d",{willReadFrequently:!0}),y=new Map,S=e=>(e=>{if(y.has(e))return y.get(e);let t=[1,1,1];if(C){C.clearRect(0,0,1,1),C.fillStyle="#ffffff",C.fillStyle=e,C.fillRect(0,0,1,1);let[o,r,a]=C.getImageData(0,0,1,1).data;t=[o/255,r/255,a/255]}return y.set(e,t),t})(e).map(e=>e*e),L=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches??!1,k=new Float32Array(24),P={x:0,y:0,inside:!1,held:!1},_={travel:0,intro:z.current.intro&&!L?0:1,mouseX:0,mouseY:0,lensX:0,lensY:0,touch:0,warp:0},F=0,X=0,D=!0,G=()=>{let r=z.current,a=t.width,i=t.height,u=Math.max(1,e.clientWidth),n=Math.max(1,e.clientHeight);o.bindVertexArray(p),A(E,a,i),b.forEach((e,t)=>{let o=Math.max(1,Math.round(u/2**(t+1))),r=Math.max(1,Math.round(n/2**(t+1)));A(e[0],o,r),A(e[1],o,r)});let c=_.intro,h=Math.min(1,2.2*c),x=1+5*Math.pow(1-c,2)+2.5*_.warp,g=Math.max(1,Math.floor(l*Math.max(r.density,.05)+.5)),v=l/g,T=9+_.travel,C=r.colors.map(S);k.fill(0);for(let e=0;e<8;e++)k.set(C[Math.min(e,C.length-1)],3*e);let y=e=>(2*e-a)/a,L=e=>(2*e-i)/a,P=M(E,f);if(o.uniform2f(P.uView,a,i),o.uniform1f(P.uZoom,r.zoom),o.uniform1f(P.uPhase,T%(16*v)),o.uniform1f(P.uTwinkleClock,T%l),o.uniform1f(P.uRings,g),o.uniform3fv(P.uColors,k),o.uniform1i(P.uColorCount,C.length),o.uniform1i(P.uStreakCount,r.streakCount),o.uniform1i(P.uColumns,r.streakWidth>1?2:1),o.uniform1f(P.uWidth,5e-4*r.streakWidth),o.uniform1f(P.uTail,19/(r.streakLength*x)),o.uniform1f(P.uTwinkle,r.twinkle),o.uniform1f(P.uHead,r.headGlow),o.uniform1f(P.uDepth,r.depth),o.uniform4f(P.uMouse,y(_.mouseX),L(_.mouseY),r.mouseInteraction?r.mouseStrength*_.touch:0,r.mouseRadius),o.uniform3f(P.uLens,y(_.lensX),L(_.lensY),r.mouseInteraction?.5*r.lens*_.touch:0),o.uniform1f(P.uLightMode,+!!r.lightMode),o.uniform1f(P.uEncode,w),o.drawArrays(o.TRIANGLES,0,3),r.bloom>0){let e=E;b.forEach(([t,r])=>{let a=M(t,m);R(0,e.texture),o.uniform1i(a.uSource,0),o.uniform2f(a.uTarget,t.width,t.height),o.uniform2f(a.uTexel,1/e.width,1/e.height),o.uniform1f(a.uLimit,4*w),o.drawArrays(o.TRIANGLES,0,3);let i=M(r,s);R(0,t.texture),o.uniform1i(i.uSource,0),o.uniform2f(i.uTarget,r.width,r.height),o.uniform2f(i.uStep,1/t.width,0),o.drawArrays(o.TRIANGLES,0,3),i=M(t,s),R(0,r.texture),o.uniform1i(i.uSource,0),o.uniform2f(i.uTarget,t.width,t.height),o.uniform2f(i.uStep,0,1/r.height),o.drawArrays(o.TRIANGLES,0,3),e=t})}let F=M(null,d);R(0,E.texture),o.uniform1i(F.uScene,0),b.forEach(([e],t)=>{R(t+1,e.texture),o.uniform1i(F[`uBloom${t}`],t+1)}),o.uniform2f(F.uView,a,i),o.uniform1f(F.uDecode,1/w),o.uniform1f(F.uGlow,r.glow),o.uniform1f(F.uBloom,r.bloom),o.uniform1f(F.uPresence,h),o.uniform1f(F.uOpacity,r.opacity),o.uniform1f(F.uFade,r.fade),o.uniform1f(F.uLightMode,+!!r.lightMode),o.uniform3fv(F.uTopColor,S(r.backgroundColor)),o.uniform1f(F.uTopGlow,r.backgroundGlow),o.drawArrays(o.TRIANGLES,0,3);for(let e=4;e>=0;e--)R(e,null)},I=o=>{if(F=0,!D||document.hidden)return;let r=z.current,a=X?Math.min(.05,(o-X)/1e3):1/60;X=o,!r.intro||L?_.intro=1:_.intro<1&&(_.intro=Math.min(1,_.intro+a/2.6));let i=r.holdToWarp&&P.held&&P.inside&&!L;_.warp+=(!!i-_.warp)*(1-Math.exp(-a*(i?2.2:1.6)));let u=9*Math.pow(1-_.intro,2)+6*_.warp,n=!r.paused&&!L;n&&(_.travel+=.1*a*r.speed*(1+u));let l=t.width/Math.max(1,e.clientWidth),f=P.x*l,m=(e.clientHeight-P.y)*l,c=r.mouseInteraction&&P.inside&&!L;c&&_.touch<.01&&(_.mouseX=f,_.mouseY=m,_.lensX=f,_.lensY=m);let s=r.mouseDampening>0?1-Math.exp(-a/r.mouseDampening):1;_.mouseX+=(f-_.mouseX)*s,_.mouseY+=(m-_.mouseY)*s;let d=1-Math.exp(-(6*a));_.lensX+=(f-_.lensX)*d,_.lensY+=(m-_.lensY)*d,_.touch+=(!!c-_.touch)*(1-Math.exp(-a*(c?4:2))),G();let h=_.intro<1||_.warp>.001||Math.abs(!!c-_.touch)>.002;n&&0!==r.speed||h?F=requestAnimationFrame(I):X=0},V=()=>{F||!D||document.hidden||(F=requestAnimationFrame(I))},Y=()=>{let o=z.current,r=Math.max(1,e.clientWidth),a=Math.max(1,e.clientHeight),i=Math.min(o.dpr||window.devicePixelRatio||1,2);t.width=Math.max(1,Math.round(r*i)),t.height=Math.max(1,Math.round(a*i)),G(),V()},q=t=>{let o=e.getBoundingClientRect(),r=t.clientX-o.left,a=t.clientY-o.top;return{x:r,y:a,inside:r>=0&&a>=0&&r<=o.width&&a<=o.height}},H=e=>{let t=q(e);P.x=t.x,P.y=t.y,P.inside=t.inside,V()},O=e=>{let t=q(e);t.inside&&(P.x=t.x,P.y=t.y,P.inside=!0,P.held=!0,V())},j=()=>{P.held=!1,V()},$=()=>{P.inside=!1,P.held=!1,V()},K=()=>{X=0,V()},Z=new ResizeObserver(Y);Z.observe(e);let J=new IntersectionObserver(e=>{(D=e.some(e=>e.isIntersecting))&&(X=0,V())});J.observe(e),window.addEventListener("pointermove",H,{passive:!0}),window.addEventListener("pointerdown",O,{passive:!0}),window.addEventListener("pointerup",j,{passive:!0}),window.addEventListener("pointercancel",j,{passive:!0}),document.documentElement.addEventListener("pointerleave",$),document.addEventListener("visibilitychange",K),Y();let Q=z.current.dpr;return N.current=()=>{let e=z.current;if(e.dpr!==Q){Q=e.dpr,Y();return}F||G(),V()},()=>{cancelAnimationFrame(F),N.current=null,t.removeEventListener("webglcontextlost",h),t.removeEventListener("webglcontextrestored",x),Z.disconnect(),J.disconnect(),window.removeEventListener("pointermove",H),window.removeEventListener("pointerdown",O),window.removeEventListener("pointerup",j),window.removeEventListener("pointercancel",j),document.documentElement.removeEventListener("pointerleave",$),document.removeEventListener("visibilitychange",K),[E,...b.flat()].forEach(e=>{e.texture&&o.deleteTexture(e.texture),o.deleteFramebuffer(e.framebuffer)}),[f,m,s,d].forEach(e=>o.deleteProgram(e.program)),o.deleteBuffer(g),o.deleteVertexArray(p),t.isConnected||o.isContextLost()||o.getExtension("WEBGL_lose_context")?.loseContext()}},[V]),(0,o.useEffect)(()=>{N.current?.()}),(0,t.jsx)("div",{ref:B,className:`lightfall-container${G?` ${G}`:""}`,style:{...F?{mixBlendMode:F}:null,...I},children:(0,t.jsx)("canvas",{ref:U,className:"lightfall-canvas","aria-hidden":"true"})})}])},13172,function(e){e.n(e.i(8582))}]);