(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,86542,e=>{"use strict";var t=e.i(43476),o=e.i(71645);let r={none:0,aperture:1,shadow:2,slot:3},i=2*Math.PI,u=`#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`,a=`#version 300 es
precision highp float;
uniform vec2 uGrid;
uniform float uTime;
uniform float uAmplitude;
uniform float uFrequency;
uniform float uLevels;
uniform float uDecay;
uniform float uReveal;
uniform float uRise;
uniform vec4 uSeed;
uniform sampler2D uPrevious;
out vec4 outColor;

float field(vec2 uv, float t) {
  uv = (uv - 0.5) * uFrequency + 0.5;
  float f = 0.0;
  f += 0.7 * sin(0.5 * uv.x + t / 5.0 + uSeed.x);
  f += 3.0 * sin(1.6 * uv.y + t / 5.0 + uSeed.y);
  f += sin(10.0 * (uv.y * sin(t / 2.0 + uSeed.z) + uv.x * cos(t / 5.0)) + t / 2.0);
  float cx = uv.x + 0.5 * sin(t / 2.0 + uSeed.w);
  float cy = uv.y + 0.5 * cos(t / 4.0 + uSeed.x * 0.7);
  f += 0.4 * sin(sqrt(100.0 * cx * cx + 100.0 * cy * cy + 1.0) + t);
  f += 0.9 * sin(sqrt(75.0 * cx * cx + 25.0 * cy * cy + 1.0) + t);
  f -= 1.4 * sin(sqrt(256.0 * cx * cx + 25.0 * cy * cy + 1.0) + t);
  f += 0.3 * sin(0.5 * uv.y + uv.x + sin(t));
  return f;
}

void main() {
  vec2 cell = floor(gl_FragCoord.xy);
  vec2 uv = (cell + 0.5) / uGrid;
  float s = (0.5 + 0.499 * sin(field(uv, uTime) * uAmplitude)) * mix(1.0 / uLevels, 1.0, uReveal);
  float level = floor(s * uLevels) / max(uLevels - 1.0, 1.0);
  float previous = texelFetch(uPrevious, ivec2(cell), 0).r;
  float lifted = min(level, previous + uRise);
  outColor = vec4(max(lifted, previous * uDecay - 0.004), level, 0.0, 1.0);
}`,l=`#version 300 es
precision highp float;
uniform sampler2D uContent;
uniform vec2 uSize;
out vec4 outColor;

void main() {
  float v = texture(uContent, gl_FragCoord.xy / uSize).r;
  outColor = vec4(v * v, 0.0, 0.0, 1.0);
}`,n=`#version 300 es
precision highp float;
uniform sampler2D uSource;
uniform vec2 uSize;
uniform vec2 uDirection;
uniform float uSigma;
out vec4 outColor;

void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  float stride = max(uSigma * 0.55, 0.5);
  float total = 0.0;
  float sum = 0.0;
  for (int i = -7; i <= 7; i++) {
    float x = float(i) * stride;
    float w = exp(-0.5 * x * x / (uSigma * uSigma));
    sum += texture(uSource, uv + uDirection * x / uSize).r * w;
    total += w;
  }
  outColor = vec4(sum / total, 0.0, 0.0, 1.0);
}`,f=`#version 300 es
precision highp float;
uniform sampler2D uContent;
uniform sampler2D uGlow;
uniform vec2 uGrid;
uniform vec2 uResolution;
uniform float uPixel;
uniform float uTime;
uniform vec3 uColor;
uniform vec3 uBackground;
uniform float uOpaque;
uniform float uLight;
uniform float uLines;
uniform float uScanline;
uniform float uCurve;
uniform float uCorners;
uniform int uMaskType;
uniform float uMask;
uniform float uBloom;
uniform float uBrightness;
uniform float uNoise;
uniform float uFlicker;
uniform float uInterference;
uniform float uVignette;
uniform float uShift;
uniform float uWarm;
uniform float uFocus;
uniform float uStatic;
uniform float uRoll;
uniform float uTear;
uniform float uGain;
uniform vec4 uMagnet;
uniform float uPurity;
out vec4 outColor;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec2 curve(vec2 uv) {
  if (uCurve <= 0.0) return uv;
  vec2 p = (uv - 0.5) * 2.0;
  float corner = uCurve / sqrt(max(uCurve * uCurve - 2.0, 0.001));
  p = uCurve * p / sqrt(max(uCurve * uCurve - dot(p, p), 0.001));
  p /= corner;
  return p * 0.5 + 0.5;
}

float lineValue(float x, float y) {
  if (x < 0.0 || x > 1.0 || y < 0.0 || y > 1.0) return 0.0;
  float cx = x * uGrid.x - 0.5;
  float c0 = floor(cx);
  int row = int(clamp(floor(y * uGrid.y), 0.0, uGrid.y - 1.0));
  float a = texelFetch(uContent, ivec2(int(clamp(c0, 0.0, uGrid.x - 1.0)), row), 0).r;
  float b = texelFetch(uContent, ivec2(int(clamp(c0 + 1.0, 0.0, uGrid.x - 1.0)), row), 0).r;
  float soft = mix(0.5, 0.14, uFocus);
  return pow(mix(a, b, smoothstep(0.5 - soft, 0.5 + soft, cx - c0)), 1.25);
}

float beam(vec2 uv) {
  float ly = uv.y * uLines - 0.5;
  float r0 = floor(ly);
  float f = ly - r0;
  float a = lineValue(uv.x, (r0 + 0.5) / uLines);
  float b = lineValue(uv.x, (r0 + 1.5) / uLines);
  float nearest = f < 0.5 ? a : b;
  float sa = mix(0.16, 0.34, sqrt(a));
  float sb = mix(0.16, 0.34, sqrt(b));
  float lit = a * exp(-0.5 * f * f / (sa * sa)) + b * exp(-0.5 * (1.0 - f) * (1.0 - f) / (sb * sb));
  return mix(nearest, lit * 1.18, uScanline * mix(0.3, 1.0, uFocus));
}

vec3 maskAt(vec2 px) {
  if (uMaskType == 0 || uMask <= 0.0) return vec3(1.0);
  float size = max(1.0, floor(uPixel + 0.5));
  vec2 q = floor(px / size);
  float low = 1.0 - uMask;
  vec3 m = vec3(low);
  float column = q.x;
  if (uMaskType == 2) column += mod(floor(q.y / 2.0), 2.0) * 1.5;
  int stripe = int(mod(floor(column), 3.0));
  if (stripe == 0) m.r = 1.0;
  else if (stripe == 1) m.g = 1.0;
  else m.b = 1.0;
  if (uMaskType == 2 && mod(q.y, 2.0) > 0.5) m *= mix(1.0, 0.72, uMask);
  if (uMaskType == 3) {
    float slot = mod(q.y + mod(floor(q.x / 3.0), 2.0) * 2.0, 4.0);
    if (slot < 1.0) m *= mix(1.0, 0.45, uMask);
  }
  return m / sqrt((1.0 + 2.0 * low) / 3.0);
}

vec3 phosphor(vec3 cov) {
  float peak = max(max(uColor.r, uColor.g), max(uColor.b, 0.001));
  vec3 weight = 1.0 - uColor / peak;
  return uColor * cov * pow(max(cov, vec3(0.0001)), 0.7 * weight);
}

void main() {
  vec2 frag = gl_FragCoord.xy / uResolution;
  float aspect = uResolution.x / uResolution.y;
  vec2 uv = curve(frag);
  float shape = 1.0;
  if (uCorners > 0.0) {
    float margin = uCorners * 0.035;
    float radius = uCorners * 0.1;
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
    vec2 box = (0.5 - margin) * vec2(aspect, 1.0);
    vec2 q = abs(p) - box + radius;
    float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
    float aa = max(fwidth(sd), 0.0005);
    shape = (1.0 - smoothstep(-aa, aa, sd)) * mix(1.0, smoothstep(0.0, 0.06, -sd), 0.35);
    uv = (uv - 0.5) / (1.0 - 2.0 * margin) + 0.5;
  }
  float rolling = step(0.0001, abs(uRoll));
  uv.y += uRoll;
  float wrapped = fract(uv.y);
  uv.y = mix(uv.y, wrapped, rolling);
  float offset = fract(uRoll);
  float reach = smoothstep(0.0, 0.08, min(offset, 1.0 - offset));
  float blank = mix(1.0, smoothstep(0.0, 0.05, wrapped) * smoothstep(1.0, 0.95, wrapped), rolling * reach);

  float line = floor(uv.y * uLines);
  float tick = floor(uTime * 30.0);
  uv.x += uTear * (sin(uv.y * 21.0 + uTime * 37.0) * 0.6 + hash(vec2(line, tick)) - 0.5) * 0.05;
  uv.x += uInterference * 0.003 * (hash(vec2(line * 0.37, floor(uTime * 24.0))) - 0.5);

  vec2 dp = (frag - uMagnet.xy) * vec2(aspect, 1.0);
  float fall = exp(-dot(dp, dp) / max(uMagnet.w * uMagnet.w, 0.0001));
  vec2 swirl = vec2(-dp.y, dp.x) / vec2(aspect, 1.0) * fall * uMagnet.z * 0.5;
  vec3 spread = mix(vec3(0.85), vec3(1.0, 0.6, 0.2), uPurity);

  vec3 level = vec3(
    beam(uv + swirl * spread.r + vec2(uShift, 0.0)),
    beam(uv + swirl * spread.g),
    beam(uv + swirl * spread.b - vec2(uShift, 0.0))
  );

  float turn = uTime * 0.35;
  vec2 axis = vec2(cos(turn), sin(turn));
  float lobe = dot(dp, axis) / max(uMagnet.w, 0.0001);
  float side = dot(dp, vec2(-axis.y, axis.x)) / max(uMagnet.w, 0.0001);
  vec3 purity = vec3(lobe, -0.35 * lobe + 0.6 * side, -lobe);
  level *= 1.0 + uPurity * fall * uMagnet.z * 0.9 * purity;

  float glow = texture(uGlow, uv).r * uBloom;
  float hum = 1.0 - uInterference * 0.24 * smoothstep(0.2, 1.0, 0.5 + 0.5 * sin((frag.y - uTime * 0.09) * 6.2831853));
  float flick = 1.0 + uFlicker * 0.1 * (hash(vec2(floor(uTime * 60.0), 7.3)) - 0.5);
  float grain = hash(gl_FragCoord.xy + fract(uTime) * 173.0) - 0.5;
  vec2 v = frag - 0.5;
  float vignette = mix(1.0, smoothstep(0.0, 1.0, clamp(1.0 - dot(v, v) * 2.0, 0.0, 1.0)), uVignette);
  float gain = uBrightness * hum * flick * vignette * blank * uGain * uWarm;

  float noise = hash(floor(gl_FragCoord.xy / (uPixel * 1.5)) + fract(uTime * 13.7) * 91.0);
  level = mix(level, vec3(noise * noise * 1.15), uStatic);
  level *= gain * (1.0 + grain * uNoise * 2.0);
  level *= maskAt(gl_FragCoord.xy);
  glow *= gain * shape * (1.0 + 0.6 * (1.0 - uFocus));
  level *= shape;

  vec3 color;
  float alpha;
  if (uLight < 0.5) {
    vec3 cov = clamp(level, 0.0, 1.0);
    vec3 light = phosphor(cov) + uColor * glow * 0.5 * (1.0 - cov);
    vec3 excess = max(level - 1.1, 0.0);
    light += (1.0 - light) * (1.0 - exp(-excess * 0.6));
    light = clamp(light, 0.0, 1.0);
    color = uBackground + light * (1.0 - uBackground);
    alpha = max(max(light.r, light.g), light.b);
    if (uOpaque < 0.5) color = light;
  } else {
    vec3 cov = clamp(level * 0.86, 0.0, 0.88);
    cov += clamp(glow * 0.12, 0.0, 0.2) * (1.0 - cov);
    color = mix(uBackground, uColor, cov);
    alpha = max(max(cov.r, cov.g), cov.b);
    if (uOpaque < 0.5) color = uColor * cov;
  }
  outColor = uOpaque > 0.5 ? vec4(color, 1.0) : vec4(color, alpha);
}`,s=(e,t,o)=>Math.min(o,Math.max(t,e)),m=e=>e*e*(3-2*e),c=null,v=(e,t)=>{if("transparent"===e)return null;if("u"<typeof document||(c||(c=document.createElement("canvas").getContext("2d")),!c))return t;c.fillStyle="#000000",c.fillStyle=e;let o=c.fillStyle;if(o.startsWith("#")){let e=parseInt(o.slice(1),16);return[(e>>16&255)/255,(e>>8&255)/255,(255&e)/255]}let r=/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/.exec(o);return r?void 0!==r[4]&&0===Number(r[4])?null:[Number(r[1])/255,Number(r[2])/255,Number(r[3])/255]:t},h=(e,t,o)=>{let r=e.createShader(t);return r?(e.shaderSource(r,o),e.compileShader(r),e.getShaderParameter(r,e.COMPILE_STATUS))?r:(e.deleteShader(r),null):null},d=(e,t,o)=>{let r=h(e,e.VERTEX_SHADER,u),i=h(e,e.FRAGMENT_SHADER,t);if(!r||!i)return null;let a=e.createProgram();if(!a)return null;if(e.attachShader(a,r),e.attachShader(a,i),e.bindAttribLocation(a,0,"aPosition"),e.linkProgram(a),e.deleteShader(r),e.deleteShader(i),!e.getProgramParameter(a,e.LINK_STATUS))return e.deleteProgram(a),null;let l={};return o.forEach(t=>{l[t]=e.getUniformLocation(a,t)}),{program:a,uniforms:l}},p=(e,t,o)=>{let r=e.createTexture();e.bindTexture(e.TEXTURE_2D,r),e.texImage2D(e.TEXTURE_2D,0,e.RGBA8,t,o,0,e.RGBA,e.UNSIGNED_BYTE,null),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE);let i=e.createFramebuffer();return e.bindFramebuffer(e.FRAMEBUFFER,i),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,r,0),e.clearColor(0,0,0,1),e.clear(e.COLOR_BUFFER_BIT),{texture:r,framebuffer:i,width:t,height:o}},g=(e,t)=>{t&&(e.deleteTexture(t.texture),e.deleteFramebuffer(t.framebuffer))},x=()=>window.matchMedia?.("(prefers-reduced-motion: reduce)").matches??!1;e.s(["default",0,function({color:e="#c755f7",backgroundColor:u="#120f17",lightMode:c=!1,speed:h=.5,variation:M=0,waveAmplitude:y=.3,waveFrequency:w=2.5,levels:T=3,columns:b=80,persistence:E=.4,curvature:R=.25,corners:S=0,scanlineStrength:C=.6,scanlineFrequency:A=200,mask:k="aperture",maskStrength:F=.3,bloom:P=1.5,bloomRadius:_=1,rgbShift:L=.003,noise:q=.1,flicker:G=.15,interference:B=.2,vignette:D=.3,brightness:U=1,intro:I=!0,mouseReact:N=!0,mouseStrength:O=.5,changeOnClick:X=!0,dpr:z=2,fps:V=60,paused:W=!1,className:Y="",style:H}){let j=(0,o.useRef)(null),K={ink:(0,o.useMemo)(()=>v(e,[.78,.33,.97])??[.78,.33,.97],[e]),paper:(0,o.useMemo)(()=>v(u,[.07,.06,.09]),[u]),lightMode:c,speed:h,variation:M,amplitude:Math.max(0,y)/.28,frequency:Math.max(.01,w)/2.2,levels:s(Math.round(T),2,12),columns:s(Math.round(b),8,400),persistence:s(E,0,.98),curve:R>.001?1.1+.42/R:0,corners:s(S,0,1),scanline:s(C,0,1),lines:s(A,20,1200),mask:r[k]??0,maskStrength:s(F,0,1),bloom:Math.max(0,P),bloomRadius:Math.max(.05,_),rgbShift:L,noise:Math.max(0,q),flicker:Math.max(0,G),interference:Math.max(0,B),vignette:s(D,0,1),brightness:Math.max(0,U),intro:I,mouseReact:N,mouseStrength:Math.max(0,O),changeOnClick:X,dpr:Math.max(.5,z),fps:Math.max(1,V),paused:W},J=(0,o.useRef)(K);return(0,o.useEffect)(()=>{J.current=K}),(0,o.useEffect)(()=>{let e=j.current;if(!e)return;let t=document.createElement("canvas");t.className="crt-warp-canvas",e.appendChild(t);let o=t.getContext("webgl2",{alpha:!0,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!0,powerPreference:"high-performance"});if(!o)return void t.remove();let r=d(o,a,["uGrid","uTime","uAmplitude","uFrequency","uLevels","uDecay","uReveal","uRise","uSeed","uPrevious"]),u=d(o,l,["uContent","uSize"]),c=d(o,n,["uSource","uSize","uDirection","uSigma"]),v=d(o,f,["uContent","uGlow","uGrid","uResolution","uPixel","uTime","uColor","uBackground","uOpaque","uLight","uLines","uScanline","uCurve","uCorners","uMaskType","uMask","uBloom","uBrightness","uNoise","uFlicker","uInterference","uVignette","uShift","uWarm","uFocus","uStatic","uRoll","uTear","uGain","uMagnet","uPurity"]);if(!r||!u||!c||!v)return void t.remove();let h=o.createVertexArray();o.bindVertexArray(h);let M=o.createBuffer();o.bindBuffer(o.ARRAY_BUFFER,M),o.bufferData(o.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),o.STATIC_DRAW),o.enableVertexAttribArray(0),o.vertexAttribPointer(0,2,o.FLOAT,!1,0,0);let y={width:1,height:1,pixel:1,grid:[0,0],cells:[null,null],glows:[null,null],flip:0,time:0,clock:0,last:0,raf:0,visible:!1,introAt:-1,flipAt:-1,flipped:!0,channel:0,pointer:[.5,.5],magnet:[.5,.5,0,0,0],magnetGoal:0,lost:!1,quiet:0,seen:null},w=()=>{let o=J.current,r=Math.min(window.devicePixelRatio||1,o.dpr),i=Math.max(1,Math.round(e.clientWidth*r)),u=Math.max(1,Math.round(e.clientHeight*r));y.pixel=r,(i!==y.width||u!==y.height)&&(y.quiet=0,y.width=i,y.height=u,t.width=i,t.height=u)},T=(e,t,r)=>{o.bindFramebuffer(o.FRAMEBUFFER,e?e.framebuffer:null),o.viewport(0,0,t,r),o.drawArrays(o.TRIANGLES,0,3)},b=(e,t,r)=>{o.activeTexture(o.TEXTURE0+e),o.bindTexture(o.TEXTURE_2D,t),o.uniform1i(r,e)},E=e=>{if(y.raf=requestAnimationFrame(E),!y.visible||document.hidden||y.lost){y.last=e;return}let t=J.current,a=1e3/t.fps;if(y.last&&e-y.last<a-1)return;let l=y.last?Math.min((e-y.last)/1e3,.1):1/60;y.last=e;let n=x();y.clock+=l,y.introAt<0&&(y.introAt=y.clock),t.paused||n||(y.time+=l*t.speed);let f=y.magnet,h=i/.3;for(let e=0;e<2;e++){let t=-h*h*(f[e]-y.pointer[e])-2*h*f[2+e];f[2+e]+=t*l,f[e]+=f[2+e]*l}let d=t.mouseReact&&!n?y.magnetGoal:0;f[4]+=(d-f[4])*(1-Math.exp(-l/.18));let M=t.paused||n,R=Math.abs(f[4]-d)>.002||f[4]>.002&&(Math.abs(f[2])+Math.abs(f[3])>5e-4||Math.abs(f[0]-y.pointer[0])>5e-4),S=y.flipAt>=0||t.intro&&!n&&y.clock-y.introAt<1.6||R;y.seen!==t||S||!M?y.quiet=0:y.quiet+=1,y.seen=t,y.quiet>90||(w(),((e,t)=>{var a,l;let n,f,h,d,x,M,w,E,R,S,C=J.current;f=s(Math.round(.56*(n=J.current.columns)*y.height/Math.max(y.width,1)),4,300),(n!==y.grid[0]||f!==y.grid[1])&&(y.cells.forEach(e=>g(o,e)),y.cells=[p(o,n,f),p(o,n,f)],y.grid=[n,f]),h=Math.max(1,Math.round(y.width/4)),d=Math.max(1,Math.round(y.height/4)),(x=y.glows[0])&&x.width===h&&x.height===d||(y.glows.forEach(e=>g(o,e)),y.glows=[p(o,h,d),p(o,h,d)]);let[A,k]=y.grid,F=(M=43758.5453*Math.sin(12.9898*(a=C.variation+y.channel)+1.7),w=24634.6345*Math.sin(78.233*a+4.1),E=17431.7731*Math.sin(37.719*a+2.9),R=31337.1337*Math.sin(91.113*a+.3),S=e=>(e-Math.floor(e))*i,0===a?[0,0,0,0]:[S(M),S(w),S(E),S(R)]),P=y.introAt<0?0:y.clock-y.introAt,[_,L,q]=C.intro&&!t?(l=P)>=1.6?[1,1,1]:[m(s(l/1.6,0,1)),m(s(l/.6,0,1)),m(s((l-.15)/(1.6-.15),0,1))]:[1,1,1],G=y.cells[y.flip],B=y.cells[1-y.flip],[D,U]=y.glows;if(!G||!B||!D||!U)return;o.useProgram(r.program),o.uniform2f(r.uniforms.uGrid,A,k),o.uniform1f(r.uniforms.uTime,y.time),o.uniform1f(r.uniforms.uAmplitude,C.amplitude),o.uniform1f(r.uniforms.uFrequency,C.frequency),o.uniform1f(r.uniforms.uLevels,C.levels),o.uniform1f(r.uniforms.uDecay,t?0:C.persistence**(60*e)),o.uniform1f(r.uniforms.uReveal,_),o.uniform1f(r.uniforms.uRise,_<1?e/.22:1),o.uniform4f(r.uniforms.uSeed,F[0],F[1],F[2],F[3]),b(0,G.texture,r.uniforms.uPrevious),T(B,A,k),y.flip=1-y.flip,o.useProgram(u.program),o.uniform2f(u.uniforms.uSize,D.width,D.height),b(0,B.texture,u.uniforms.uContent),T(D,D.width,D.height);let I=Math.max(.6,D.height/48*C.bloomRadius);o.useProgram(c.program),o.uniform2f(c.uniforms.uSize,D.width,D.height),o.uniform1f(c.uniforms.uSigma,I),o.uniform2f(c.uniforms.uDirection,1,0),b(0,D.texture,c.uniforms.uSource),T(U,U.width,U.height),o.uniform2f(c.uniforms.uDirection,0,1),b(0,U.texture,c.uniforms.uSource),T(D,D.width,D.height);let N=0,O=0,X=0,z=1;if(y.flipAt>=0){let e=y.clock-y.flipAt;if(!y.flipped&&e>=.22&&(y.flipped=!0,y.channel+=1),e>=.8)y.flipAt=-1;else{let t=e/.8;N=t<.5?4*t*t*t:1-(-2*t+2)**3/2,O=.6*Math.sin(Math.PI*s(e/.5,0,1)),X=.75*Math.sin(Math.PI*s(e/.55,0,1)),z=1-.3*Math.sin(Math.PI*t)}}o.useProgram(v.program);let V=v.uniforms;b(0,B.texture,V.uContent),b(1,D.texture,V.uGlow),o.uniform2f(V.uGrid,A,k),o.uniform2f(V.uResolution,y.width,y.height),o.uniform1f(V.uPixel,y.pixel),o.uniform1f(V.uTime,t?0:y.clock),o.uniform3f(V.uColor,C.ink[0],C.ink[1],C.ink[2]);let W=C.paper??[0,0,0];o.uniform3f(V.uBackground,W[0],W[1],W[2]),o.uniform1f(V.uOpaque,+!!C.paper),o.uniform1f(V.uLight,+!!C.lightMode),o.uniform1f(V.uLines,C.lines),o.uniform1f(V.uScanline,C.scanline),o.uniform1f(V.uCurve,C.curve),o.uniform1f(V.uCorners,C.corners),o.uniform1i(V.uMaskType,C.mask),o.uniform1f(V.uMask,C.maskStrength),o.uniform1f(V.uBloom,C.bloom),o.uniform1f(V.uBrightness,C.brightness),o.uniform1f(V.uNoise,C.noise),o.uniform1f(V.uFlicker,t?0:C.flicker),o.uniform1f(V.uInterference,C.interference),o.uniform1f(V.uVignette,C.vignette),o.uniform1f(V.uShift,C.rgbShift),o.uniform1f(V.uWarm,L),o.uniform1f(V.uFocus,q),o.uniform1f(V.uStatic,X),o.uniform1f(V.uRoll,N),o.uniform1f(V.uTear,O),o.uniform1f(V.uGain,z),o.uniform4f(V.uMagnet,y.magnet[0],1-y.magnet[1],y.magnet[4]*C.mouseStrength*2,.24),o.uniform1f(V.uPurity,+(C.mask>0)),T(null,y.width,y.height)})(l,n))},R=t=>{let o=e.getBoundingClientRect();return{x:(t.clientX-o.left)/Math.max(o.width,1),y:(t.clientY-o.top)/Math.max(o.height,1),inside:t.clientX>=o.left&&t.clientX<=o.right&&t.clientY>=o.top&&t.clientY<=o.bottom}},S=e=>{let t=R(e);t.inside&&(0===y.magnetGoal&&y.magnet[4]<.02&&(y.magnet[0]=t.x,y.magnet[1]=t.y,y.magnet[2]=0,y.magnet[3]=0),y.pointer=[t.x,t.y]),y.magnetGoal=+!!t.inside},C=()=>{y.magnetGoal=0},A=e=>{if(!(!J.current.changeOnClick||0!==e.button||e.target instanceof Element&&e.target.closest('a, button, input, textarea, select, label, [role="button"]'))&&R(e).inside){if(x()){y.channel+=1;return}y.flipAt>=0||(y.flipAt=y.clock,y.flipped=!1)}},k=e=>{e.preventDefault(),y.lost=!0},F=new IntersectionObserver(e=>{y.visible=e.some(e=>e.isIntersecting)});F.observe(e);let P=new ResizeObserver(()=>{y.quiet=0});return P.observe(e),w(),window.addEventListener("pointermove",S,{passive:!0}),window.addEventListener("pointerdown",A),document.documentElement.addEventListener("pointerleave",C),t.addEventListener("webglcontextlost",k),y.raf=requestAnimationFrame(E),()=>{cancelAnimationFrame(y.raf),F.disconnect(),P.disconnect(),window.removeEventListener("pointermove",S),window.removeEventListener("pointerdown",A),document.documentElement.removeEventListener("pointerleave",C),t.removeEventListener("webglcontextlost",k),y.cells.forEach(e=>g(o,e)),y.glows.forEach(e=>g(o,e)),[r,u,c,v].forEach(e=>o.deleteProgram(e.program)),o.deleteBuffer(M),o.deleteVertexArray(h),o.getExtension("WEBGL_lose_context")?.loseContext(),t.remove()}},[]),(0,t.jsx)("div",{ref:j,className:["crt-warp-container",Y].filter(Boolean).join(" "),style:H})}])},86013,function(e){e.n(e.i(86542))}]);