(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,99472,e=>{"use strict";var t=e.i(43476),r=e.i(71645);let a=`#version 300 es
precision highp float;
in vec2 aPoint;
uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uFrame;
uniform float uAmplitude;
uniform float uDistance;
uniform vec2 uMouse;
uniform float uCount;
uniform float uThickness;
uniform float uSoftness;
uniform float uWaves;
uniform float uSplit;
uniform float uFray;
uniform float uSeed;
uniform vec2 uTurn;
uniform vec4 uPart;
uniform float uTaper;
out float vEdge;
out float vBand;
out float vDraw;
out float vAlpha;
out float vIndex;

float Perlin2D(vec2 P) {
  vec2 Pi = floor(P);
  vec4 Pf_Pfmin1 = P.xyxy - vec4(Pi, Pi + 1.0);
  vec4 Pt = vec4(Pi.xy, Pi.xy + 1.0);
  Pt = Pt - floor(Pt * (1.0 / 71.0)) * 71.0;
  Pt += vec2(26.0, 161.0).xyxy;
  Pt *= Pt;
  Pt = Pt.xzxz * Pt.yyww;
  vec4 hash_x = fract(Pt * (1.0 / 951.135664));
  vec4 hash_y = fract(Pt * (1.0 / 642.949883));
  vec4 grad_x = hash_x - 0.49999;
  vec4 grad_y = hash_y - 0.49999;
  vec4 grad_results = inversesqrt(grad_x * grad_x + grad_y * grad_y) * (grad_x * Pf_Pfmin1.xzxz + grad_y * Pf_Pfmin1.yyww);
  grad_results *= 1.4142135623730950;
  vec2 blend = Pf_Pfmin1.xy * Pf_Pfmin1.xy * Pf_Pfmin1.xy * (Pf_Pfmin1.xy * (Pf_Pfmin1.xy * 6.0 - 15.0) + 10.0);
  vec4 blend2 = vec4(blend, vec2(1.0 - blend));
  return dot(grad_results, blend2.zxzx * blend2.wwyy);
}

void main() {
  float perc = float(gl_InstanceID) / uCount;
  float x = aPoint.x;
  float pixel = 1.0 / max(uResolution.x, uResolution.y);
  float splitPoint = uSplit + perc * uFray;
  float amplitudeNormal = smoothstep(splitPoint, max(0.7, splitPoint + 0.2), x);
  float finalAmplitude = amplitudeNormal * 0.5 * uAmplitude * (1.0 + (uMouse.y - 0.5) * 0.2);
  float timeScaled = uTime / 10.0 + (uMouse.x - 0.5);
  float blur = smoothstep(splitPoint, splitPoint + 0.05, x) * perc;
  float xnoise = mix(
    Perlin2D(vec2(timeScaled * 2.5 + uSeed, (x * uWaves + perc) * 2.5)),
    Perlin2D(vec2(timeScaled * 3.5 + uSeed, (x * uWaves + timeScaled) * 3.5)) / 1.5,
    x * 0.3
  );
  float y = 0.5 + (perc - 0.5) * uDistance + xnoise / 2.0 * finalAmplitude;
  vec2 local = vec2((x - 0.5) * uFrame.x, (y - 0.5) * uFrame.y);
  if (uPart.z > 0.0) {
    vec2 delta = local - uPart.xy;
    float reach = uPart.w;
    float pull = exp(-dot(delta, delta) / (reach * reach));
    local.y += delta.y * pull * uPart.z;
  }
  float width = 7.0 * uThickness * pixel * (1.0 - perc);
  float band = (width / 2.0 + 10.0 * uSoftness * pixel * blur) * uFrame.y;
  float draw = max(band, 1.0);
  local.y += aPoint.y * draw;
  vec2 turned = vec2(local.x * uTurn.x - local.y * uTurn.y, local.x * uTurn.y + local.y * uTurn.x);
  gl_Position = vec4(turned / (uResolution * 0.5), 0.0, 1.0);
  vEdge = aPoint.y * draw;
  vBand = band;
  vDraw = draw;
  vAlpha = 1.0 - smoothstep(0.0, 1.0, pow(perc, 0.3)) * uTaper;
  vIndex = perc;
}`,o=`#version 300 es
precision highp float;
in float vEdge;
in float vBand;
in float vDraw;
in float vAlpha;
in float vIndex;
uniform vec3 uColor;
uniform vec3 uAccent;
out vec4 outColor;
void main() {
  float coverage = (1.0 - smoothstep(0.0, vDraw, abs(vEdge))) * (vBand / vDraw) * vAlpha;
  outColor = vec4(mix(uColor, uAccent, vIndex) * coverage, coverage);
}`,n=`#version 300 es
in vec2 aPosition;
out vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`,i=`#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uLines;
uniform vec2 uResolution;
uniform float uFade;
uniform float uOpacity;
uniform float uCurve;
out vec4 outColor;

float smootherstep(float edge, float x) {
  float t = clamp(x / edge, 0.0, 1.0);
  return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

void main() {
  vec4 lines = texture(uLines, vUv);
  float alpha = lines.a;
  vec3 color = alpha > 0.0001 ? lines.rgb / alpha : vec3(0.0);
  float mask = uOpacity;
  if (uFade > 0.0) {
    vec2 px = vUv * uResolution;
    float edge = uFade * min(uResolution.x, uResolution.y) * 0.5;
    mask *= smootherstep(edge, px.x) * smootherstep(edge, uResolution.x - px.x);
    mask *= smootherstep(edge, px.y) * smootherstep(edge, uResolution.y - px.y);
  }
  outColor = vec4(color * pow(alpha, uCurve), alpha) * mask;
}`,u=(e,t,r)=>Math.min(r,Math.max(t,e)),l=(e,t,r)=>{let a=e.createShader(t);return a?(e.shaderSource(a,r),e.compileShader(a),e.getShaderParameter(a,e.COMPILE_STATUS))?a:(e.deleteShader(a),null):null},s=(e,t,r)=>{let a=l(e,e.VERTEX_SHADER,t),o=l(e,e.FRAGMENT_SHADER,r),n=e.createProgram();return a&&o&&n?(e.attachShader(n,a),e.attachShader(n,o),e.linkProgram(n),e.deleteShader(a),e.deleteShader(o),e.getProgramParameter(n,e.LINK_STATUS))?n:(e.deleteProgram(n),null):null},f=(e,t,r)=>{let a={};for(let o of r)a[o]=e.getUniformLocation(t,o);return a};e.s(["default",0,({color:e=[1,1,1],accentColor:l,amplitude:c=1.7,distance:d=.4,enableMouseInteraction:m=!1,lineCount:h=90,thickness:v=.6,softness:p=1.3,speed:x=.6,waves:g=1.05,split:P=.04,fray:A=.5,angle:y=25,seed:R=0,parting:E=0,taper:T=.85,brightness:b=1.4,fade:_=0,opacity:F=1,paused:M=!1,...w})=>{let S=(0,r.useRef)(null),C=(0,r.useRef)(null),U=(0,r.useRef)(null),D=`${Array.isArray(e)?e.join(","):String(e)}|${Array.isArray(l)?l.join(","):String(l??"")}`,B={color:e,accentColor:l,colorKey:D,amplitude:c,distance:d,enableMouseInteraction:m,lineCount:u(Math.round(h),1,400),thickness:Math.max(0,v),softness:Math.max(0,p),speed:x,waves:Math.max(0,g),split:u(P,0,1),fray:u(A,0,1),angle:y,seed:R,parting:u(E,0,1),taper:u(T,0,1),brightness:u(b,.25,2),fade:u(_,0,1),opacity:u(F,0,1),paused:M},L=(0,r.useRef)(B);(0,r.useEffect)(()=>{L.current=B}),(0,r.useEffect)(()=>{let e=S.current,t=C.current,r=t?.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1});if(!e||!t||!r)return;let l=s(r,a,o),c=s(r,n,i);if(!l||!c)return;let d=f(r,l,["uTime","uResolution","uFrame","uAmplitude","uDistance","uMouse","uCount","uThickness","uSoftness","uWaves","uSplit","uFray","uSeed","uTurn","uPart","uTaper","uColor","uAccent"]),m=f(r,c,["uLines","uResolution","uFade","uOpacity","uCurve"]),h=r.createVertexArray(),v=r.createBuffer();r.bindVertexArray(h),r.bindBuffer(r.ARRAY_BUFFER,v);let p=r.getAttribLocation(l,"aPoint");r.enableVertexAttribArray(p),r.vertexAttribPointer(p,2,r.FLOAT,!1,0,0);let x=r.createVertexArray(),g=r.createBuffer();r.bindVertexArray(x),r.bindBuffer(r.ARRAY_BUFFER,g),r.bufferData(r.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),r.STATIC_DRAW);let P=r.getAttribLocation(c,"aPosition");r.enableVertexAttribArray(P),r.vertexAttribPointer(P,2,r.FLOAT,!1,0,0),r.bindVertexArray(null);let A=r.createTexture(),y=r.createFramebuffer();r.bindTexture(r.TEXTURE_2D,A),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MIN_FILTER,r.NEAREST),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_MAG_FILTER,r.NEAREST),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_S,r.CLAMP_TO_EDGE),r.texParameteri(r.TEXTURE_2D,r.TEXTURE_WRAP_T,r.CLAMP_TO_EDGE);let R=document.createElement("canvas");R.width=1,R.height=1;let E=R.getContext("2d",{willReadFrequently:!0}),T=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches??!1,b={time:0,width:1,height:1,segments:0,colorKey:"",color:[1,1,1],accent:[1,1,1],mouse:[.5,.5],targetMouse:[.5,.5],pointer:[0,0],targetPointer:[0,0],presence:0,inside:!1},_=0,F=0,M=!0,w=!0,D=e=>{if(Array.isArray(e))return[0,1,2].map(t=>u(Number(e[t]??1),0,1));if(!E)return[1,1,1];E.clearRect(0,0,1,1),E.fillStyle="#ffffff",E.fillStyle=String(e),E.fillRect(0,0,1,1);let[t,r,a]=E.getImageData(0,0,1,1).data;return[t/255,r/255,a/255]},B=()=>{let a=Math.max(1,e.clientWidth),o=Math.max(1,e.clientHeight),n=Math.min(window.devicePixelRatio||1,2),i=Math.max(a,o)*n,l=i>1920?1920*n/i:n;t.width=Math.max(1,Math.round(a*l)),t.height=Math.max(1,Math.round(o*l)),b.width=a,b.height=o,r.bindTexture(r.TEXTURE_2D,A),r.texImage2D(r.TEXTURE_2D,0,r.RGBA,t.width,t.height,0,r.RGBA,r.UNSIGNED_BYTE,null),r.bindFramebuffer(r.FRAMEBUFFER,y),r.framebufferTexture2D(r.FRAMEBUFFER,r.COLOR_ATTACHMENT0,r.TEXTURE_2D,A,0),r.bindFramebuffer(r.FRAMEBUFFER,null),(e=>{if(e===b.segments)return;b.segments=e;let t=new Float32Array((e+1)*4);for(let r=0;r<=e;r++){let a=r/e;t.set([a,-1,a,1],4*r)}r.bindBuffer(r.ARRAY_BUFFER,v),r.bufferData(r.ARRAY_BUFFER,t,r.STATIC_DRAW)})(u(Math.round(a/3),96,640)),I()},I=()=>{let e=L.current;e.colorKey!==b.colorKey&&(b.colorKey=e.colorKey,b.color=D(e.color),b.accent=void 0===e.accentColor||null===e.accentColor?b.color:D(e.accentColor));let a=t.width,o=t.height,n=e.angle*Math.PI/180,i=Math.cos(n),u=Math.sin(n),s=Math.abs(a*i)+Math.abs(o*u),f=Math.abs(a*u)+Math.abs(o*i),v=a/b.width,p=e.enableMouseInteraction?b.mouse:[.5,.5],g=e.parting*b.presence*2,P=b.pointer[0]*v,R=b.pointer[1]*v,E=[P*i+R*u,-P*u+R*i];r.bindFramebuffer(r.FRAMEBUFFER,y),r.viewport(0,0,a,o),r.clearColor(0,0,0,0),r.clear(r.COLOR_BUFFER_BIT),r.enable(r.BLEND),r.blendFunc(r.ONE,r.ONE_MINUS_SRC_ALPHA),r.useProgram(l),r.uniform1f(d.uTime,b.time),r.uniform2f(d.uResolution,a,o),r.uniform2f(d.uFrame,s,f),r.uniform1f(d.uAmplitude,e.amplitude),r.uniform1f(d.uDistance,e.distance),r.uniform2f(d.uMouse,p[0],p[1]),r.uniform1f(d.uCount,e.lineCount),r.uniform1f(d.uThickness,e.thickness),r.uniform1f(d.uSoftness,e.softness),r.uniform1f(d.uWaves,e.waves),r.uniform1f(d.uSplit,e.split),r.uniform1f(d.uFray,e.fray),r.uniform1f(d.uSeed,13.37*e.seed),r.uniform2f(d.uTurn,i,u),r.uniform4f(d.uPart,E[0],E[1],g,.16*Math.min(a,o)),r.uniform1f(d.uTaper,e.taper),r.uniform3f(d.uColor,b.color[0],b.color[1],b.color[2]),r.uniform3f(d.uAccent,b.accent[0],b.accent[1],b.accent[2]),r.bindVertexArray(h),r.drawArraysInstanced(r.TRIANGLE_STRIP,0,(b.segments+1)*2,e.lineCount),r.bindFramebuffer(r.FRAMEBUFFER,null),r.viewport(0,0,a,o),r.disable(r.BLEND),r.clear(r.COLOR_BUFFER_BIT),r.useProgram(c),r.activeTexture(r.TEXTURE0),r.bindTexture(r.TEXTURE_2D,A),r.uniform1i(m.uLines,0),r.uniform2f(m.uResolution,a,o),r.uniform1f(m.uFade,e.fade),r.uniform1f(m.uOpacity,e.opacity),r.uniform1f(m.uCurve,2/e.brightness),r.bindVertexArray(x),r.drawArrays(r.TRIANGLES,0,3),r.bindVertexArray(null)},O=e=>{if(_=0,!w||!M||document.hidden)return;let t=L.current,r=F?Math.min(.05,(e-F)/1e3):1/60;F=e;let a=!t.paused&&!T;a&&(b.time+=r*t.speed);let o=1-Math.exp(-(3*r));b.mouse[0]+=(b.targetMouse[0]-b.mouse[0])*o,b.mouse[1]+=(b.targetMouse[1]-b.mouse[1])*o;let n=1-Math.exp(-(10*r));b.pointer[0]+=(b.targetPointer[0]-b.pointer[0])*n,b.pointer[1]+=(b.targetPointer[1]-b.pointer[1])*n,b.presence+=((b.inside&&t.parting>0?1:0)-b.presence)*(1-Math.exp(-(4*r))),I();let i=Math.abs(b.targetMouse[0]-b.mouse[0])>5e-4||Math.abs(b.targetMouse[1]-b.mouse[1])>5e-4||Math.abs(b.targetPointer[0]-b.pointer[0])>.05||Math.abs(b.targetPointer[1]-b.pointer[1])>.05||Math.abs((b.inside&&t.parting>0?1:0)-b.presence)>.002;a||i?_=requestAnimationFrame(O):F=0},N=()=>{!_&&w&&M&&!document.hidden&&(_=requestAnimationFrame(O))},X=t=>{let r=e.getBoundingClientRect(),a=(t.clientX-r.left)/Math.max(1,r.width),o=(t.clientY-r.top)/Math.max(1,r.height),n=a>=0&&a<=1&&o>=0&&o<=1;n?(b.targetMouse=[a,1-o],b.targetPointer=[t.clientX-r.left-r.width/2,r.height/2-(t.clientY-r.top)],!b.inside&&b.presence<.01&&(b.pointer=[...b.targetPointer])):b.inside&&(b.targetMouse=[.5,.5]),b.inside=n,N()},V=()=>{b.inside=!1,b.targetMouse=[.5,.5],N()},k=()=>{F=0,N()},W=new ResizeObserver(B);W.observe(e);let z=new IntersectionObserver(e=>{(M=e.some(e=>e.isIntersecting))&&(F=0,N())});return z.observe(e),window.addEventListener("pointermove",X,{passive:!0}),document.documentElement.addEventListener("pointerleave",V),document.addEventListener("visibilitychange",k),B(),U.current=()=>{_||I(),N()},()=>{w=!1,cancelAnimationFrame(_),U.current=null,W.disconnect(),z.disconnect(),window.removeEventListener("pointermove",X),document.documentElement.removeEventListener("pointerleave",V),document.removeEventListener("visibilitychange",k),r.deleteFramebuffer(y),r.deleteTexture(A),r.deleteBuffer(v),r.deleteBuffer(g),r.deleteVertexArray(h),r.deleteVertexArray(x),r.deleteProgram(l),r.deleteProgram(c)}},[]),(0,r.useEffect)(()=>{U.current?.()});let{className:I="",...O}=w;return(0,t.jsx)("div",{ref:S,className:`threads-container${I?` ${I}`:""}`,...O,children:(0,t.jsx)("canvas",{ref:C,className:"threads-canvas","aria-hidden":"true"})})}])},53209,function(e){e.n(e.i(99472))}]);