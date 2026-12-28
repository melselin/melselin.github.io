(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,46858,e=>{"use strict";var t=e.i(43476),r=e.i(71645);let o=[-.81,.58,-.02],i={forward:[0,1],backward:[0,-1],left:[-1,0],right:[1,0]},a=["lift","trace","light"],u={plus:0,dots:1},l=`
precision highp float;
precision highp int;

uniform float uFrequency;
uniform vec2 uMorph;
uniform sampler2D uSculpt;
uniform float uSculptOn;
uniform vec4 uPulses[4];
uniform vec3 uEye;
uniform vec3 uForward;
uniform vec3 uNear;

uint lattice(ivec2 p) {
  uvec2 q = uvec2(p + 1073741824);
  uint h = q.x * 2654435761u + q.y * 2246822519u;
  h = (h ^ (h >> 15u)) * 739982445u;
  h = (h ^ (h >> 12u)) * 695872825u;
  return h ^ (h >> 15u);
}

float corner(ivec2 c, vec2 f) {
  uint h = lattice(c);
  vec2 g = vec2(float(h & 65535u), float(h >> 16u)) / 32767.5 - 1.0;
  return dot(g, f);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = p - i;
  ivec2 c = ivec2(i);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = corner(c, f);
  float b = corner(c + ivec2(1, 0), f - vec2(1.0, 0.0));
  float d = corner(c + ivec2(0, 1), f - vec2(0.0, 1.0));
  float e = corner(c + ivec2(1, 1), f - vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(d, e, u.x), u.y);
}

vec2 octave(vec2 p, vec2 shift) {
  return vec2(1.6 * p.x - 1.2 * p.y, 1.2 * p.x + 1.6 * p.y) + shift;
}

float relief(vec2 t) {
  vec2 p = t * uFrequency;
  vec2 w = vec2(noise(p * 0.42 + uMorph), noise(p * 0.42 - uMorph.yx + vec2(5.2, 1.3)));
  p += w * 0.8;
  float n = noise(p) * 0.55;
  p = octave(p, vec2(7.1, 3.7));
  n += noise(p) * 0.15;
  p = octave(p, vec2(1.9, 8.3));
  n += noise(p) * 0.04;
  float s = log(1.0 + exp(7.0 * (3.0 * n + 0.05))) / 7.0;
  return s * s * 1.4 + 0.1 * n;
}

float swell(vec2 t) {
  float lift = 0.0;
  for (int i = 0; i < 4; i++) {
    vec4 p = uPulses[i];
    if (p.w <= 0.0) continue;
    float x = (length(t - p.xy) - p.z) / (0.28 + p.z * 0.05);
    lift += exp(-x * x) * p.w;
  }
  return lift;
}

vec4 sculpted(vec2 t) {
  return uSculptOn > 0.5 ? textureLod(uSculpt, t / 48.0, 0.0) : vec4(0.0);
}

float settle(vec2 world) {
  float depth = dot(vec3(world.x, 0.0, world.y) - uEye, uForward);
  float x = clamp((depth - uNear.x) / max(uNear.y - uNear.x, 1e-3), 0.0, 1.0);
  return mix(uNear.z, 1.0, x * x * x * (x * (x * 6.0 - 15.0) + 10.0));
}
`,n=`#version 300 es
${l}
uniform ivec2 uBase;
uniform float uCell;
uniform float uDetail;
layout(location = 0) out vec4 outField;
layout(location = 1) out vec4 outHeight;

void main() {
  vec2 t = vec2(uBase + ivec2(gl_FragCoord.xy)) * uCell;
  vec4 carved = sculpted(t);
  float ring = swell(t);
  float ground = relief(t) + carved.r + ring * 0.14;
  vec2 dp = t * uFrequency * 5.0 + vec2(13.1, 4.7);
  float fine = noise(dp) * 0.6 + noise(octave(dp, vec2(2.3, 6.1))) * 0.3;
  outField = vec4(carved.g, ring, ground, carved.r);
  outHeight = vec4(ground + uDetail * 0.1 * fine, 0.0, 0.0, 1.0);
}`,f=`#version 300 es
${l}
uniform ivec2 uOrigin;
uniform ivec2 uCamCell;
uniform vec2 uCamFrac;
uniform float uSpacing;
uniform int uColumns;
uniform float uHeight;
uniform mat4 uViewProj;
uniform vec2 uView;
uniform float uSize;
uniform float uRefDepth;
uniform vec4 uHeat;
uniform float uTime;
uniform vec4 uGlitch[3];
uniform float uPixel;
out vec2 vCorner;
out float vSize;
out float vGlow;
out float vFrame;
out float vDepth;

void main() {
  ivec2 local = uOrigin + ivec2(gl_InstanceID % uColumns, gl_InstanceID / uColumns);
  ivec2 id = local + uCamCell;
  vec2 terrain = vec2(id) * uSpacing;
  vec2 world = vec2(local) * uSpacing - uCamFrac;
  float ring = swell(terrain);
  float h = (relief(terrain) + ring * 0.14) * settle(world) + sculpted(terrain).r;
  vec4 clip = uViewProj * vec4(world.x, h * uHeight + 0.05, world.y, 1.0);
  uint seed = lattice(id + ivec2(911, 377));
  float a = float(seed & 1023u) / 1023.0;
  float b = float((seed >> 10u) & 1023u) / 1023.0;
  vec2 hd = terrain - uHeat.xy;
  float heat = exp(-dot(hd, hd) / (uHeat.z * uHeat.z)) * uHeat.w;
  float blink = step(0.92, a) * (0.5 + 0.5 * sin(uTime * (1.4 + b * 2.2) + b * 40.0));
  float size = uSize * clamp(sqrt(uRefDepth / max(clip.w, 0.01)), 0.6, 1.3) * (1.0 + 0.4 * heat + 0.35 * blink);
  float frame = max(smoothstep(0.55, 0.95, blink), smoothstep(0.3, 0.8, heat));
  vec2 corner = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)) * 2.0 - 1.0;
  vec2 offset = corner * (size * (frame > 0.001 ? 2.6 : 1.0) + 1.5);
  float py = (clip.y / clip.w * 0.5 + 0.5) * uView.y / uPixel;
  float shift = 0.0;
  for (int i = 0; i < 3; i++) {
    if (py >= uGlitch[i].x && py < uGlitch[i].y) shift = uGlitch[i].z;
  }
  clip.xy += (offset + vec2(shift * uPixel, 0.0)) / uView * 2.0 * clip.w;
  gl_Position = clip;
  vCorner = offset;
  vSize = size;
  vFrame = frame;
  vGlow = 0.5 + 0.4 * b + blink * 0.9 + heat * 1.8 + ring * 3.0;
  vDepth = clip.w;
}`,c=`#version 300 es
precision highp float;
uniform vec3 uColor;
uniform vec2 uFade;
uniform float uReveal;
uniform float uBrightness;
uniform float uLightMode;
uniform float uOpacity;
uniform float uStyle;
uniform float uPixel;
in vec2 vCorner;
in float vSize;
in float vGlow;
in float vFrame;
in float vDepth;
out vec4 outColor;

float smoother(float x) {
  x = clamp(x, 0.0, 1.0);
  return x * x * x * (x * (x * 6.0 - 15.0) + 10.0);
}

void main() {
  vec2 a = abs(vCorner);
  float cover;
  if (uStyle < 0.5) {
    float thick = max(0.6 * uPixel, 0.5);
    float across = clamp(vSize - a.x + 0.5, 0.0, 1.0) * clamp(thick - a.y + 0.5, 0.0, 1.0);
    float down = clamp(vSize - a.y + 0.5, 0.0, 1.0) * clamp(thick - a.x + 0.5, 0.0, 1.0);
    cover = max(across, down);
  } else {
    cover = clamp(vSize * 0.42 - length(vCorner) + 0.5, 0.0, 1.0);
  }
  if (vFrame > 0.001) {
    float edge = vSize * 2.3;
    float reach = edge * 0.45;
    float line = max(0.5 * uPixel, 0.5);
    float sides = clamp(line - abs(a.x - edge) + 0.5, 0.0, 1.0) * clamp(a.y - edge + reach + 0.5, 0.0, 1.0) * clamp(edge + line - a.y + 0.5, 0.0, 1.0);
    float caps = clamp(line - abs(a.y - edge) + 0.5, 0.0, 1.0) * clamp(a.x - edge + reach + 0.5, 0.0, 1.0) * clamp(edge + line - a.x + 0.5, 0.0, 1.0);
    cover = max(cover, max(sides, caps) * vFrame * 0.8);
  }
  float fade = 1.0 - smoother((vDepth - uFade.x) / max(uFade.y - uFade.x, 1e-3));
  float light = cover * vGlow * fade * fade * uReveal * uBrightness;
  if (uLightMode > 0.5) {
    float ink = (1.0 - exp(-light * 1.8)) * 0.92 * uOpacity;
    outColor = vec4(uColor * ink, ink);
    return;
  }
  vec3 color = 1.0 - exp(-uColor * light * 1.8);
  outColor = vec4(color, max(max(color.r, color.g), color.b)) * uOpacity;
}`,m=`#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`,h=`#version 300 es
precision highp float;
uniform sampler2D uPrevious;
uniform vec4 uSegment;
uniform vec4 uBrush;
uniform vec4 uBurst;
uniform vec2 uDecay;
out vec4 outColor;

vec2 wrapped(vec2 d) {
  return d - 48.0 * floor(d / 48.0 + 0.5);
}

void main() {
  vec4 previous = texelFetch(uPrevious, ivec2(gl_FragCoord.xy), 0);
  vec2 t = gl_FragCoord.xy / 256.0 * 48.0;
  vec2 a = wrapped(t - uSegment.xy);
  vec2 ab = uSegment.zw - uSegment.xy;
  float k = clamp(dot(a, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
  vec2 d = a - ab * k;
  float g = exp(-dot(d, d) / (uBrush.x * uBrush.x)) * uBrush.w;
  float height = previous.r * uDecay.x;
  height += (uBrush.y - height) * g * uBrush.z;
  float heat = previous.g * uDecay.y;
  heat += (1.0 - heat) * g * uBrush.z;
  vec2 b = wrapped(t - uBurst.xy);
  height += uBurst.w * exp(-dot(b, b) / (uBurst.z * uBurst.z));
  outColor = vec4(height, heat, 0.0, 1.0);
}`,s=`#version 300 es
precision highp float;
uniform sampler2D uSource;
uniform vec2 uTarget;
uniform vec2 uTexel;
out vec4 outColor;

void main() {
  vec2 uv = gl_FragCoord.xy / uTarget;
  vec4 color = texture(uSource, uv - uTexel);
  color += texture(uSource, uv + uTexel);
  color += texture(uSource, uv + vec2(uTexel.x, -uTexel.y));
  color += texture(uSource, uv + vec2(-uTexel.x, uTexel.y));
  outColor = min(color * 0.25, vec4(1.0));
}`,d=`#version 300 es
precision highp float;
uniform sampler2D uSource;
uniform vec2 uTarget;
uniform vec2 uStep;
out vec4 outColor;

void main() {
  vec2 uv = gl_FragCoord.xy / uTarget;
  vec4 color = texture(uSource, uv) * 0.181862;
  color += (texture(uSource, uv + uStep * 1.423135) + texture(uSource, uv - uStep * 1.423135)) * 0.284316;
  color += (texture(uSource, uv + uStep * 3.326702) + texture(uSource, uv - uStep * 3.326702)) * 0.106598;
  color += (texture(uSource, uv + uStep * 5.242989) + texture(uSource, uv - uStep * 5.242989)) * 0.018156;
  outColor = color;
}`,v=`#version 300 es
precision highp float;
uniform sampler2D uBloom0;
uniform sampler2D uBloom1;
uniform sampler2D uBloom2;
uniform sampler2D uBloom3;
uniform vec2 uView;
uniform float uGlow;
uniform float uLightMode;
out vec4 outColor;

void main() {
  vec2 uv = gl_FragCoord.xy / uView;
  vec4 halo = texture(uBloom0, uv) * 0.4;
  halo += texture(uBloom1, uv) * 0.3;
  halo += texture(uBloom2, uv) * 0.2;
  halo += texture(uBloom3, uv) * 0.1;
  if (uLightMode > 0.5) {
    outColor = halo * uGlow * 0.35;
    return;
  }
  vec3 color = halo.rgb * uGlow * 1.6;
  color = color / (1.0 + color);
  outColor = vec4(color, max(max(color.r, color.g), color.b));
}`,p=(e,t,r)=>Math.min(r,Math.max(t,e)),x=e=>{let t=p(e,0,1);return t*t*t*(t*(6*t-15)+10)},g=(e,t,r,o)=>{let i,a=((i=Math.imul((i=Math.imul((i=Math.imul(e+0x40000000,0x9e3779b1)+Math.imul(t+0x40000000,0x85ebca77)>>>0)^i>>>15,0x2c1b3c6d)>>>0)^i>>>12,0x297a2d39)>>>0)^i>>>15)>>>0;return((65535&a)/32767.5-1)*r+((a>>>16)/32767.5-1)*o},y=(e,t)=>{let r=Math.floor(e),o=Math.floor(t),i=e-r,a=t-o,u=i*i*i*(i*(6*i-15)+10),l=a*a*a*(a*(6*a-15)+10),n=g(r,o,i,a),f=g(r+1,o,i-1,a),c=g(r,o+1,i,a-1),m=g(r+1,o+1,i-1,a-1),h=n+(f-n)*u;return h+(c+(m-c)*u-h)*l},E=(e,t,r,o,i)=>{let a=e*r,u=t*r,l=y(.42*a+o,.42*u+i),n=y(.42*a-i+5.2,.42*u-o+1.3),f=.55*y(a+=.8*l,u+=.8*n),c=1.6*a-1.2*u+7.1,m=1.2*a+1.6*u+3.7,h=Math.log(1+Math.exp(7*(3*(f+=.15*y(c,m)+.04*y(1.6*c-1.2*m+1.9,1.2*c+1.6*m+8.3))+.05)))/7;return h*h*1.4+.1*f},w=(e,t,r)=>{let o=e.createShader(t);return o?(e.shaderSource(o,r),e.compileShader(o),o):null},F=(e,t,r)=>{let o=w(e,e.VERTEX_SHADER,t),i=w(e,e.FRAGMENT_SHADER,r),a=e.createProgram();return o&&i&&a?(e.attachShader(a,o),e.attachShader(a,i),e.linkProgram(a),e.deleteShader(o),e.deleteShader(i),{program:a,uniforms:{}}):null},T=(e,t)=>{if(!e.getProgramParameter(t.program,e.LINK_STATUS))return!1;let r=e.getProgramParameter(t.program,e.ACTIVE_UNIFORMS);for(let o=0;o<r;o++){let r=e.getActiveUniform(t.program,o);r&&(t.uniforms[r.name.replace(/\[0\]$/,"")]=e.getUniformLocation(t.program,r.name))}return!0},b=e=>p(.4877/e,.32,.6);e.s(["default",0,({color:e="#4f7cff",lineCount:g=22,lineWidth:w=1.2,majorLines:M=!0,elevation:R=1,foreground:S=.2,scale:C=1,detail:L=.35,tilt:A=32,speed:D=.25,direction:_="forward",morph:P=.2,glow:B=.6,depthOfField:N=.4,fog:k=.35,brightness:z=1,opacity:O=1,mouseInteraction:H=!0,hoverEffect:U="lift",mouseRadius:I=1,mouseStrength:X=.6,trail:G=.3,parallax:V=.5,clickEffect:Z="pulse",markers:q="none",glitch:j=0,intro:$=!0,lightMode:K=!1,dpr:W,className:Q="",style:Y})=>{let J=(0,r.useRef)(null),ee=(0,r.useRef)(null),et=(0,r.useRef)(null),er=(0,r.useRef)(0),[eo,ei]=(0,r.useState)(0),ea={color:e,lineCount:p(g,2,80),lineWidth:Math.max(.2,w),majorLines:M,elevation:p(R,0,3),foreground:p(S,0,1),scale:p(C,.2,5),detail:p(L,0,1),tilt:p(A,12,90),speed:D,direction:i[_]??i.forward,morph:Math.max(0,P),glow:Math.max(0,B),depthOfField:p(N,0,1),fog:p(k,0,1),brightness:Math.max(0,z),opacity:p(O,0,1),mouseInteraction:H,hoverEffect:a.includes(U)?U:"lift",mouseRadius:Math.max(.1,I),mouseStrength:Math.max(0,X),trail:p(G,0,1),parallax:p(V,0,1),clickEffect:Z,markers:u[q]??-1,glitch:p(j,0,1),intro:$,lightMode:K,dpr:W},eu=(0,r.useRef)(ea);return(0,r.useEffect)(()=>{eu.current=ea}),(0,r.useEffect)(()=>{let e=J.current,t=ee.current,r=Math.min(eu.current.dpr||window.devicePixelRatio||1,2),i=t?.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:r<1.5,depth:!0,stencil:!1,powerPreference:"high-performance"});if(!e||!t||!i)return;cancelAnimationFrame(er.current),er.current=0;let a=i.getExtension("KHR_parallel_shader_compile"),u=!!i.getExtension("EXT_color_buffer_float"),g=F(i,`#version 300 es
#define BAKED ${+!!u}
${l}
uniform sampler2D uField;
uniform ivec2 uOrigin;
uniform ivec2 uCamCell;
uniform vec2 uCamFrac;
uniform float uCell;
uniform int uStride;
uniform float uHeight;
uniform mat4 uViewProj;
out vec2 vTexel;
out vec2 vTerrain;
out float vDepth;
out float vLift;
out vec3 vNormal;

float ground(vec2 t) {
  return relief(t) + swell(t) * 0.14;
}

void main() {
  ivec2 step = ivec2(gl_VertexID >> 1, gl_InstanceID + (gl_VertexID & 1)) * uStride;
  ivec2 local = uOrigin + step;
  vec2 terrain = vec2(local + uCamCell) * uCell;
  vec2 world = vec2(local) * uCell - uCamFrac;
  float k = settle(world);
#if BAKED
  ivec2 texel = step + 2;
  vec4 c = texelFetch(uField, texel, 0);
  vec4 l = texelFetch(uField, texel - ivec2(1, 0), 0);
  vec4 r = texelFetch(uField, texel + ivec2(1, 0), 0);
  vec4 d = texelFetch(uField, texel - ivec2(0, 1), 0);
  vec4 u = texelFetch(uField, texel + ivec2(0, 1), 0);
  float h = (c.b - c.a) * k + c.a;
  float dx = (l.b - l.a - r.b + r.a) * k + l.a - r.a;
  float dz = (d.b - d.a - u.b + u.a) * k + d.a - u.a;
  vNormal = vec3(dx * uHeight / (2.0 * uCell), 1.0, dz * uHeight / (2.0 * uCell));
  vTexel = vec2(texel) + 0.5;
#else
  float h = ground(terrain) * k;
  float hx = ground(terrain + vec2(0.04, 0.0)) * k;
  float hz = ground(terrain + vec2(0.0, 0.04)) * k;
  vNormal = vec3((h - hx) * uHeight / 0.04, 1.0, (h - hz) * uHeight / 0.04);
  vTexel = vec2(0.0);
#endif
  vec4 clip = uViewProj * vec4(world.x, h * uHeight, world.y, 1.0);
  gl_Position = clip;
  vTerrain = terrain;
  vDepth = clip.w;
  vLift = h * uHeight;
}`,`#version 300 es
#define BAKED ${+!!u}
${l}
uniform sampler2D uField;
uniform highp sampler2D uHeightField;
uniform float uDetail;
uniform float uLines;
uniform float uLineWidth;
uniform float uMajor;
uniform vec3 uColor;
uniform float uBrightness;
uniform vec2 uFade;
uniform vec3 uFocus;
uniform vec4 uHeat;
uniform vec4 uLamp;
uniform vec4 uTrace;
uniform vec3 uSun;
uniform float uRefDepth;
uniform float uReveal;
uniform float uLightMode;
uniform float uOpacity;
uniform vec4 uGlitch[3];
uniform float uGlitchSeed;
uniform float uPixel;
in vec2 vTexel;
in vec2 vTerrain;
in float vDepth;
in float vLift;
in vec3 vNormal;
out vec4 outColor;

float smoother(float x) {
  x = clamp(x, 0.0, 1.0);
  return x * x * x * (x * (x * 6.0 - 15.0) + 10.0);
}

float stroke(float dist, float width, float soft, float density, float crowd) {
  float cover = max(0.0, min(min(width, soft), 0.5 * (width + soft) - dist)) / soft;
  return mix(cover, min(width * density, 1.0) * 0.6, crowd);
}

float sampleHeight(vec2 coord, out vec2 slope) {
  vec2 u = coord - 0.5;
  vec2 i = floor(u + 0.5);
  vec2 f = u - i;
  vec3 wx = vec3(0.5 * (0.5 - f.x) * (0.5 - f.x), 0.75 - f.x * f.x, 0.5 * (0.5 + f.x) * (0.5 + f.x));
  vec3 wy = vec3(0.5 * (0.5 - f.y) * (0.5 - f.y), 0.75 - f.y * f.y, 0.5 * (0.5 + f.y) * (0.5 + f.y));
  vec3 dx = vec3(f.x - 0.5, -2.0 * f.x, 0.5 + f.x);
  vec3 dy = vec3(f.y - 0.5, -2.0 * f.y, 0.5 + f.y);
  ivec2 base = ivec2(i) - 1;
  float total = 0.0;
  slope = vec2(0.0);
  for (int y = 0; y < 3; y++) {
    float a = texelFetch(uHeightField, base + ivec2(0, y), 0).r;
    float b = texelFetch(uHeightField, base + ivec2(1, y), 0).r;
    float c = texelFetch(uHeightField, base + ivec2(2, y), 0).r;
    float row = a * wx.x + b * wx.y + c * wx.z;
    total += row * wy[y];
    slope += vec2((a * dx.x + b * dx.y + c * dx.z) * wy[y], row * dy[y]);
  }
  return total;
}

void main() {
  float py = gl_FragCoord.y / uPixel;
  float shift = 0.0;
  float split = 0.0;
  for (int i = 0; i < 3; i++) {
    if (py >= uGlitch[i].x && py < uGlitch[i].y) {
      shift = uGlitch[i].z * uPixel;
      split = uGlitch[i].w * uPixel;
    }
  }
  vec2 spot = vTerrain - dFdx(vTerrain) * shift;
#if BAKED
  vec2 ex = dFdx(vTexel);
  vec2 ey = dFdy(vTexel);
  vec2 coord = vTexel - ex * shift;
  vec2 slope;
  float h = sampleHeight(coord, slope);
  vec4 field = texture(uField, coord / vec2(textureSize(uField, 0)));
  float trail = field.r;
  float ring = field.g;
  float gx = dot(slope, ex) * uLines;
  float gy = dot(slope, ey) * uLines;
#else
  vec2 dp = spot * uFrequency * 5.0 + vec2(13.1, 4.7);
  float ring = swell(spot);
  float h = relief(spot) + ring * 0.14 + uDetail * 0.1 * (noise(dp) * 0.6 + noise(octave(dp, vec2(2.3, 6.1))) * 0.3);
  float trail = 0.0;
  float gx = dFdx(h) * uLines;
  float gy = dFdy(h) * uLines;
#endif

  float lc = h * uLines + 0.5;
  float density = max(sqrt(gx * gx + gy * gy), 1e-5);
  float dist = abs(fract(lc + 0.5) - 0.5) / density;
  float major = uMajor * (1.0 - step(0.5, mod(floor(lc + 0.5), 5.0)));

  vec2 hd = spot - uHeat.xy;
  float heat = exp(-dot(hd, hd) / (uHeat.z * uHeat.z)) * uHeat.w + trail * 0.6;
  float energy = heat + ring;

  float depth = max(vDepth, 0.01);
  float persp = clamp(sqrt(uRefDepth / depth), 0.6, 1.6);
  float width = uLineWidth * persp * (1.0 + 0.6 * major) * (1.0 + 0.45 * min(energy, 1.5));
  float soft = 1.0 + min(uFocus.y * abs(1.0 - uFocus.x / depth), uFocus.z);
  float crowd = smoothstep(0.3, 0.75, density * max(width, soft));
  float cover = stroke(dist, width, soft, density, crowd);
  vec3 cover3 = vec3(cover);
  if (split > 0.0) {
    float offset = split * density;
    cover3.r = stroke(abs(fract(lc + offset + 0.5) - 0.5) / density, width, soft, density, crowd);
    cover3.b = stroke(abs(fract(lc - offset + 0.5) - 0.5) / density, width, soft, density, crowd);
    vec2 block = floor(vec2(gl_FragCoord.x / (uPixel * 26.0), py / 5.0)) + uGlitchSeed * 71.0;
    float drop = fract(sin(dot(block, vec2(12.9898, 78.233))) * 43758.5453);
    cover3 *= drop > 0.82 ? 0.1 : 1.2;
  }

  vec3 normal = normalize(vNormal);
  float sun = clamp(dot(normal, uSun), 0.0, 1.0);
  vec3 toLamp = uLamp.xyz - vec3(vTerrain.x, vLift, vTerrain.y);
  float lampDistance = length(toLamp);
  float lamp = clamp(dot(normal, toLamp / max(lampDistance, 1e-3)), 0.0, 1.0) * uLamp.w / (1.0 + lampDistance * lampDistance * 0.9);
  float level = mix(0.45, 1.05, smoothstep(0.0, 1.1, h)) * mix(0.35, 1.25, sun * sun) * (1.0 + 0.6 * major);
  level += heat * 1.4 + ring * 3.0 + lamp * 1.2;

  float fade = 1.0 - smoother((depth - uFade.x) / max(uFade.y - uFade.x, 1e-3));
  vec3 light = cover3 * level;

  if (uTrace.y > 0.0) {
    float traceWidth = uLineWidth * persp * 1.8;
    float trace = stroke(abs(h - uTrace.x) * uLines / density, traceWidth, soft, density, crowd);
    vec2 td = spot - uTrace.zw;
    light += trace * uTrace.y * mix(0.35, 1.0, exp(-dot(td, td) / 20.0)) * 2.6;
  }
  light *= fade * uBrightness * uReveal;

  if (uLightMode > 0.5) {
    float ink = (1.0 - exp(-max(max(light.r, light.g), light.b) * 1.8)) * 0.92 * uOpacity;
    outColor = vec4(uColor * ink, ink);
    return;
  }

  vec3 color = 1.0 - exp(-uColor * light * 1.8);
  float top = max(max(color.r, color.g), color.b);
  float dither = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  color = max(color + dither / 255.0 * step(0.002, top), 0.0);
  outColor = vec4(color, max(max(color.r, color.g), color.b)) * uOpacity;
}`),w=u?F(i,m,n):null,M=u?F(i,m,h):null,R=F(i,m,s),S=F(i,m,d),C=F(i,m,v),L=F(i,f,c);if(!g||!R||!S||!C||!L)return;let A=()=>[g,w,M,R,S,C,L].filter(Boolean),D=()=>!a||A().every(e=>i.getProgramParameter(e.program,a.COMPLETION_STATUS_KHR)),_=e=>!e||T(i,e)?e:(i.deleteProgram(e.program),null),P=()=>(w=_(w),M=_(M),[g,R,S,C,L].every(e=>T(i,e)));if(!a&&!P())return void A().forEach(e=>i.deleteProgram(e.program));let B=e=>e.preventDefault(),N=()=>ei(e=>e+1);t.addEventListener("webglcontextlost",B),t.addEventListener("webglcontextrestored",N);let k=i.createVertexArray(),z=u?i.RGBA16F:i.RGBA8,O=(e,t,r,o)=>{let a=i.createTexture();return i.bindTexture(i.TEXTURE_2D,a),i.texStorage2D(i.TEXTURE_2D,1,r,e,t),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MAG_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,o),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,o),a},H=()=>({texture:null,framebuffer:i.createFramebuffer(),depth:null,width:0,height:0}),U=(e,t,r,o)=>{(!e.texture||e.width!==t||e.height!==r)&&(e.texture&&i.deleteTexture(e.texture),e.texture=O(t,r,z,i.CLAMP_TO_EDGE),e.width=t,e.height=r,i.bindFramebuffer(i.FRAMEBUFFER,e.framebuffer),i.framebufferTexture2D(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,e.texture,0),o&&(e.depth||(e.depth=i.createRenderbuffer()),i.bindRenderbuffer(i.RENDERBUFFER,e.depth),i.renderbufferStorage(i.RENDERBUFFER,i.DEPTH_COMPONENT24,t,r),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.DEPTH_ATTACHMENT,i.RENDERBUFFER,e.depth)))},I=H(),X=Array.from({length:4},()=>[H(),H()]),G=M?[0,1].map(()=>{let e=O(256,256,i.RG16F,i.REPEAT),t=i.createFramebuffer();return i.bindFramebuffer(i.FRAMEBUFFER,t),i.framebufferTexture2D(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,e,0),i.clearColor(0,0,0,0),i.clear(i.COLOR_BUFFER_BIT),{texture:e,framebuffer:t}}):null,V=O(1,1,i.RGBA8,i.REPEAT),Z={texture:null,heights:null,framebuffer:i.createFramebuffer(),width:0,height:0},q=0,j=(e,t)=>{i.activeTexture(i.TEXTURE0+e),i.bindTexture(i.TEXTURE_2D,t)},$=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches??!1,K=new Float32Array(16),W=new Float32Array(16),Q=new Float32Array(12),Y={until:0,next:1.5,roll:0,seed:0},eo=7919,ea=()=>((eo=16807*eo%0x7fffffff)-1)/0x7ffffffe,el=[],en={x:0,y:0,inside:!1},ef={width:1,height:1,ratio:1,cell:.05,cellKey:""},ec={intro:eu.current.intro&&!$?0:1,rise:1,travelX:0,travelZ:0,morph:0,yaw:0,pitch:0,yawVelocity:0,pitchVelocity:0,presence:0,focus:9,hit:null,brushFrom:null,sculptLife:0,burst:null,level:0,trace:0,clock:0,tilt:eu.current.tilt,elevation:eu.current.elevation,scale:eu.current.scale};ec.rise=x(ec.intro);let em=0,eh=0,es=!0,ed=0,ev=!a,ep=!1,ex=()=>{var e;let t,r,o,i,a=Math.min(ec.tilt*Math.PI/180+ec.pitch,Math.PI/2-1e-4),u=(e=ec.yaw,r=[Math.sin(e)*(t=Math.cos(a)),-Math.sin(a),Math.cos(e)*t],o=[Math.cos(e),0,-Math.sin(e)],i=[r[1]*o[2]-r[2]*o[1],r[2]*o[0]-r[0]*o[2],r[0]*o[1]-r[1]*o[0]],{f:r,r:o,u:i}),l=1.7*ec.elevation*ec.rise*.18,n=Math.max(9,(1.7*ec.elevation*ec.rise*1.3+.9-l)/Math.sin(a));return{...u,distance:n,eye:[-u.f[0]*n,l-u.f[1]*n,-u.f[2]*n]}},eg=(e,t,r)=>{let o=ef.width/ef.height,i=b(o),a=[0,1,2].map(a=>e.f[a]+e.r[a]*t*i*o+e.u[a]*r*i),u=Math.hypot(a[0],a[1],a[2]);return a.map(e=>e/u)},ey=(e,t)=>t[0]*e.f[0]+t[1]*e.f[1]+t[2]*e.f[2],eE=(e,t)=>{let r=eg(e,0,t);return r[1]>-.001?1/0:-(e.eye[1]/r[1])*ey(e,r)},ew=(e,t)=>[.9*eE(e,-1),e.distance,t.foreground],eF=(e,t,r,o)=>{let i=eg(e,r,o),a=1.7*ec.elevation*ec.rise,u=.45/ec.scale,l=ew(e,t),n=t=>{let r,o=e.eye[0]+i[0]*t,n=e.eye[2]+i[2]*t,f=E(ec.travelX+o,ec.travelZ+n,u,.37*ec.morph,.23*ec.morph);return e.eye[1]+i[1]*t-f*a*(r=(o-e.eye[0])*e.f[0]-e.eye[1]*e.f[1]+(n-e.eye[2])*e.f[2],l[2]+(1-l[2])*x((r-l[0])/Math.max(l[1]-l[0],.001)))},f=.05,c=n(.05);for(let t=0;t<200&&f<80;t++){let t=f+Math.max(.02,.4*c),r=n(t);if(r<0){let r=f,o=t;for(let e=0;e<10;e++){let e=(r+o)*.5;0>n(e)?o=e:r=e}return{x:ec.travelX+e.eye[0]+i[0]*o,y:e.eye[1]+i[1]*o,z:ec.travelZ+e.eye[2]+i[2]*o,depth:o*ey(e,i)}}f=t,c=r}return null},eT=(e,t)=>{let r=Math.floor(ec.travelX/t),o=Math.floor(ec.travelZ/t),i=ec.travelX-r*t,a=ec.travelZ-o*t,u=Math.floor((e.minX+i)/t)-2,l=Math.floor((e.minZ+a)/t)-2,n=p(Math.ceil((e.maxX+i)/t)+2-u,1,4e3),f=p(Math.ceil((e.maxZ+a)/t)+2-l,1,Math.floor(3e5/n));return{cell:t,camX:r,camZ:o,fracX:i,fracZ:a,k0:u,m0:l,columns:n,rows:f}},eb=()=>{let e,r;if(!ev)return;let a=eu.current,u=ex();(({eye:e,f:t,r,u:o},i,a)=>{let u=1/b(i),l=-1/159.95,n=[r[0],o[0],-t[0],0,r[1],o[1],-t[1],0,r[2],o[2],-t[2],0,-(r[0]*e[0]+r[1]*e[1]+r[2]*e[2]),-(o[0]*e[0]+o[1]*e[1]+o[2]*e[2]),t[0]*e[0]+t[1]*e[1]+t[2]*e[2],1],f=[u/i,0,0,0,0,u,0,0,0,0,160.05*l,-1,0,0,16*l,0];for(let e=0;e<4;e++)for(let t=0;t<4;t++){let r=0;for(let o=0;o<4;o++)r+=f[4*o+t]*n[4*e+o];a[4*e+t]=r}})(u,ef.width/ef.height,K);let l=eE(u,-1),n=Math.max(Math.min(eE(u,1),3.2*u.distance),1.6*l,1.4*u.distance),f=n+(1.8*l-n)*a.fog,c=.7*f+(.7*l-.7*f)*a.fog,m=((e,t,r)=>{let o=1.7*ec.elevation*ec.rise*1.7+.2+t.mouseStrength,i={minX:1/0,maxX:-1/0,minZ:1/0,maxZ:-1/0,near:1/0},a=(t,r)=>{let o=e.eye[0]+t[0]*r,a=e.eye[2]+t[2]*r;i.minX=Math.min(i.minX,o),i.maxX=Math.max(i.maxX,o),i.minZ=Math.min(i.minZ,a),i.maxZ=Math.max(i.maxZ,a)};for(let t of[-1.08,0,1.08])for(let u of[-1.08,1.08]){let l=eg(e,t,u),n=Math.max(ey(e,l),.001),f=.05,c=1.05*r/n;l[1]<-1e-4&&(f=Math.max(.05,-((e.eye[1]-o)/l[1])),c=Math.min(c,-(e.eye[1]/l[1]))),a(l,f=Math.min(f,c)),a(l,c),i.near=Math.min(i.near,f*n)}return i})(u,a,f),h=`${ef.width}x${ef.height}@${ef.ratio}|${Math.round(ec.tilt/4)}|${Math.round(5*ec.elevation)}|${a.fog}`;if(h!==ef.cellKey){ef.cellKey=h;let e=ef.height*ef.ratio*.5/b(ef.width/ef.height),t=p(14*Math.max(m.near,.5)/e,.02,.4),r=(m.maxX-m.minX)*(m.maxZ-m.minZ)/(t*t);r>2e5&&(t*=Math.sqrt(r/2e5)),ef.cell=t}let s=((3===(e=String(a.color||"#ffffff").replace("#","").trim()).length||4===e.length)&&(e=e.slice(0,3).split("").map(e=>e+e).join("")),Number.isNaN(r=parseInt(e.slice(0,6),16))?[1,1,1]:[(r>>16&255)/255,(r>>8&255)/255,(255&r)/255]),d=1.7*ec.elevation*ec.rise,v=eT(m,ef.cell),y=ew(u,a),E=a.markers>=0?eT(m,1.25):null,F=(ec.hit&&a.mouseInteraction?ec.presence:0)*(.35+.5*a.mouseStrength),T=a.depthOfField*ef.height*.016,M=x(ec.intro/.35),A=ec.hit?ec.hit.x:0,D=ec.hit?ec.hit.z:0;if(W.fill(0),el.forEach((e,t)=>{W.set([e.x,e.z,4.2*e.age,Math.exp(-(1.1*e.age))*x(e.age/.08)],4*t)}),i.bindVertexArray(k),w){let e=v.columns+7,t=v.rows+7;Z.texture&&e<=Z.width&&t<=Z.height||(Z.texture&&i.deleteTexture(Z.texture),Z.heights&&i.deleteTexture(Z.heights),Z.width=Math.max(e,Math.ceil(1.25*Z.width),64),Z.height=Math.max(t,Math.ceil(1.25*Z.height),64),Z.texture=O(Z.width,Z.height,i.RGBA16F,i.CLAMP_TO_EDGE),Z.heights=O(Z.width,Z.height,i.R32F,i.CLAMP_TO_EDGE),i.bindTexture(i.TEXTURE_2D,Z.heights),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.NEAREST),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MAG_FILTER,i.NEAREST),i.bindFramebuffer(i.FRAMEBUFFER,Z.framebuffer),i.framebufferTexture2D(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,Z.texture,0),i.framebufferTexture2D(i.FRAMEBUFFER,i.COLOR_ATTACHMENT1,i.TEXTURE_2D,Z.heights,0),i.drawBuffers([i.COLOR_ATTACHMENT0,i.COLOR_ATTACHMENT1])),i.bindFramebuffer(i.FRAMEBUFFER,Z.framebuffer),i.viewport(0,0,e,t),i.useProgram(w.program);let r=w.uniforms;j(0,G?G[q].texture:V),i.uniform1i(r.uSculpt,0),i.uniform1f(r.uSculptOn,+!!G),i.uniform1f(r.uFrequency,.45/ec.scale),i.uniform2f(r.uMorph,.37*ec.morph,.23*ec.morph),i.uniform4fv(r.uPulses,W),i.uniform2i(r.uBase,v.k0-2+v.camX,v.m0-2+v.camZ),i.uniform1f(r.uCell,v.cell),i.uniform1f(r.uDetail,a.detail),i.disable(i.DEPTH_TEST),i.disable(i.BLEND),i.drawArrays(i.TRIANGLES,0,3)}let _=(e,t,r,l)=>{i.viewport(0,0,t,r),i.useProgram(g.program);let n=g.uniforms;if(j(0,w?Z.texture:V),i.uniform1i(n.uField,0),j(1,w?Z.heights:V),i.uniform1i(n.uHeightField,1),i.uniform1f(n.uFrequency,.45/ec.scale),i.uniform2f(n.uMorph,.37*ec.morph,.23*ec.morph),i.uniform4fv(n.uPulses,W),i.uniform2i(n.uOrigin,v.k0,v.m0),i.uniform2i(n.uCamCell,v.camX,v.camZ),i.uniform2f(n.uCamFrac,v.fracX,v.fracZ),i.uniform1f(n.uCell,v.cell),i.uniform1i(n.uStride,l),i.uniform1f(n.uHeight,d),i.uniform3fv(n.uEye,u.eye),i.uniform3fv(n.uForward,u.f),i.uniform3fv(n.uNear,y),i.uniform1f(n.uRefDepth,u.distance),i.uniformMatrix4fv(n.uViewProj,!1,K),i.uniform1f(n.uDetail,a.detail),i.uniform1f(n.uLines,a.lineCount),i.uniform1f(n.uLineWidth,a.lineWidth*e),i.uniform1f(n.uMajor,+!!a.majorLines),i.uniform3fv(n.uColor,s),i.uniform1f(n.uBrightness,a.brightness),i.uniform2f(n.uFade,c,f),i.uniform3f(n.uFocus,ec.focus,T*e,.03*ef.height*e),i.uniform4f(n.uHeat,A,D,.9*a.mouseRadius,F),i.uniform4f(n.uLamp,A,ec.hit?ec.hit.y+1.4:0,D,F),i.uniform4f(n.uTrace,ec.level,ec.trace,A,D),i.uniform3fv(n.uSun,o),i.uniform1f(n.uReveal,M),i.uniform1f(n.uLightMode,+!!a.lightMode),i.uniform1f(n.uOpacity,a.opacity),i.uniform4fv(n.uGlitch,Q),i.uniform1f(n.uGlitchSeed,Y.seed),i.uniform1f(n.uPixel,e),i.enable(i.DEPTH_TEST),i.depthFunc(i.LESS),i.disable(i.BLEND),i.clearColor(0,0,0,0),i.clearDepth(1),i.clear(i.COLOR_BUFFER_BIT|i.DEPTH_BUFFER_BIT),i.drawArraysInstanced(i.TRIANGLE_STRIP,0,2*(Math.ceil(v.columns/l)+1),Math.ceil(v.rows/l)),E){i.useProgram(L.program);let o=L.uniforms;j(2,G?G[q].texture:V),i.uniform1i(o.uSculpt,2),i.uniform1f(o.uSculptOn,+!!G),i.uniform1f(o.uFrequency,.45/ec.scale),i.uniform2f(o.uMorph,.37*ec.morph,.23*ec.morph),i.uniform4fv(o.uPulses,W),i.uniform3fv(o.uEye,u.eye),i.uniform3fv(o.uForward,u.f),i.uniform3fv(o.uNear,y),i.uniform2i(o.uOrigin,E.k0,E.m0),i.uniform2i(o.uCamCell,E.camX,E.camZ),i.uniform2f(o.uCamFrac,E.fracX,E.fracZ),i.uniform1f(o.uSpacing,E.cell),i.uniform1i(o.uColumns,E.columns+1),i.uniform1f(o.uHeight,d),i.uniformMatrix4fv(o.uViewProj,!1,K),i.uniform2f(o.uView,t,r),i.uniform1f(o.uSize,4*e),i.uniform1f(o.uRefDepth,u.distance),i.uniform4f(o.uHeat,A,D,1.2*a.mouseRadius,F),i.uniform1f(o.uTime,ec.clock),i.uniform4fv(o.uGlitch,Q),i.uniform1f(o.uPixel,e),i.uniform3fv(o.uColor,s),i.uniform2f(o.uFade,c,f),i.uniform1f(o.uReveal,M),i.uniform1f(o.uBrightness,a.brightness),i.uniform1f(o.uLightMode,+!!a.lightMode),i.uniform1f(o.uOpacity,a.opacity),i.uniform1f(o.uStyle,a.markers),i.depthFunc(i.LEQUAL),i.depthMask(!1),i.enable(i.BLEND),i.blendFunc(i.ONE,i.ONE_MINUS_SRC_ALPHA),i.drawArraysInstanced(i.TRIANGLE_STRIP,0,4,(E.columns+1)*(E.rows+1)),i.disable(i.BLEND),i.depthMask(!0)}i.disable(i.DEPTH_TEST)},P=a.glow>.001;if(P){let e=Math.max(1,Math.round(ef.width/2)),t=Math.max(1,Math.round(ef.height/2));U(I,e,t,!0),X.forEach((e,t)=>{let r=Math.max(1,Math.round(ef.width/2**(t+2))),o=Math.max(1,Math.round(ef.height/2**(t+2)));U(e[0],r,o,!1),U(e[1],r,o,!1)}),i.bindFramebuffer(i.FRAMEBUFFER,I.framebuffer),_(.5,e,t,2);let r=I;X.forEach(([e,t])=>{i.bindFramebuffer(i.FRAMEBUFFER,e.framebuffer),i.viewport(0,0,e.width,e.height),i.useProgram(R.program),j(0,r.texture),i.uniform1i(R.uniforms.uSource,0),i.uniform2f(R.uniforms.uTarget,e.width,e.height),i.uniform2f(R.uniforms.uTexel,1/r.width,1/r.height),i.drawArrays(i.TRIANGLES,0,3),i.useProgram(S.program),i.uniform1i(S.uniforms.uSource,0),i.uniform2f(S.uniforms.uTarget,t.width,t.height),i.bindFramebuffer(i.FRAMEBUFFER,t.framebuffer),j(0,e.texture),i.uniform2f(S.uniforms.uStep,1/e.width,0),i.drawArrays(i.TRIANGLES,0,3),i.bindFramebuffer(i.FRAMEBUFFER,e.framebuffer),j(0,t.texture),i.uniform2f(S.uniforms.uStep,0,1/t.height),i.drawArrays(i.TRIANGLES,0,3),r=e})}if(i.bindFramebuffer(i.FRAMEBUFFER,null),_(ef.ratio,t.width,t.height,1),P){i.viewport(0,0,t.width,t.height),i.useProgram(C.program);let e=C.uniforms;X.forEach(([t],r)=>{j(r,t.texture),i.uniform1i(e[`uBloom${r}`],r)}),i.uniform2f(e.uView,t.width,t.height),i.uniform1f(e.uGlow,a.glow*M),i.uniform1f(e.uLightMode,+!!a.lightMode),i.enable(i.BLEND),a.lightMode?i.blendFunc(i.ONE,i.ONE_MINUS_SRC_ALPHA):i.blendFunc(i.ONE,i.ONE),i.drawArrays(i.TRIANGLES,0,3),i.disable(i.BLEND)}for(let e=4;e>=0;e--)j(e,null)},eM=eu.current.dpr,eR=()=>{let r=eu.current;eM=r.dpr,ef.width=Math.max(1,e.clientWidth),ef.height=Math.max(1,e.clientHeight),ef.ratio=Math.min(r.dpr||window.devicePixelRatio||1,2),t.width=Math.max(1,Math.round(ef.width*ef.ratio)),t.height=Math.max(1,Math.round(ef.height*ef.ratio)),eb(),eC()},eS=e=>{if(em=0,!es||document.hidden)return;if(!ev){if(i.isContextLost())return;if(!D()){em=requestAnimationFrame(eS);return}if(!P())return void eO();!M&&G&&(G.forEach(e=>{i.deleteTexture(e.texture),i.deleteFramebuffer(e.framebuffer)}),G=null),ev=!0,eb()}let t=eu.current;t.dpr!==eM&&eR();let r=eh?p((e-eh)/1e3,0,.05):1/60;eh=e,!t.intro||$?ec.intro=1:ec.intro<1&&(ec.intro=Math.min(1,ec.intro+r/2.8)),ec.rise=x(ec.intro);let o=$?1:1-Math.exp(-r/.4);ec.tilt+=(t.tilt-ec.tilt)*o,ec.elevation+=(t.elevation-ec.elevation)*o,ec.scale=t.scale,ec.clock+=r;let a=$?0:t.glitch;if(a>0)if(ec.clock>=Y.next&&ec.clock>=Y.until&&(Y.until=ec.clock+.1+.22*ea()*(.5+a),Y.next=Y.until+(9-7.4*a)*(.45+1.1*ea()),Y.roll=0),ec.clock<Y.until){if(ec.clock>=Y.roll){Q.fill(0);let e=1+Math.floor(3*ea());for(let t=0;t<e;t++){let e=3+ea()*ea()*ef.height*.14,r=ea()*ef.height,o=(ea()-.5)*2*(10+46*a);Q.set([r,r+e,o,1+3*ea()*a],4*t)}Y.seed=ea(),Y.roll=ec.clock+.04+.05*ea()}}else Q.fill(0);else Q.fill(0);$||(ec.travelX+=t.direction[0]*t.speed*.8*r,ec.travelZ+=t.direction[1]*t.speed*.8*r,ec.morph+=.12*t.morph*r);let u=en.inside&&t.mouseInteraction;ec.presence+=(!!u-ec.presence)*(1-Math.exp(-r/(u?.18:.45)));let l=en.x/ef.width*2-1,n=1-en.y/ef.height*2,f=$||!u?0:t.parallax,c=l*f*.09,m=-n*f*.045;ec.yawVelocity+=(38*(c-ec.yaw)-11*ec.yawVelocity)*r,ec.pitchVelocity+=(38*(m-ec.pitch)-11*ec.pitchVelocity)*r,ec.yaw+=ec.yawVelocity*r,ec.pitch+=ec.pitchVelocity*r;let h=ex();u?(ec.hit=eF(h,t,l,n),ec.hit&&ec.brushFrom&&Math.hypot(ec.hit.x-ec.brushFrom.x,ec.hit.z-ec.brushFrom.z)>3*t.mouseRadius&&(ec.brushFrom=null)):ec.presence<.002&&(ec.hit=null,ec.brushFrom=null);let s=ec.hit&&t.mouseInteraction&&"trace"===t.hoverEffect?ec.presence:0;if(ec.hit){var d,v;let e,o,i=.45/ec.scale,a=E(ec.hit.x,ec.hit.z,i,.37*ec.morph,.23*ec.morph)+.1*t.detail*(d=ec.hit.x,v=ec.hit.z,.6*y(e=d*i*5+13.1,o=v*i*5+4.7)+.3*y(1.6*e-1.2*o+2.3,1.2*e+1.6*o+6.1));ec.level=ec.trace<.01?a:ec.level+(a-ec.level)*(1-Math.exp(-r/.09))}ec.trace+=(s-ec.trace)*(1-Math.exp(-r/.2));let g=ec.hit&&t.depthOfField>0?ec.hit.depth:h.distance;ec.focus+=(g-ec.focus)*(1-Math.exp(-r/.35));for(let e=el.length-1;e>=0;e--)el[e].age+=r,el[e].age>4&&el.splice(e,1);let w=((e,t)=>{if(!G||!M)return!1;let r=e.mouseInteraction&&"lift"===e.hoverEffect&&ec.presence>.001?ec.hit:null,o=ec.burst;if(!r&&!o&&ec.sculptLife<=0)return!1;let a=ec.brushFrom||r,u=G[q],l=G[1-q];i.bindFramebuffer(i.FRAMEBUFFER,l.framebuffer),i.viewport(0,0,256,256),i.useProgram(M.program);let n=M.uniforms;if(j(0,u.texture),i.uniform1i(n.uPrevious,0),r&&a?i.uniform4f(n.uSegment,a.x,a.z,r.x,r.z):i.uniform4f(n.uSegment,0,0,0,0),i.uniform4f(n.uBrush,1.1*e.mouseRadius,.9*e.mouseStrength,1-Math.exp(-(7*t)),r?ec.presence:0),o){let r=x(o.age/.7);o.age+=t;let a=(x(o.age/.7)-r)*.9*Math.max(e.mouseStrength,.3);i.uniform4f(n.uBurst,o.x,o.z,1.6*e.mouseRadius,a),o.age>=.7&&(ec.burst=null)}else i.uniform4f(n.uBurst,0,0,1,0);let f=.25+3*e.trail*e.trail;return i.uniform2f(n.uDecay,Math.exp(-t/f),Math.exp(-t/.7)),i.disable(i.BLEND),i.drawArrays(i.TRIANGLES,0,3),q=1-q,ec.brushFrom=r?{x:r.x,z:r.z}:null,r||o?ec.sculptLife=6*f:ec.sculptLife-=t,!0})(t,r);eb();let F=Math.abs(t.tilt-ec.tilt)>.01||Math.abs(t.elevation-ec.elevation)>1e-4||Math.abs(ec.yaw-c)>1e-4||Math.abs(ec.pitch-m)>1e-4||Math.abs(ec.yawVelocity)>1e-4||Math.abs(ec.pitchVelocity)>1e-4||Math.abs(g-ec.focus)>.001||Math.abs(s-ec.trace)>.001;(ed=!$&&(0!==t.speed||0!==t.morph||t.glitch>0||t.markers>=0)||ec.intro<1||el.length>0||w||F||ec.presence>.001&&ec.presence<.999?0:ed+r)<.5&&(em=requestAnimationFrame(eS))};function eC(){ed=0,em||!es||document.hidden||(eh=0,em=requestAnimationFrame(eS))}let eL=t=>{let r=e.getBoundingClientRect(),o=t.clientX-r.left,i=t.clientY-r.top;return{x:o,y:i,inside:o>=0&&i>=0&&o<=r.width&&i<=r.height}},eA=e=>{let{x:t,y:r,inside:o}=eL(e),i=en.inside;en.inside=o,o&&(en.x=t,en.y=r),(o||i)&&eC()},eD=e=>{let t=eu.current,{x:r,y:o,inside:i}=eL(e);if(!i||(en.x=r,en.y=o,en.inside=!0,eC(),t.glitch>0&&!$&&(Y.until=ec.clock+.16,Y.roll=0),!t.mouseInteraction||"pulse"!==t.clickEffect&&"peak"!==t.clickEffect))return;let a=eF(ex(),t,r/ef.width*2-1,1-o/ef.height*2);a&&("peak"===t.clickEffect&&G?ec.burst={x:a.x,z:a.z,age:0}:"pulse"===t.clickEffect&&(el.length>=4&&el.shift(),el.push({x:a.x,z:a.z,age:0})))},e_=e=>{"touch"===e.pointerType&&(en.inside=!1,eC())},eP=()=>{en.inside=!1,eC()},eB=()=>eC(),eN=new ResizeObserver(eR);eN.observe(e);let ek=new IntersectionObserver(e=>{(es=e.some(e=>e.isIntersecting))&&eC()});ek.observe(e),window.addEventListener("pointermove",eA,{passive:!0}),window.addEventListener("pointerdown",eD,{passive:!0}),window.addEventListener("pointerup",e_,{passive:!0}),window.addEventListener("pointercancel",e_,{passive:!0}),document.documentElement.addEventListener("pointerleave",eP),document.addEventListener("visibilitychange",eB);let ez=()=>{if(!i.isContextLost()){if(!ev&&!D())return void requestAnimationFrame(ez);A().forEach(e=>i.deleteProgram(e.program))}},eO=()=>{ep||(ep=!0,cancelAnimationFrame(em),et.current=null,eN.disconnect(),ek.disconnect(),window.removeEventListener("pointermove",eA),window.removeEventListener("pointerdown",eD),window.removeEventListener("pointerup",e_),window.removeEventListener("pointercancel",e_),document.documentElement.removeEventListener("pointerleave",eP),document.removeEventListener("visibilitychange",eB),t.removeEventListener("webglcontextlost",B),t.removeEventListener("webglcontextrestored",N),[I,...X.flat()].forEach(e=>{e.texture&&i.deleteTexture(e.texture),e.depth&&i.deleteRenderbuffer(e.depth),i.deleteFramebuffer(e.framebuffer)}),G?.forEach(e=>{i.deleteTexture(e.texture),i.deleteFramebuffer(e.framebuffer)}),i.deleteTexture(V),i.deleteVertexArray(k),Z.texture&&i.deleteTexture(Z.texture),Z.heights&&i.deleteTexture(Z.heights),i.deleteFramebuffer(Z.framebuffer),ez())};return eR(),et.current=eC,()=>{eO();let e=()=>{er.current=0,t.isConnected||i.isContextLost()||i.getExtension("WEBGL_lose_context")?.loseContext()};t.isConnected?er.current=requestAnimationFrame(e):e()}},[eo]),(0,r.useEffect)(()=>{et.current?.()}),(0,t.jsx)("div",{ref:J,className:`topography-container ${Q}`.trim(),style:Y,children:(0,t.jsx)("canvas",{ref:ee,className:"topography-canvas","aria-hidden":"true"})})}])},81105,function(e){e.n(e.i(46858))}]);