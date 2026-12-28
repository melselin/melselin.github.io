(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,14372,e=>{"use strict";var t=e.i(43476),r=e.i(71645);let o=["#4a3a9c","#8eb2ea","#6e8c3c","#d6f2ef","#f2d48c"],a=`#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`,n=`#version 300 es
precision highp float;

uniform vec2 uRes;
uniform float uTime;
uniform vec3 uColors[8];
uniform float uColorCount;
uniform vec4 uBackground;
uniform vec2 uOrigin;
uniform float uScale;
uniform float uAngle;
uniform float uSpacing;
uniform float uSpread;
uniform float uStretch;
uniform float uSharpness;
uniform float uHeat;
uniform float uFill;
uniform float uHaze;
uniform float uGrain;
uniform float uSeed;
uniform float uShimmer;
uniform float uFlow;
uniform vec4 uCursor;
uniform vec2 uDrag;
uniform vec2 uWaves[3];
uniform vec2 uIntro;
uniform float uFade;
uniform float uOpacity;
out vec4 outColor;

uint hashu(uint x) {
  x ^= x >> 16u; x *= 0x7feb352du;
  x ^= x >> 15u; x *= 0x846ca68bu;
  x ^= x >> 16u; return x;
}
float hash12(vec2 p) {
  ivec2 c = ivec2(floor(p));
  uint h = hashu(uint(c.x) * 0x9e3779b9u ^ hashu(uint(c.y) + 0x7f4a7c15u));
  return float(h) / 4294967295.0;
}
float speckle(vec2 p) {
  ivec2 c = ivec2(floor(p));
  uint h = hashu(uint(c.x) * 0x9e3779b9u ^ hashu(uint(c.y) + 0x7f4a7c15u + uint(uSeed) * 0x632be5abu));
  return float(h) / 4294967295.0;
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash12(i);
  float b = hash12(i + vec2(1.0, 0.0));
  float c = hash12(i + vec2(0.0, 1.0));
  float d = hash12(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

vec4 ramp(float v) {
  float x = clamp(v, 0.0, 1.0) * uColorCount;
  vec3 c = vec3(0.0);
  float keep = 1.0;
  for (int i = 0; i < 8; i++) {
    if (float(i) >= uColorCount) break;
    float w = smoothstep(float(i), float(i) + 1.0, x);
    c = mix(c, uColors[i], w);
    keep *= 1.0 - w;
  }
  return vec4(c, 1.0 - keep);
}

float feather(float x, float w) {
  if (w <= 0.0) return 1.0;
  float t = clamp(min(x, 1.0 - x) / w, 0.0, 1.0);
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

void main() {
  vec2 R  = max(uRes, vec2(1.0));
  vec2 uv = gl_FragCoord.xy / R;
  float t = uTime;

  vec2 P = (uv - uOrigin) * vec2(R.x / R.y, 1.0) * uScale;
  vec2 toCursor = P - uCursor.xy;
  float spot = dot(toCursor, toCursor);
  float near = exp(-spot / 0.035);
  P -= toCursor * uCursor.w * near + uDrag * exp(-spot / 0.07);
  if (uShimmer > 0.0) {
    vec2 drift = vec2(0.0, -uFlow);
    float n1 = noise(P * vec2(6.0, 4.0) + drift) + 0.5 * noise(P * vec2(13.0, 9.0) + drift * 1.7 + 17.0);
    float n2 = noise(P * vec2(5.0, 7.0) + drift * 1.3 + 31.0);
    P += uShimmer * vec2(0.02 * (n1 - 0.75), 0.01 * (n2 - 0.5));
  }
  float ca = cos(uAngle);
  float sa = sin(uAngle);
  P = vec2(ca * P.x - sa * P.y, sa * P.x + ca * P.y);
  vec2 Q = P * vec2(uStretch, 1.0);
  float r  = length(Q);
  float th = atan(Q.x, Q.y);

  float rise = pow(max(r, 1e-4), 0.65) * 6.5;
  float u = rise / uSpacing - t * 0.15;
  float f = fract(u);

  float sp = f < 0.6 ? 0.5 * f / 0.6 : 0.5 + 0.5 * (f - 0.6) / 0.4;

  float ang  = exp(-pow(abs(th) / (0.68 * uSpread), 2.4));
  float wave = pow(sin(3.14159265 * sp), (1.6 + 2.6 * (1.0 - ang)) * uSharpness);

  float amp = 0.55 + 0.10 * smoothstep(0.14, 0.28, r)
                   + 0.10 * smoothstep(0.28, 0.43, r)
                   + 0.13 * smoothstep(0.43, 0.63, r)
                   + 0.12 * smoothstep(0.63, 0.85, r);
  float core = smoothstep(0.02, 0.12, r);
  amp *= core;

  float floorv = uFill * smoothstep(0.45, 0.85, r);
  float v = amp * ang * mix(wave, 1.0, floorv);
  v += uHaze * exp(-pow(th / uSpread, 2.0)) * smoothstep(0.03, 0.3, r);
  v *= uHeat;

  for (int k = 0; k < 3; k++) {
    vec2 pulse = uWaves[k];
    if (pulse.y <= 0.0) continue;
    float band = rise - pulse.x;
    v += pulse.y * exp(-band * band / 0.2) * ang * core * mix(0.35, 1.0, wave);
  }
  v *= 1.0 + uCursor.z * near;
  v += uCursor.z * near * 0.05 * ang;
  v *= 1.0 - smoothstep(uIntro.x - 1.1, uIntro.x, rise);
  v += uIntro.y * exp(-pow((rise - uIntro.x + 0.45) / 0.4, 2.0)) * ang * core * mix(0.3, 1.0, wave) * 0.5;

  vec4 ink = ramp(v);
  ink *= feather(uv.x, uFade * 0.34) * feather(uv.y, uFade * 0.44);
  float speck = (speckle(gl_FragCoord.xy) - 0.5) * uGrain + (hash12(gl_FragCoord.xy) - 0.5) / 255.0;
  if (uBackground.a > 0.5) {
    vec3 col = ink.rgb + uBackground.rgb * (1.0 - ink.a) + speck;
    outColor = vec4(clamp(col, 0.0, 1.0), 1.0) * uOpacity;
    return;
  }
  vec3 col = ink.rgb + speck * ink.a;
  outColor = vec4(clamp(col, 0.0, ink.a), ink.a) * uOpacity;
}`,i=["uRes","uTime","uColors","uColorCount","uBackground","uOrigin","uScale","uAngle","uSpacing","uSpread","uStretch","uSharpness","uHeat","uFill","uHaze","uGrain","uSeed","uShimmer","uFlow","uCursor","uDrag","uWaves","uIntro","uFade","uOpacity"],u=["bottom","top","left","right","center"],l=(e,t,r)=>Math.min(r,Math.max(t,e)),s=(e,t)=>{let r=Number(e);return Number.isFinite(r)?r:t},c=(e,t,r)=>{let o=e.createShader(t);return o?(e.shaderSource(o,r),e.compileShader(o),e.getShaderParameter(o,e.COMPILE_STATUS)||e.isContextLost()||console.error(e.getShaderInfoLog(o)),o):null};e.s(["default",0,({colors:e=o,backgroundColor:f="transparent",source:m="bottom",tilt:h=0,offsetY:d=0,spacing:g=1,spread:p=1,stretch:v=1,sharpness:x=1,heat:y=1,fill:w=.3,haze:S=.25,shimmer:b=0,speed:C=1,grain:k=.25,fade:M=0,opacity:P=1,intro:E=!0,mouseInteraction:F=!0,mouseStrength:A=1,clickWave:R=!0,paused:I=!1,dpr:L,className:T="",...O})=>{let D=(0,r.useRef)(null),H=(0,r.useRef)(null),B=(0,r.useRef)(null),[_,z]=(0,r.useState)(0),K={colors:(Array.isArray(e)&&e.length?e:o).slice(0,8).map(String),backgroundColor:String(f||"transparent"),source:u.includes(m)?m:"bottom",tilt:l(s(h,0),-180,180),offsetY:l(s(d,0),-1,1),spacing:l(s(g,1),.2,4),spread:l(s(p,1),.1,6),stretch:l(s(v,1),.25,4),sharpness:l(s(x,1),.1,6),heat:l(s(y,1),0,4),fill:l(s(w,.3),0,1),haze:l(s(S,.25),0,1),shimmer:l(s(b,0),0,2),speed:l(s(C,1),-10,10),grain:l(s(k,.25),0,1),fade:l(s(M,0),0,1),opacity:l(s(P,1),0,1),intro:E,mouseInteraction:F,mouseStrength:l(s(A,1),0,3),clickWave:R,paused:I,dpr:L},N=(0,r.useRef)(K);return N.current=K,(0,r.useEffect)(()=>{B.current?.()}),(0,r.useEffect)(()=>{let e=D.current,t=H.current;if(!e||!t)return;let r=t.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1,powerPreference:"default"});if(!r)return;let o=(e=>{let t=c(e,e.VERTEX_SHADER,a),r=c(e,e.FRAGMENT_SHADER,n),o=t&&r?e.createProgram():null;if(!t||!r||!o)return t&&e.deleteShader(t),r&&e.deleteShader(r),null;if(e.attachShader(o,t),e.attachShader(o,r),e.linkProgram(o),e.deleteShader(t),e.deleteShader(r),!e.getProgramParameter(o,e.LINK_STATUS))return e.isContextLost()||console.error(e.getProgramInfoLog(o)),e.deleteProgram(o),null;let u={};for(let t of i)u[t]=e.getUniformLocation(o,t);return{program:o,uniforms:u}})(r);if(!o)return;let u=r.createVertexArray(),s=document.createElement("canvas");s.width=1,s.height=1;let f=s.getContext("2d",{willReadFrequently:!0}),m=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches??!1,h=new Float32Array(24),d=new Float32Array(6),g=[0,0,0,0],p={time:0,flow:0,clock:0,frame:0,surge:0,intro:!N.current.intro||m||N.current.paused?4.4:0,width:1,height:1,paletteKey:"",backgroundKey:"",colorCount:1,pointer:{x:0,y:0,inside:!1,placed:!1},cursor:{x:.5,y:.5,glow:0,energy:0},trail:{x:.5,y:.5},drag:{x:0,y:0},waves:[]},v=0,x=0,y=!0,w=!0,S=!1,b=e=>{if(!f||!e)return[0,0,0,0];let t=/^[0-9a-f]{3,8}$/i.test(e)?`#${e}`:e;f.clearRect(0,0,1,1),f.fillStyle="rgba(0, 0, 0, 0)",f.fillStyle=t,f.fillRect(0,0,1,1);let[r,o,a,n]=f.getImageData(0,0,1,1).data;return[r/255,o/255,a/255,n/255]},C=()=>{var e;if(S)return;let a=N.current;(e=>{let t=e.colors.join("|");if(t!==p.paletteKey&&(p.paletteKey=t,h.fill(0),e.colors.forEach((e,t)=>h.set(b(e).slice(0,3),3*t)),p.colorCount=e.colors.length),e.backgroundColor!==p.backgroundKey){p.backgroundKey=e.backgroundColor;let[t,r,o,a]=b(e.backgroundColor);g[0]=t,g[1]=r,g[2]=o,g[3]=+(a>.5)}})(a);let n=t.width,i=t.height,s=p.width/p.height,c=(e=a.source,"top"===e?{x:.5,y:.92,angle:Math.PI,scale:1}:"left"===e?{x:.08,y:.5,angle:Math.PI/2,scale:1/s}:"right"===e?{x:.92,y:.5,angle:-Math.PI/2,scale:1/s}:"center"===e?{x:.5,y:.5,angle:0,scale:1.84}:{x:.5,y:.08,angle:0,scale:1});c.y+=a.offsetY;let f=o.uniforms;r.bindFramebuffer(r.FRAMEBUFFER,null),r.viewport(0,0,n,i),r.disable(r.BLEND),r.useProgram(o.program),r.bindVertexArray(u),r.uniform2f(f.uRes,n,i),r.uniform1f(f.uTime,p.time),r.uniform3fv(f.uColors,h),r.uniform1f(f.uColorCount,p.colorCount),r.uniform4f(f.uBackground,g[0],g[1],g[2],g[3]),r.uniform2f(f.uOrigin,c.x,c.y),r.uniform1f(f.uScale,c.scale),r.uniform1f(f.uAngle,c.angle+a.tilt*Math.PI/180),r.uniform1f(f.uSpacing,a.spacing),r.uniform1f(f.uSpread,a.spread),r.uniform1f(f.uStretch,.68/a.stretch),r.uniform1f(f.uSharpness,a.sharpness),r.uniform1f(f.uHeat,a.heat),r.uniform1f(f.uFill,a.fill),r.uniform1f(f.uHaze,.1*a.haze),r.uniform1f(f.uGrain,a.grain),r.uniform1f(f.uSeed,p.frame),r.uniform1f(f.uShimmer,a.shimmer),r.uniform1f(f.uFlow,p.flow);let{cursor:m}=p,v=m.glow*Math.min(.3,.1*a.mouseStrength),x=m.glow*a.mouseStrength*(.28+.5*m.energy);r.uniform4f(f.uCursor,(m.x-c.x)*s*c.scale,(m.y-c.y)*c.scale,x,v),r.uniform2f(f.uDrag,p.drag.x*s*c.scale,p.drag.y*c.scale),d.fill(0),p.waves.forEach((e,t)=>{let r=p.clock-e.start,o=l(1-r/2.8,0,1);d[2*t]=-.4+3.8*r,d[2*t+1]=.7*Math.pow(o,1.6)*e.strength}),r.uniform2fv(f.uWaves,d);let y=l(p.intro/3.4,0,1),w=1-(1-y)*(1-y);r.uniform2f(f.uIntro,y>=1?1e3:-.6+10.6*w,y>=1?0:1-w),r.uniform1f(f.uFade,a.fade),r.uniform1f(f.uOpacity,a.opacity),r.drawArrays(r.TRIANGLES,0,3),r.bindVertexArray(null)},k=()=>{let r=N.current,o=Math.max(1,e.clientWidth),a=Math.max(1,e.clientHeight),n=Math.min(r.dpr||window.devicePixelRatio||1,2),i=Math.max(o,a)*n,u=i>2400?2400*n/i:n,l=Math.max(1,Math.round(o*u)),s=Math.max(1,Math.round(a*u));(t.width!==l||t.height!==s)&&(t.width=l,t.height=s),p.width=o,p.height=a,C()},M=e=>{if(v=0,!w||!y||document.hidden||S)return;let t=N.current,r=x?Math.min(.05,(e-x)/1e3):0;x=e;let o=!t.paused&&!m,{pointer:a,cursor:n,trail:i,drag:u}=p;o?(p.clock+=r,p.frame=(p.frame+1)%4096,p.intro+=r,p.surge*=Math.exp(-r/.6),p.time+=r*t.speed*(1+2.5*p.surge),p.flow+=r*(.7+.3*Math.abs(t.speed)),p.waves=p.waves.filter(e=>p.clock-e.start<2.8)):p.intro<3.4&&(p.intro=4.4);let l=t.mouseInteraction&&a.inside&&!m,s=+!!l;if(r>0){if(l){let e=a.x/p.width,t=1-a.y/p.height,o=1-Math.exp(-r/.06),i=(e-n.x)*o,u=(t-n.y)*o;n.x+=i,n.y+=u;let l=Math.hypot(i*(p.width/p.height),u)/r;n.energy+=(Math.min(1,.8*l)-n.energy)*(1-Math.exp(-r/.25))}else n.energy*=Math.exp(-r/.4);let e=1-Math.exp(-r/.22);i.x+=(n.x-i.x)*e,i.y+=(n.y-i.y)*e;let o=.035*Math.min(t.mouseStrength,2)*n.glow,c=p.width/p.height,f=(n.x-i.x)*.7,m=(n.y-i.y)*.7,h=Math.hypot(f*c,m),d=h>o?o/h:1;u.x=f*d,u.y=m*d,n.glow+=(s-n.glow)*(1-Math.exp(-r/(l?.3:.55)))}C();let c=Math.hypot(n.x-i.x,n.y-i.y)>5e-4||n.energy>.002||Math.abs(s-n.glow)>.002;o||c?v=requestAnimationFrame(M):x=0},P=()=>{v||!w||!y||document.hidden||S||(v=requestAnimationFrame(M))},E=t=>{let r=e.getBoundingClientRect(),o=t.clientX-r.left,a=t.clientY-r.top;return{x:o,y:a,inside:o>=0&&a>=0&&o<=r.width&&a<=r.height}},F=e=>{let t=E(e),{pointer:r,cursor:o,trail:a}=p;t.inside&&!r.placed&&o.glow<.05&&(o.x=t.x/Math.max(p.width,1),o.y=1-t.y/Math.max(p.height,1),a.x=o.x,a.y=o.y),r.x=t.x,r.y=t.y,r.inside=t.inside,r.placed=t.inside,P()},A=e=>{let t=N.current;if(!(!t.mouseInteraction||!t.clickWave||0!==e.button||m||t.paused||e.target instanceof Element&&e.target.closest('a, button, input, textarea, select, label, [role="button"]'))&&E(e).inside){for(p.surge=Math.min(1.5,p.surge+1),p.waves.push({start:p.clock,strength:Math.min(1.5,.5+.5*t.mouseStrength)});p.waves.length>3;)p.waves.shift();P()}},R=()=>{p.pointer.inside=!1,p.pointer.placed=!1,P()},I=()=>{x=0,P()},L=e=>{e.preventDefault(),S=!0,cancelAnimationFrame(v),v=0},T=()=>z(e=>e+1),O=new ResizeObserver(k);O.observe(e);let _=new IntersectionObserver(e=>{(y=e.some(e=>e.isIntersecting))&&(x=0,P())});return _.observe(e),window.addEventListener("pointermove",F,{passive:!0}),window.addEventListener("pointerdown",A),document.documentElement.addEventListener("pointerleave",R),document.addEventListener("visibilitychange",I),t.addEventListener("webglcontextlost",L),t.addEventListener("webglcontextrestored",T),k(),P(),B.current=()=>{v||C(),P()},()=>{w=!1,cancelAnimationFrame(v),B.current=null,O.disconnect(),_.disconnect(),window.removeEventListener("pointermove",F),window.removeEventListener("pointerdown",A),document.documentElement.removeEventListener("pointerleave",R),document.removeEventListener("visibilitychange",I),t.removeEventListener("webglcontextlost",L),t.removeEventListener("webglcontextrestored",T),r.isContextLost()||(r.deleteVertexArray(u),r.deleteProgram(o.program))}},[_]),(0,t.jsx)("div",{ref:D,className:`heatwave-container${T?` ${T}`:""}`,...O,children:(0,t.jsx)("canvas",{ref:H,className:"heatwave-canvas","aria-hidden":"true"})})}])},31052,function(e){e.n(e.i(14372))}]);