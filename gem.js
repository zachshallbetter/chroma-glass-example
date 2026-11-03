const vertexShader = `#version 300 es
in vec3 aPosition;
in vec3 aNormal;
in vec3 aShadeNormal;
in vec3 aBary;
in vec3 aColor;
in vec3 aCellCenter;
in vec3 aCellV0;
in vec3 aCellV1;
in vec3 aCellV2;
in vec3 aCellV3;
in float aFaceId;
in float aFacetId;
in float aBevel;
in float aInterior;
uniform float uExplode;
uniform float uCellGap;
uniform float uMorph;
uniform float uHover;
uniform float uTime;
uniform mat4 uProjection;
uniform mat4 uModel;
uniform mat4 uView;
out vec3 vNormal;
out vec3 vShadeNormal;
out vec3 vBary;
out vec3 vColor;
out vec3 vWorld;
out vec3 vObjectPosition;
out vec3 vObjectNormal;
flat out vec3 vCellV0;
flat out vec3 vCellV1;
flat out vec3 vCellV2;
flat out vec3 vCellV3;
flat out int vFaceId;
flat out int vFacetId;
flat out float vBevel;
flat out float vInterior;
void main() {
  vec3 radial = length(aPosition) > 0.0001 ? normalize(aPosition) : vec3(0.0);
  vec3 explodeDirection = length(aCellCenter) > 0.0001 ? normalize(aCellCenter) : vec3(0.0);
  vec3 objectPosition = mix(aPosition, radial, uMorph);
  objectPosition += explodeDirection * (uExplode + uCellGap);
  objectPosition.y += sin(uTime * 2.0) * uHover;
  vec3 cellV0=mix(aCellV0,length(aCellV0)>0.0001?normalize(aCellV0):vec3(0.0),uMorph)+explodeDirection*(uExplode+uCellGap);
  vec3 cellV1=mix(aCellV1,length(aCellV1)>0.0001?normalize(aCellV1):vec3(0.0),uMorph)+explodeDirection*(uExplode+uCellGap);
  vec3 cellV2=mix(aCellV2,length(aCellV2)>0.0001?normalize(aCellV2):vec3(0.0),uMorph)+explodeDirection*(uExplode+uCellGap);
  vec3 cellV3=mix(aCellV3,length(aCellV3)>0.0001?normalize(aCellV3):vec3(0.0),uMorph)+explodeDirection*(uExplode+uCellGap);
  float hoverOffset=sin(uTime*2.0)*uHover;
  cellV0.y+=hoverOffset;cellV1.y+=hoverOffset;cellV2.y+=hoverOffset;cellV3.y+=hoverOffset;
  vec3 radialNormal = length(aPosition) > 0.0001 ? radial : aNormal;
  vec3 objectNormal = normalize(mix(aNormal, radialNormal, uMorph));
  vec4 world = uModel * vec4(objectPosition, 1.0);
  vWorld = world.xyz;
  vObjectPosition = objectPosition;
  vObjectNormal = objectNormal;
  vCellV0=cellV0;vCellV1=cellV1;vCellV2=cellV2;vCellV3=cellV3;
  vNormal = mat3(uModel) * objectNormal;
  vShadeNormal = mat3(uModel) * aShadeNormal;
  vBary = aBary;
  vColor = aColor;
  vFaceId = int(aFaceId + 0.5);
  vFacetId = int(aFacetId + 0.5);
  vBevel = aBevel;
  vInterior = aInterior;
  gl_Position = uProjection * uView * world;
}`;

const fragmentShader = `#version 300 es
precision highp float;
in vec3 vNormal;
in vec3 vShadeNormal;
in vec3 vBary;
in vec3 vColor;
in vec3 vWorld;
in vec3 vObjectPosition;
in vec3 vObjectNormal;
flat in vec3 vCellV0;
flat in vec3 vCellV1;
flat in vec3 vCellV2;
flat in vec3 vCellV3;
uniform mat4 uModel;
uniform sampler2D uEnvironment;
uniform vec3 uCamera;
uniform vec3 uCameraObject;
uniform vec3 uLightA;
uniform vec3 uLightB;
uniform vec3 uLightC;
uniform vec3 uLightColorA;
uniform vec3 uLightColorB;
uniform vec3 uLightColorC;
uniform vec3 uPanelCenterA;
uniform vec3 uPanelCenterB;
uniform vec3 uPanelCenterC;
uniform vec3 uPanelNormalA;
uniform vec3 uPanelNormalB;
uniform vec3 uPanelNormalC;
uniform vec3 uPanelAxisUA;
uniform vec3 uPanelAxisUB;
uniform vec3 uPanelAxisUC;
uniform vec3 uPanelAxisVA;
uniform vec3 uPanelAxisVB;
uniform vec3 uPanelAxisVC;
uniform vec2 uPanelSizeA;
uniform vec2 uPanelSizeB;
uniform vec2 uPanelSizeC;
uniform float uLightPowerA;
uniform float uLightPowerB;
uniform float uLightPowerC;
uniform float uEnvironmentIntensity;
uniform float uSurface;
uniform float uRoughness;
uniform float uEdge;
uniform float uDispersion;
uniform float uReflection;
uniform float uSaturation;
uniform float uThickness;
uniform float uDensity;
uniform float uOptical;
uniform float uExplode;
uniform float uMorph;
uniform float uTetraTrace;
uniform float uCellRender;
uniform float uCellReveal;
uniform float uFaceDispersion[7];
uniform float uFaceReflection[7];
uniform float uFaceThickness[7];
flat in int vFaceId;
flat in int vFacetId;
flat in float vBevel;
flat in float vInterior;
out vec4 outColor;
vec2 environmentUv(vec3 direction){
  direction=normalize(direction);
  return vec2(atan(direction.z,direction.x)*0.159154943+0.5,asin(clamp(direction.y,-1.0,1.0))*0.318309886+0.5);
}
float panelHit(vec3 ray, vec3 origin, vec3 center, vec3 normal, vec3 axisU, vec3 axisV, vec2 size) {
  float denominator=dot(ray,normal);
  if(abs(denominator)<0.0001)return 0.0;
  float distance=dot(center-origin,normal)/denominator;
  if(distance<=0.0)return 0.0;
  vec3 offset=origin+ray*distance-center;
  vec2 local=abs(vec2(dot(offset,axisU),dot(offset,axisV)));
  vec2 edge=1.0-smoothstep(size-vec2(0.12),size+vec2(0.015),local);
  return edge.x*edge.y;
}
vec3 studio(vec3 ray, vec3 origin) {
  vec3 environment=textureLod(uEnvironment,environmentUv(ray),uRoughness*3.5).rgb;
  float cyan = max(pow(max(dot(ray, normalize(vec3(-0.62,0.66,0.42))),0.0),10.0),pow(max(dot(ray, normalize(vec3(-0.62,0.66,-0.42))),0.0),10.0));
  float amber = max(pow(max(dot(ray, normalize(vec3(0.68,0.58,0.44))),0.0),11.0),pow(max(dot(ray, normalize(vec3(0.68,0.58,-0.44))),0.0),11.0));
  float blue = max(pow(max(dot(ray, normalize(vec3(-0.88,-0.22,0.42))),0.0),13.0),pow(max(dot(ray, normalize(vec3(-0.88,-0.22,-0.42))),0.0),13.0));
  float magenta = max(pow(max(dot(ray, normalize(vec3(0.42,-0.9,0.18))),0.0),18.0),pow(max(dot(ray, normalize(vec3(0.42,-0.9,-0.18))),0.0),18.0));
  float softbox = max(pow(max(dot(ray, normalize(vec3(0.02,0.2,0.98))),0.0),10.0),pow(max(dot(ray, normalize(vec3(0.02,0.2,-0.98))),0.0),10.0));
  float panelA=panelHit(ray,origin,uPanelCenterA,uPanelNormalA,uPanelAxisUA,uPanelAxisVA,uPanelSizeA);
  float panelB=panelHit(ray,origin,uPanelCenterB,uPanelNormalB,uPanelAxisUB,uPanelAxisVB,uPanelSizeB);
  float panelC=panelHit(ray,origin,uPanelCenterC,uPanelNormalC,uPanelAxisUC,uPanelAxisVC,uPanelSizeC);
  return environment*uEnvironmentIntensity + vec3(0.006,0.009,0.018)
       + vec3(0.06,0.72,1.0)*cyan*3.0
       + vec3(1.0,0.34,0.08)*amber*3.0
       + vec3(0.035,0.16,0.92)*blue*2.2
       + vec3(0.78,0.025,0.78)*magenta*0.85
       + vec3(0.72,0.82,0.94)*softbox*1.25
       + uLightColorA*panelA*uLightPowerA*3.2
       + uLightColorB*panelB*uLightPowerB*3.2
       + uLightColorC*panelC*uLightPowerC*2.4;
}
vec3 lightAt(vec3 direction, vec3 tint, vec3 n, vec3 view, float power) {
  vec3 l = normalize(direction);
  float diffuse = max(dot(n, l), 0.0);
  vec3 halfVector = normalize(l + view);
  float alignment = max(dot(n, halfVector), 0.0);
  float gloss = pow(alignment, mix(70.0,12.0,uRoughness));
  float broad = pow(alignment, mix(6.0,2.4,uRoughness));
  return tint * (diffuse * 0.16 * uSurface + gloss * power * 8.0 + broad * power * 1.25 * uSurface);
}
vec3 traceGlass(float ior, out float pathLength) {
  vec3 entryNormal = normalize(vObjectNormal);
  if (!gl_FrontFacing) entryNormal = -entryNormal;
  vec3 incident = normalize(vObjectPosition - uCameraObject);
  vec3 insideRay = refract(incident, entryNormal, 1.0 / ior);
  if (dot(insideRay, insideRay) < 0.0001) insideRay = reflect(incident, entryNormal);
  vec3 p = vObjectPosition;
  float tx = insideRay.x > 0.0001 ? (1.0-p.x)/insideRay.x : insideRay.x < -0.0001 ? (-1.0-p.x)/insideRay.x : 1e20;
  float ty = insideRay.y > 0.0001 ? (1.0-p.y)/insideRay.y : insideRay.y < -0.0001 ? (-1.0-p.y)/insideRay.y : 1e20;
  float tz = insideRay.z > 0.0001 ? (1.0-p.z)/insideRay.z : insideRay.z < -0.0001 ? (-1.0-p.z)/insideRay.z : 1e20;
  float travel = min(tx, min(ty, tz));
  pathLength = travel;
  vec3 exitPoint = p + insideRay * travel;
  vec3 exitNormal = tx <= ty && tx <= tz ? vec3(sign(exitPoint.x),0.0,0.0)
                  : ty <= tz ? vec3(0.0,sign(exitPoint.y),0.0)
                  : vec3(0.0,0.0,sign(exitPoint.z));
  vec3 outgoing = refract(insideRay, -exitNormal, ior);
  if (dot(outgoing, outgoing) < 0.0001) outgoing = reflect(insideRay, -exitNormal);
  return normalize(mat3(uModel) * outgoing);
}
float tetraExit(vec3 origin,vec3 direction,vec3 a,vec3 b,vec3 c,vec3 center,out vec3 normal){
  normal=normalize(cross(b-a,c-a));
  if(dot(normal,(a+b+c)/3.0-center)<0.0)normal=-normal;
  float denominator=dot(direction,normal);
  if(denominator<=0.0001)return 1e20;
  float distance=dot(a-origin,normal)/denominator;
  return distance>0.0001?distance:1e20;
}
vec3 traceTetraGlass(float ior,out float pathLength){
  vec3 center=(vCellV0+vCellV1+vCellV2+vCellV3)*0.25;
  vec3 entryNormal=normalize(vObjectNormal);
  if(!gl_FrontFacing)entryNormal=-entryNormal;
  vec3 incident=normalize(vObjectPosition-uCameraObject);
  vec3 insideRay=refract(incident,entryNormal,1.0/ior);
  if(dot(insideRay,insideRay)<0.0001)insideRay=reflect(incident,entryNormal);
  vec3 n0,n1,n2,n3;
  float t0=tetraExit(vObjectPosition,insideRay,vCellV1,vCellV2,vCellV3,center,n0);
  float t1=tetraExit(vObjectPosition,insideRay,vCellV0,vCellV2,vCellV3,center,n1);
  float t2=tetraExit(vObjectPosition,insideRay,vCellV0,vCellV1,vCellV3,center,n2);
  float t3=tetraExit(vObjectPosition,insideRay,vCellV0,vCellV1,vCellV2,center,n3);
  float travel=t0;vec3 exitNormal=n0;
  if(t1<travel){travel=t1;exitNormal=n1;}
  if(t2<travel){travel=t2;exitNormal=n2;}
  if(t3<travel){travel=t3;exitNormal=n3;}
  if(travel>1e19){travel=0.0;exitNormal=-entryNormal;}
  pathLength=travel;
  vec3 outgoing=refract(insideRay,-exitNormal,ior);
  if(dot(outgoing,outgoing)<0.0001)outgoing=reflect(insideRay,-exitNormal);
  return normalize(mat3(uModel)*outgoing);
}
vec3 traceVolume(float ior,out float pathLength){
  if(uTetraTrace>0.5)return traceTetraGlass(ior,pathLength);
  return traceGlass(ior,pathLength);
}
void main() {
  int face = clamp(vFaceId, 0, 6);
  float faceDispersion = uDispersion * uFaceDispersion[face];
  float faceReflection = clamp(uReflection * uFaceReflection[face], 0.0, 1.0);
  float faceThickness = uThickness * uFaceThickness[face] * clamp(1.0 - max(uMorph, uExplode), 0.0, 1.0);
  vec3 geometricNormal = normalize(vNormal);
  if (!gl_FrontFacing) geometricNormal = -geometricNormal;
  vec3 n = geometricNormal;
  vec3 view = normalize(uCamera - vWorld);
  float facing = max(dot(geometricNormal, view), 0.0);
  float fresnel = 0.034 + 0.966 * pow(1.0 - facing, 5.0);
  vec3 light = lightAt(uLightA, uLightColorA, n, view, uLightPowerA)
             + lightAt(uLightB, uLightColorB, n, view, uLightPowerB)
             + lightAt(uLightC, uLightColorC, n, view, uLightPowerC);
  float iorR = 1.45 - 0.055 * faceDispersion;
  float iorG = 1.45;
  float iorB = 1.45 + 0.055 * faceDispersion;
  float pathR, pathG, pathB;
  vec3 rayR = normalize(mix(refract(-view,geometricNormal,1.0/iorR),traceVolume(iorR,pathR),faceThickness));
  vec3 rayG = normalize(mix(refract(-view,geometricNormal,1.0/iorG),traceVolume(iorG,pathG),faceThickness));
  vec3 rayB = normalize(mix(refract(-view,geometricNormal,1.0/iorB),traceVolume(iorB,pathB),faceThickness));
  vec3 splitTransmission = vec3(studio(rayR,vWorld).r, studio(rayG,vWorld).g, studio(rayB,vWorld).b);
  vec3 transmitted = mix(vec3(0.006,0.01,0.022),vColor,0.68);
  transmitted = mix(transmitted,splitTransmission*0.82,0.2+min(abs(faceDispersion)*0.12,0.18));
  vec3 absorption = vec3(0.16) + (vec3(1.0) - clamp(vColor,0.0,1.0)) * 0.28;
  float opticalPath = max((pathR + pathG + pathB) / 3.0, 1.5);
  vec3 reflectionRay=reflect(-view,n);
  vec3 reflected = studio(reflectionRay,vWorld) * 1.45 + light * 0.8 + vec3(0.008,0.012,0.022);
  float reflectionMix = clamp(0.15 + fresnel * 0.68 + faceReflection * 0.15 + uOptical * 0.04, 0.0, 0.82);
  vec3 glass = mix(transmitted, reflected, reflectionMix);
  glass *= exp(-absorption * opticalPath * faceThickness * uDensity);
  float rim = pow(1.0 - facing, 3.8);
  glass += studio(reflectionRay,vWorld) * rim * 0.4;
  float dispersion = (1.0 - facing) * (0.12 + abs(n.x) * 0.15) * faceDispersion;
  glass.r += dispersion * 0.52;
  glass.b += dispersion * 0.9;
  float pin = pow(max(dot(n, normalize(uLightA + view)),0.0), 120.0);
  glass += pin * vec3(0.7,0.95,1.0) * 0.45;
  float bevelBand = vBevel;
  glass += studio(reflectionRay,vWorld) * bevelBand * (0.52 + fresnel * 0.8) * uEdge;
  vec3 edgeTint = mix(vec3(0.08,0.72,1.0),vec3(1.0,0.34,0.08),smoothstep(-0.35,0.8,vObjectPosition.x-vObjectPosition.z));
  glass += edgeTint * bevelBand * (0.08 + fresnel * 0.3) * uEdge;
  float specA = pow(max(dot(reflectionRay, normalize(uLightA)), 0.0), 8.0);
  float specB = pow(max(dot(reflectionRay, normalize(uLightB)), 0.0), 8.0);
  float specC = pow(max(dot(reflectionRay, normalize(uLightC)), 0.0), 12.0);
  vec3 facetSpecular = uLightColorA * specA * uLightPowerA
                     + uLightColorB * specB * uLightPowerB
                     + uLightColorC * specC * uLightPowerC
                     + vec3(0.8, 0.9, 1.0) * pow(max(dot(reflectionRay, normalize(vec3(0.0, 0.8, 0.6))), 0.0), 12.0) * 1.1;
  glass += facetSpecular * (1.9 + fresnel * 2.8);
  float stripGlint=max(pow(max(dot(reflectionRay,normalize(vec3(-0.48,0.7,0.52))),0.0),36.0),pow(max(dot(reflectionRay,normalize(vec3(0.5,0.68,0.54))),0.0),36.0));
  glass+=vec3(0.78,0.9,1.0)*stripGlint*2.2;
  glass *= 1.12;
  float surfaceAlpha = vFaceId == 6 ? uOptical * 0.78 : gl_FrontFacing ? 0.96 : 0.54;
  vec3 mapped = glass / (vec3(1.0) + max(glass,vec3(0.0)) * 0.52);
  vec3 logoColor = vColor;
  vec3 opticalColor = pow(max(mapped * 0.94,0.0), vec3(1.08));
  float opticalLuminance = dot(opticalColor, vec3(0.2126, 0.7152, 0.0722));
  opticalColor = clamp(mix(vec3(opticalLuminance), opticalColor, uSaturation), 0.0, 1.0);
  opticalColor = mix(opticalColor,logoColor,0.14+min(opticalPath*0.04,0.08));
  float outputAlpha = vFaceId == 6 ? surfaceAlpha + bevelBand * uOptical * 0.08 : mix(1.0,surfaceAlpha + bevelBand * 0.1,uOptical);
  outputAlpha *= uCellRender > 0.5 ? uCellReveal * mix(1.0,0.56,vInterior) : 1.0 - uCellReveal;
  vec3 logoReflection=studio(reflectionRay,vWorld);
  vec3 logoPolish=logoReflection*(0.06+rim*0.24+bevelBand*0.36)+vec3(0.72,0.9,1.0)*pin*0.2;
  outColor = vec4(clamp(mix(logoColor+logoPolish,opticalColor,uOptical),0.0,1.0),outputAlpha);
}`;

const canvas = document.querySelector('#gem');
const shadowCanvas = document.querySelector('#cast-shadow');
const shadowContext = shadowCanvas.getContext('2d');
const reflectionCanvas=document.createElement('canvas');
const reflectionContext=reflectionCanvas.getContext('2d');
const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
const query = new URLSearchParams(location.search);
const setting = (name, fallback, min, max) => {
  const value = Number(query.get(name));
  return query.has(name) && Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback;
};
const defaultCamera={yaw:-Math.PI/4,pitch:Math.atan(1/Math.sqrt(2))};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const makePanel=(center,size)=>{const normal=normalize(center.map(value=>-value)),axisU=normalize(cross([0,1,0],normal)),axisV=normalize(cross(normal,axisU));return {center,normal,axisU,axisV,size};};
const config = {
  yaw: defaultCamera.yaw,
  pitch: defaultCamera.pitch,
  distance: 8.5,
  viewSize: 2.08,
  dispersion: setting('dispersion', -0.5, -3, 3),
  reflection: setting('reflection', 0.42, 0, 1),
  saturation: setting('saturation', 3.2, 0.6, 4),
  thickness: setting('thickness', 0.82, 0, 1),
  roughness: setting('roughness', 0.06, 0.02, 0.8),
  edge: setting('edge', 0.58, 0, 2),
  density: setting('density', 0.56, 0, 3),
  explode: setting('explode', 0, 0, 1.5),
  morph: setting('morph', 0, 0, 1),
  hover: setting('hover', 0, 0, 0.15),
  optical: query.has('optical') ? setting('optical', 0, 0, 1) : null,
  faceReplacement: setting('faceReplacement', 1, 0, 1) > 0.5,
  environment: setting('environment',0.62,0,3),
};
const lighting={
  cyan:{direction:[-2.5,2.8,3.5],color:[0.25,0.82,1.0],power:setting('cyan',1.6,0,3),panel:makePanel([-1.4,1.3,3.2],[1.45,1.9])},
  amber:{direction:[2.8,2.2,3.2],color:[1.0,0.43,0.12],power:setting('amber',1.55,0,3),panel:makePanel([1.4,1.4,3.2],[1.45,1.9])},
  violet:{direction:[-1.8,-2.4,3.0],color:[0.58,0.12,0.72],power:setting('violet',0.45,0,3),panel:makePanel([-1.3,-1.6,3.3],[1.5,1.8])},
};
function createEnvironmentTexture(){
  const source=document.createElement('canvas');source.width=768;source.height=384;
  const context=source.getContext('2d');
  const background=context.createLinearGradient(0,0,0,source.height);
  background.addColorStop(0,'#091522');background.addColorStop(0.42,'#040812');background.addColorStop(1,'#010207');
  context.fillStyle=background;context.fillRect(0,0,source.width,source.height);
  context.globalCompositeOperation='screen';
  const glow=(x,y,radius,color)=>{const gradient=context.createRadialGradient(x,y,0,x,y,radius);gradient.addColorStop(0,color);gradient.addColorStop(1,'rgba(0,0,0,0)');context.fillStyle=gradient;context.fillRect(x-radius,y-radius,radius*2,radius*2);};
  glow(112,152,168,'rgba(0,164,255,0.48)');
  glow(650,136,170,'rgba(255,92,22,0.44)');
  glow(370,34,132,'rgba(196,229,255,0.22)');
  glow(420,331,134,'rgba(159,25,255,0.26)');
  glow(175,301,104,'rgba(19,57,255,0.3)');
  const panel=(x,y,width,height,color,blur=14)=>{context.save();context.shadowColor=color;context.shadowBlur=blur;context.fillStyle=color;context.fillRect(x,y,width,height);context.restore();};
  panel(92,90,34,150,'rgba(119,225,255,0.95)',18);
  panel(116,175,122,25,'rgba(88,211,255,0.82)',15);
  panel(639,82,42,166,'rgba(255,180,99,0.92)',19);
  panel(525,168,152,28,'rgba(237,247,255,0.78)',20);
  panel(285,28,190,19,'rgba(231,246,255,0.72)',13);
  panel(730,155,14,106,'rgba(255,231,197,0.88)',10);
  panel(221,268,123,13,'rgba(41,177,255,0.74)',12);
  panel(457,300,116,12,'rgba(239,72,255,0.65)',11);
  panel(336,174,96,42,'rgba(244,249,255,0.76)',24);
  panel(258,224,211,13,'rgba(183,232,255,0.72)',15);
  panel(352,118,64,10,'rgba(255,255,255,0.76)',12);
  context.globalCompositeOperation='source-over';
  const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
  return texture;
}
config.surface=setting('surface',1,0,2);
config.shadow=setting('shadow',0.48,0,1);
config.floorReflection=setting('floorReflection',0.56,0,1);
config.separation=setting('separation',0.012,0,0.08);

function compile(type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
  return shader;
}
function smoothstep(a,b,x) { const t=Math.max(0,Math.min(1,(x-a)/(b-a))); return t*t*(3-2*t); }
function tetraMesh() {
  const emptyMesh=()=>({positions:[],normals:[],shadeNormals:[],bary:[],colors:[],cellCenters:[],cellVertices:[],faceIds:[],facetIds:[],bevels:[],interiors:[],centers:[]});
  const surface=emptyMesh(),cellsMesh=emptyMesh(),tetrahedra=[];
  let nextFacetId=0;
  const logoPalette={
    cool:{tint:[0.02,0.76,0.96],hue:[0.035,0.27,0.94],shade:[0.18,0.08,0.78]},
    warm:{tint:[1.0,0.63,0.035],hue:[0.96,0.12,0.045],shade:[0.82,0.035,0.45]},
    rearCool:{tint:[0.08,0.48,0.72],hue:[0.04,0.19,0.58],shade:[0.1,0.05,0.42]},
    rearWarm:{tint:[0.72,0.36,0.05],hue:[0.62,0.08,0.04],shade:[0.5,0.025,0.2]},
  };
  const referenceFacets=[
    [0.375002,0.875002,'#432768'],[0.562501,0.906251,'#53266a'],[0.625002,0.750001,'#781f5d'],[0.812502,0.781252,'#972e4c'],[0.937501,0.656251,'#b6383d'],[0.125002,0.750001,'#2f2a6e'],
    [0.312502,0.718751,'#4c2972'],[0.375002,0.625001,'#70307b'],[0.562501,0.656251,'#923258'],[0.687502,0.531251,'#b83b3f'],[0.812502,0.531251,'#d2472a'],[0.875002,0.375001,'#d95126'],
    [0.062501,0.593752,'#2d2e74'],[0.187502,0.468751,'#424a8e'],[0.312502,0.468751,'#75508b'],[0.437501,0.343750,'#826a8b'],[0.562501,0.406251,'#dd692d'],[0.687502,0.281251,'#e89d55'],
    [0.875002,0.250000,'#e47b25'],[0.062501,0.343750,'#3c5e9a'],[0.187502,0.218751,'#397faa'],[0.375002,0.250000,'#389cc1'],[0.437501,0.093750,'#3bb1d0'],[0.625002,0.125001,'#7ecde1'],
  ].map(([x,y,hex])=>({x,y,color:[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)}));
  const logoModel=modelMatrix(defaultCamera.yaw,defaultCamera.pitch);
  const projectedCorners=[];
  for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])projectedCorners.push([logoModel[0]*x+logoModel[4]*y+logoModel[8]*z,logoModel[1]*x+logoModel[5]*y+logoModel[9]*z]);
  const logoBounds={minX:Math.min(...projectedCorners.map(p=>p[0])),maxX:Math.max(...projectedCorners.map(p=>p[0])),minY:Math.min(...projectedCorners.map(p=>p[1])),maxY:Math.max(...projectedCorners.map(p=>p[1]))};
  const logoColorAt=p=>{
    const x=logoModel[0]*p.x+logoModel[4]*p.y+logoModel[8]*p.z,y=logoModel[1]*p.x+logoModel[5]*p.y+logoModel[9]*p.z;
    const sx=(x-logoBounds.minX)/(logoBounds.maxX-logoBounds.minX),sy=(logoBounds.maxY-y)/(logoBounds.maxY-logoBounds.minY);
    return referenceFacets.reduce((best,facet)=>{const d=(facet.x-sx)**2+(facet.y-sy)**2;return d<best.d?{d,color:facet.color}:best;},{d:Infinity,color:referenceFacets[0].color}).color;
  };
  const faceForNormal=n=>Math.abs(n[0])>0.999?(n[0]>0?0:1):Math.abs(n[1])>0.999?(n[1]>0?2:3):Math.abs(n[2])>0.999?(n[2]>0?4:5):6;
  const colorAt=(p,n)=>{
    const face=faceForNormal(n),warm=p.x-p.z>=0;
    const family=face===0?logoPalette.warm:face===4?logoPalette.cool:face===1?logoPalette.rearWarm:face===5?logoPalette.rearCool:warm?logoPalette.warm:logoPalette.cool;
    const palette=face===2?(warm?logoPalette.warm:logoPalette.cool):face===3?(warm?logoPalette.warm:logoPalette.cool):family;
    const band=face===2?'tint':face===3?'shade':p.y>0.45?'tint':p.y< -0.45?'shade':'hue';
    const base=palette[band],facetTone=p.x*0.1+p.y*0.16-p.z*0.08+n[0]*0.1-n[2]*0.08;
    return base.map(channel=>facetTone>0?channel+(1-channel)*facetTone*0.34:channel*(1+facetTone*0.52));
  };
  const faceMap=new Map();
  const addTetra=(tetra)=>{
    tetrahedra.push(tetra);
    [[0,2,1],[0,1,3],[0,3,2],[1,2,3]].forEach((indices)=>{
      const points=indices.map(i=>tetra[i]);
      const key=points.map(p=>p.id).sort().join('|');
      if(!faceMap.has(key))faceMap.set(key,points);
      else faceMap.delete(key);
    });
  };
  const addTriangle=(a,b,c,target=surface,cellCenter={x:0,y:0,z:0},cellVertices=null,isBevel=false,isInterior=false)=>{
    let points=[a,b,c];
    const ab=[b.x-a.x,b.y-a.y,b.z-a.z],ac=[c.x-a.x,c.y-a.y,c.z-a.z];
    let n=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]];
    const center={x:(a.x+b.x+c.x)/3,y:(a.y+b.y+c.y)/3,z:(a.z+b.z+c.z)/3};
    if(n[0]*(center.x-cellCenter.x)+n[1]*(center.y-cellCenter.y)+n[2]*(center.z-cellCenter.z)<0){points=[a,c,b];n=n.map(v=>-v);}
    const length=Math.hypot(...n)||1;n=n.map(v=>v/length);const color=target===surface?logoColorAt(center):colorAt(center,n);
    const faceId=faceForNormal(n);
    const facetId=nextFacetId++;
    const tangent=[points[0].x-center.x,points[0].y-center.y,points[0].z-center.z];
    const normalOffset=tangent[0]*n[0]+tangent[1]*n[1]+tangent[2]*n[2];
    const facetTangent=[tangent[0]-n[0]*normalOffset,tangent[1]-n[1]*normalOffset,tangent[2]-n[2]*normalOffset];
    const tangentLength=Math.hypot(...facetTangent)||1;
    const shadeNormal=normalize(n.map((v,i)=>v*0.955+facetTangent[i]/tangentLength*0.27));
    const cellData=cellVertices?cellVertices.flatMap(vertex=>[vertex.x,vertex.y,vertex.z]):Array(12).fill(0);
    points.forEach((p,i)=>{target.positions.push(p.x,p.y,p.z);target.normals.push(...n);target.shadeNormals.push(...shadeNormal);target.bary.push(i===0?1:0,i===1?1:0,i===2?1:0);target.colors.push(...color);target.cellCenters.push(cellCenter.x,cellCenter.y,cellCenter.z);target.cellVertices.push(...cellData);target.faceIds.push(faceId);target.facetIds.push(facetId);target.bevels.push(isBevel?1:0);target.interiors.push(isInterior?1:0);});
    target.centers.push([center.x,center.y,center.z]);
  };
  const steps=2,point=(x,y,z)=>({x:-1+2*x/steps,y:-1+2*y/steps,z:-1+2*z/steps,id:`${x},${y},${z}`});
  for(let x=0;x<steps;x++)for(let y=0;y<steps;y++)for(let z=0;z<steps;z++){
    const p000=point(x,y,z),p100=point(x+1,y,z),p010=point(x,y+1,z),p110=point(x+1,y+1,z),p001=point(x,y,z+1),p101=point(x+1,y,z+1),p011=point(x,y+1,z+1),p111=point(x+1,y+1,z+1);
    [[p000,p100,p110,p111],[p000,p110,p010,p111],[p000,p010,p011,p111],[p000,p011,p001,p111],[p000,p001,p101,p111],[p000,p101,p100,p111]].forEach(addTetra);
  }
  faceMap.forEach((face)=>addTriangle(...face));
  for(const tetra of tetrahedra){
    const center=tetra.reduce((sum,p)=>({x:sum.x+p.x/4,y:sum.y+p.y/4,z:sum.z+p.z/4}),{x:0,y:0,z:0});
    const faceDefinitions=[[0,2,1],[0,1,3],[0,3,2],[1,2,3]],bevelInset=0.018;
    const bevelFaces=faceDefinitions.map(indices=>{
      const faceCenter=indices.reduce((sum,index)=>({x:sum.x+tetra[index].x/3,y:sum.y+tetra[index].y/3,z:sum.z+tetra[index].z/3}),{x:0,y:0,z:0});
      const insetPoints=new Map(indices.map(index=>[index,{x:tetra[index].x*(1-bevelInset)+faceCenter.x*bevelInset,y:tetra[index].y*(1-bevelInset)+faceCenter.y*bevelInset,z:tetra[index].z*(1-bevelInset)+faceCenter.z*bevelInset}]));
      const key=indices.map(index=>tetra[index].id).sort().join('|'),isInterior=!faceMap.has(key);
      addTriangle(...indices.map(index=>insetPoints.get(index)),cellsMesh,center,tetra,false,isInterior);
      return {indices,points:insetPoints,isInterior};
    });
    const edgeFaces=new Map();
    for(const face of bevelFaces)for(let edge=0;edge<3;edge++){
      const a=face.indices[edge],b=face.indices[(edge+1)%3],key=[Math.min(a,b),Math.max(a,b)].join(':');
      if(!edgeFaces.has(key))edgeFaces.set(key,[]);
      edgeFaces.get(key).push(face);
    }
    for(const faces of edgeFaces.values())if(faces.length===2){
      const [first,second]=faces;
      const shared=first.indices.filter(index=>second.indices.includes(index)),[a,b]=shared;
      const firstA=first.points.get(a),firstB=first.points.get(b),secondA=second.points.get(a),secondB=second.points.get(b);
      addTriangle(firstA,firstB,secondB,cellsMesh,center,tetra,true,true);
      addTriangle(firstA,secondB,secondA,cellsMesh,center,tetra,true,true);
    }
    for(let vertex=0;vertex<4;vertex++){
      const adjacent=bevelFaces.filter(face=>face.indices.includes(vertex));
      addTriangle(...adjacent.map(face=>face.points.get(vertex)),cellsMesh,center,tetra,true,true);
    }
  }
  const finish=mesh=>({...mesh,positions:new Float32Array(mesh.positions),normals:new Float32Array(mesh.normals),shadeNormals:new Float32Array(mesh.shadeNormals),bary:new Float32Array(mesh.bary),colors:new Float32Array(mesh.colors),cellCenters:new Float32Array(mesh.cellCenters),cellVertices:new Float32Array(mesh.cellVertices),faceIds:new Float32Array(mesh.faceIds),facetIds:new Float32Array(mesh.facetIds),bevels:new Float32Array(mesh.bevels),interiors:new Float32Array(mesh.interiors),count:mesh.positions.length/3});
  return {surface:finish(surface),cells:finish(cellsMesh)};
}
function orthographic(aspect,size,near,far){return new Float32Array([1/(size*aspect),0,0,0,0,1/size,0,0,0,0,-2/(far-near),0,0,0,-(far+near)/(far-near),1]);}
function normalize(v){const l=Math.hypot(...v)||1;return v.map(x=>x/l);}
function lookAt(eye,center,up){const z=normalize(eye.map((v,i)=>v-center[i])),x=normalize([up[1]*z[2]-up[2]*z[1],up[2]*z[0]-up[0]*z[2],up[0]*z[1]-up[1]*z[0]]),y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]];return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-(x[0]*eye[0]+x[1]*eye[1]+x[2]*eye[2]),-(y[0]*eye[0]+y[1]*eye[1]+y[2]*eye[2]),-(z[0]*eye[0]+z[1]*eye[1]+z[2]*eye[2]),1]);}
function multiply(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o;}
function modelMatrix(yaw,pitch){const cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(pitch),sx=Math.sin(pitch);return new Float32Array([cy,sx*sy,-cx*sy,0,0,cx,sx,0,sy,-sx*cy,cx*cy,0,0,0,0,1]);}
function createGL(){
  const program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vertexShader));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragmentShader));gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));gl.useProgram(program);
  const environment=createEnvironmentTexture();
  const meshes=tetraMesh();
  const uploadMesh=mesh=>{
    const vao=gl.createVertexArray();gl.bindVertexArray(vao);
    const cellVertexStride=12;
    [['aPosition',mesh.positions,3],['aNormal',mesh.normals,3],['aShadeNormal',mesh.shadeNormals,3],['aBary',mesh.bary,3],['aColor',mesh.colors,3],['aCellCenter',mesh.cellCenters,3],['aCellV0',mesh.cellVertices,3,0],['aCellV1',mesh.cellVertices,3,3],['aCellV2',mesh.cellVertices,3,6],['aCellV3',mesh.cellVertices,3,9],['aFaceId',mesh.faceIds,1],['aFacetId',mesh.facetIds,1],['aBevel',mesh.bevels,1],['aInterior',mesh.interiors,1]].forEach(([name,data,size,cellOffset])=>{const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,cellOffset===undefined?0:cellVertexStride*Float32Array.BYTES_PER_ELEMENT,cellOffset===undefined?0:cellOffset*Float32Array.BYTES_PER_ELEMENT);});
    return {vao,mesh};
  };
  const surface=uploadMesh(meshes.surface),cells=uploadMesh(meshes.cells);
  const orderBuffer=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,orderBuffer);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(false);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  const faces=[{dispersion:1,reflection:1,thickness:1},{dispersion:1,reflection:1,thickness:1},{dispersion:1,reflection:1,thickness:1},{dispersion:1,reflection:1,thickness:1},{dispersion:1,reflection:1,thickness:1},{dispersion:1,reflection:1,thickness:1},{dispersion:1,reflection:1,thickness:1}];
  return {program,surface,cells,faces,orderBuffer,environment};
}
let renderer;try{if(gl)renderer=createGL();}catch(error){console.error('Unable to initialize tetrahedral WebGL gem.',error);}
let dragging=false,lastX=0,lastY=0,frame=0;
canvas.addEventListener('pointerdown',e=>{dragging=true;lastX=e.clientX;lastY=e.clientY;canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointermove',e=>{if(!dragging)return;config.yaw+=(e.clientX-lastX)*0.008;config.pitch=Math.max(0.05,Math.min(1.2,config.pitch+(e.clientY-lastY)*0.008));lastX=e.clientX;lastY=e.clientY;requestRender();});
canvas.addEventListener('pointerup',()=>{dragging=false;});
canvas.addEventListener('wheel',e=>{config.viewSize=Math.max(1.05,Math.min(3.4,config.viewSize+e.deltaY*0.002));requestRender();},{passive:true});
function requestRender(){if(!frame)frame=requestAnimationFrame(render);}
function opticalAmount(){if(config.optical!==null)return config.optical;const yawDelta=Math.atan2(Math.sin(config.yaw-defaultCamera.yaw),Math.cos(config.yaw-defaultCamera.yaw));const cameraDelta=Math.hypot(yawDelta,config.pitch-defaultCamera.pitch);return Math.max(smoothstep(0.015,0.72,cameraDelta),smoothstep(0.01,0.12,Math.max(config.morph,config.explode,config.hover)));}
function convexHull(points){
  const sorted=[...points].sort((a,b)=>a.x-b.x||a.y-b.y),cross=(o,a,b)=>(a.x-o.x)*(b.y-o.y)-(a.y-o.y)*(b.x-o.x),lower=[],upper=[];
  for(const point of sorted){while(lower.length>1&&cross(lower[lower.length-2],lower[lower.length-1],point)<=0)lower.pop();lower.push(point);}
  for(const point of [...sorted].reverse()){while(upper.length>1&&cross(upper[upper.length-2],upper[upper.length-1],point)<=0)upper.pop();upper.push(point);}
  lower.pop();upper.pop();return lower.concat(upper);
}
function updateSurfaceContact(view,time){
  const width=canvas.clientWidth,height=canvas.clientHeight,ratio=canvas.width/Math.max(width,1),hover=Math.sin(time*2)*config.hover;
  if(shadowCanvas.width!==canvas.width||shadowCanvas.height!==canvas.height){shadowCanvas.width=canvas.width;shadowCanvas.height=canvas.height;}
  shadowContext.setTransform(ratio,0,0,ratio,0,0);shadowContext.clearRect(0,0,width,height);
  const corners=[];
  for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){
    let p=[x,y,z],radial=normalize(p);
    p=p.map((v,i)=>v*(1-config.morph)+radial[i]*config.morph+radial[i]*config.explode);
    p[1]+=hover;
    const worldX=view[0]*p[0]+view[4]*p[1]+view[8]*p[2]+view[12];
    const worldY=view[1]*p[0]+view[5]*p[1]+view[9]*p[2]+view[13];
    const scale=height/(2*config.viewSize);
    corners.push({x:width*0.5+worldX*scale,y:height*0.5-worldY*scale});
  }
  const hull=convexHull(corners),contact=hull.reduce((lowest,point)=>point.y>lowest.y?point:lowest,{x:width*0.5,y:-Infinity});
  const totalKey=Math.max(lighting.cyan.power+lighting.amber.power,0.001);
  const lightX=(lighting.cyan.direction[0]*lighting.cyan.power+lighting.amber.direction[0]*lighting.amber.power)/totalKey;
  const lightY=(lighting.cyan.direction[1]*lighting.cyan.power+lighting.amber.direction[1]*lighting.amber.power)/totalKey;
  const shadowDirection=normalize([-lightX,Math.max(0.35,lightY)]);
  shadowContext.save();
  shadowContext.globalAlpha=config.shadow*0.52;
  shadowContext.filter='blur(5px)';
  shadowContext.beginPath();
  hull.forEach((point,index)=>{
    const x=point.x+shadowDirection[0]*width*0.08;
    const y=contact.y+(point.y-contact.y)*0.2+10+shadowDirection[1]*height*0.012;
    if(index===0)shadowContext.moveTo(x,y);else shadowContext.lineTo(x,y);
  });
  shadowContext.closePath();
  const castShade=shadowContext.createRadialGradient(contact.x,contact.y+22,1,contact.x,contact.y+22,width*0.33);
  castShade.addColorStop(0,'rgba(0,1,5,0.98)');castShade.addColorStop(0.58,'rgba(0,3,10,0.72)');castShade.addColorStop(1,'rgba(0,5,14,0)');
  shadowContext.fillStyle=castShade;shadowContext.fill();
  shadowContext.restore();
  shadowContext.save();
  shadowContext.globalAlpha=config.shadow*0.28;
  shadowContext.filter='blur(2px)';
  shadowContext.beginPath();
  hull.forEach((point,index)=>{
    const x=point.x+shadowDirection[0]*width*0.045;
    const y=contact.y+(point.y-contact.y)*0.24+8+shadowDirection[1]*height*0.01;
    if(index===0)shadowContext.moveTo(x,y);else shadowContext.lineTo(x,y);
  });
  shadowContext.closePath();
  shadowContext.fillStyle='rgba(0,2,8,0.86)';
  shadowContext.fill();
  shadowContext.restore();
  shadowContext.save();
  shadowContext.globalAlpha=config.shadow*0.86;
  shadowContext.translate(contact.x+shadowDirection[0]*width*0.025,contact.y+3+shadowDirection[1]*height*0.012);
  shadowContext.scale(1.25,0.34);
  const contactShadow=shadowContext.createRadialGradient(0,0,1,0,0,width*0.15);
  contactShadow.addColorStop(0,'rgba(0,2,8,0.76)');contactShadow.addColorStop(0.36,'rgba(0,4,12,0.42)');contactShadow.addColorStop(0.72,'rgba(0,5,14,0.16)');contactShadow.addColorStop(1,'rgba(0,5,14,0)');
  shadowContext.fillStyle=contactShadow;shadowContext.beginPath();shadowContext.arc(0,0,width*0.15,0,Math.PI*2);shadowContext.fill();
  shadowContext.restore();
  const root=document.documentElement.style;
  root.setProperty('--contact-x',`${contact.x/Math.max(width,1)*100}%`);
  root.setProperty('--contact-y',`${contact.y/Math.max(height,1)*100}%`);
  return {contact,width,height,ratio};
}
function drawFloorReflection(contact,width,height,ratio){
  if(reflectionCanvas.width!==canvas.width||reflectionCanvas.height!==canvas.height){reflectionCanvas.width=canvas.width;reflectionCanvas.height=canvas.height;}
  reflectionContext.setTransform(ratio,0,0,ratio,0,0);reflectionContext.clearRect(0,0,width,height);
  const fadeEnd=Math.min(height,contact.y+height*0.46);
  reflectionContext.save();reflectionContext.beginPath();reflectionContext.rect(0,contact.y,width,Math.max(0,fadeEnd-contact.y));reflectionContext.clip();
  reflectionContext.translate(0,contact.y*2);reflectionContext.scale(1,-1);reflectionContext.globalAlpha=config.floorReflection;reflectionContext.filter='blur(2.2px)';reflectionContext.drawImage(canvas,0,0,width,height);reflectionContext.restore();
  reflectionContext.globalCompositeOperation='destination-in';
  const fade=reflectionContext.createLinearGradient(0,contact.y,0,Math.max(contact.y+1,fadeEnd));
  fade.addColorStop(0,'rgba(255,255,255,0.78)');fade.addColorStop(0.42,'rgba(255,255,255,0.31)');fade.addColorStop(1,'rgba(255,255,255,0)');
  reflectionContext.fillStyle=fade;reflectionContext.fillRect(0,contact.y,width,Math.max(0,fadeEnd-contact.y));
  reflectionContext.globalCompositeOperation='source-over';
  shadowContext.drawImage(reflectionCanvas,0,0,width,height);
  if(opticalAmount()>0.08&&config.shadow>0){
    const totalKey=Math.max(lighting.cyan.power+lighting.amber.power,0.001);
    const lightX=(lighting.cyan.direction[0]*lighting.cyan.power+lighting.amber.direction[0]*lighting.amber.power)/totalKey;
    const lightY=(lighting.cyan.direction[1]*lighting.cyan.power+lighting.amber.direction[1]*lighting.amber.power)/totalKey;
    const direction=normalize([-lightX,Math.max(0.35,lightY)]);
    shadowContext.save();
    shadowContext.globalAlpha=config.shadow*0.76;
    shadowContext.translate(contact.x+direction[0]*width*0.045,contact.y+8+height*0.025);
    shadowContext.rotate(Math.atan2(direction[1],direction[0]));
    shadowContext.scale(1.7,0.2);
    const cast=shadowContext.createRadialGradient(0,0,1,0,0,width*0.12);
    cast.addColorStop(0,'rgba(0,2,8,0.72)');cast.addColorStop(0.42,'rgba(0,4,12,0.4)');cast.addColorStop(1,'rgba(0,5,14,0)');
    shadowContext.fillStyle=cast;shadowContext.beginPath();shadowContext.arc(0,0,width*0.12,0,Math.PI*2);shadowContext.fill();
    shadowContext.restore();
    shadowContext.save();
    shadowContext.globalAlpha=config.shadow*0.68;
    shadowContext.translate(contact.x,contact.y+5);
    shadowContext.scale(1.08,0.16);
    const contactShade=shadowContext.createRadialGradient(0,0,1,0,0,width*0.095);
    contactShade.addColorStop(0,'rgba(0,1,5,0.82)');contactShade.addColorStop(0.5,'rgba(0,3,9,0.38)');contactShade.addColorStop(1,'rgba(0,4,12,0)');
    shadowContext.fillStyle=contactShade;shadowContext.beginPath();shadowContext.arc(0,0,width*0.095,0,Math.PI*2);shadowContext.fill();
    shadowContext.restore();
  }
}
function render(){
  frame=0;if(!gl||!renderer)return;
  const ratio=Math.min(devicePixelRatio||1,2),w=Math.max(1,Math.round(canvas.clientWidth*ratio)),h=Math.max(1,Math.round(canvas.clientHeight*ratio));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  gl.viewport(0,0,w,h);gl.depthMask(true);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.depthMask(false);gl.useProgram(renderer.program);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,renderer.environment);gl.uniform1i(gl.getUniformLocation(renderer.program,'uEnvironment'),0);
  const target=[0,-0.28,0],distance=config.distance;
  const cameraDirection=[-Math.cos(config.pitch)*Math.sin(config.yaw),Math.sin(config.pitch),Math.cos(config.pitch)*Math.cos(config.yaw)];
  const eye=target.map((value,index)=>value+cameraDirection[index]*distance),time=performance.now()*0.001;
  const view=lookAt(eye,target,[0,1,0]),projection=orthographic(w/h,config.viewSize,0.1,30),model=new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
  const surfaceContact=updateSurfaceContact(view,time);
  gl.uniformMatrix4fv(gl.getUniformLocation(renderer.program,'uProjection'),false,projection);gl.uniformMatrix4fv(gl.getUniformLocation(renderer.program,'uView'),false,view);gl.uniformMatrix4fv(gl.getUniformLocation(renderer.program,'uModel'),false,model);
  gl.uniform3f(gl.getUniformLocation(renderer.program,'uCamera'),...eye);gl.uniform3f(gl.getUniformLocation(renderer.program,'uCameraObject'),...eye);
  gl.uniform1f(gl.getUniformLocation(renderer.program,'uDispersion'),config.dispersion);gl.uniform1f(gl.getUniformLocation(renderer.program,'uReflection'),config.reflection);gl.uniform1f(gl.getUniformLocation(renderer.program,'uSaturation'),config.saturation);gl.uniform1f(gl.getUniformLocation(renderer.program,'uThickness'),config.thickness);gl.uniform1f(gl.getUniformLocation(renderer.program,'uDensity'),config.density);
  gl.uniform1f(gl.getUniformLocation(renderer.program,'uSurface'),config.surface);
  gl.uniform1f(gl.getUniformLocation(renderer.program,'uEnvironmentIntensity'),config.environment);
  gl.uniform1f(gl.getUniformLocation(renderer.program,'uRoughness'),config.roughness);gl.uniform1f(gl.getUniformLocation(renderer.program,'uEdge'),config.edge);
  gl.uniform1f(gl.getUniformLocation(renderer.program,'uExplode'),config.explode);gl.uniform1f(gl.getUniformLocation(renderer.program,'uMorph'),config.morph);gl.uniform1f(gl.getUniformLocation(renderer.program,'uHover'),config.hover);gl.uniform1f(gl.getUniformLocation(renderer.program,'uTime'),time);gl.uniform1f(gl.getUniformLocation(renderer.program,'uOptical'),opticalAmount());
  gl.uniform1f(gl.getUniformLocation(renderer.program,'uCellGap'),config.separation);
  const faceUniforms=[['uFaceDispersion[0]','dispersion'],['uFaceReflection[0]','reflection'],['uFaceThickness[0]','thickness']];
  for(const [uniform,key] of faceUniforms)gl.uniform1fv(gl.getUniformLocation(renderer.program,uniform),new Float32Array(renderer.faces.map(face=>face[key])));
  for(const [name,light] of Object.entries(lighting)){
    const suffix=name==='cyan'?'A':name==='amber'?'B':'C';
    gl.uniform3fv(gl.getUniformLocation(renderer.program,`uLight${suffix}`),new Float32Array(light.direction));
    gl.uniform3fv(gl.getUniformLocation(renderer.program,`uLightColor${suffix}`),new Float32Array(light.color));
    gl.uniform1f(gl.getUniformLocation(renderer.program,`uLightPower${suffix}`),light.power);
    gl.uniform3fv(gl.getUniformLocation(renderer.program,`uPanelCenter${suffix}`),new Float32Array(light.panel.center));
    gl.uniform3fv(gl.getUniformLocation(renderer.program,`uPanelNormal${suffix}`),new Float32Array(light.panel.normal));
    gl.uniform3fv(gl.getUniformLocation(renderer.program,`uPanelAxisU${suffix}`),new Float32Array(light.panel.axisU));
    gl.uniform3fv(gl.getUniformLocation(renderer.program,`uPanelAxisV${suffix}`),new Float32Array(light.panel.axisV));
    gl.uniform2fv(gl.getUniformLocation(renderer.program,`uPanelSize${suffix}`),new Float32Array(light.panel.size));
  }
  const optical=opticalAmount(),motionReveal=smoothstep(0.01,0.06,Math.max(config.explode,config.morph,config.hover));
  const cellReveal=Math.max(config.faceReplacement?smoothstep(0.04,0.78,optical):0,motionReveal);
  gl.uniform1f(gl.getUniformLocation(renderer.program,'uCellReveal'),cellReveal);
  const draw=(drawMesh,cellPass)=>{
    const mesh=drawMesh.mesh;
    gl.uniform1f(gl.getUniformLocation(renderer.program,'uTetraTrace'),cellPass?1:0);
    gl.uniform1f(gl.getUniformLocation(renderer.program,'uCellRender'),cellPass?1:0);
    const order=mesh.centers.map((center,i)=>{
      const offset=i*9,cell=mesh.cellCenters,radial=[cell[offset],cell[offset+1],cell[offset+2]],length=Math.hypot(...radial)||1;
      let p=center.map((v,j)=>v+(radial[j]/length)*config.explode);if(config.morph>0){const n=Math.hypot(...p)||1;p=p.map(v=>v/n*config.morph+v*(1-config.morph));}p[1]+=Math.sin(time*2)*config.hover;
      const x=model[0]*p[0]+model[4]*p[1]+model[8]*p[2],y=model[1]*p[0]+model[5]*p[1]+model[9]*p[2],z=model[2]*p[0]+model[6]*p[1]+model[10]*p[2];return {i,d:(x-eye[0])**2+(y-eye[1])**2+(z-eye[2])**2};
    }).sort((a,b)=>b.d-a.d).flatMap(({i})=>[i*3,i*3+1,i*3+2]);
    gl.bindVertexArray(drawMesh.vao);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,renderer.orderBuffer);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(order),gl.DYNAMIC_DRAW);gl.drawElements(gl.TRIANGLES,order.length,gl.UNSIGNED_SHORT,0);
  };
  gl.depthMask(cellReveal<0.001);draw(renderer.surface,false);gl.depthMask(false);
  if(cellReveal>0.001)draw(renderer.cells,true);
  drawFloorReflection(surfaceContact.contact,surfaceContact.width,surfaceContact.height,surfaceContact.ratio);
  if(config.hover>0)requestRender();
}
new ResizeObserver(requestRender).observe(document.documentElement);document.addEventListener('visibilitychange',requestRender);requestRender();

const controls=document.querySelector('#studio-controls');
function updateFloorLightSpill(){
  const root=document.documentElement.style;
  root.setProperty('--cyan-spill',String(Math.min(lighting.cyan.power*0.34,0.78)));
  root.setProperty('--amber-spill',String(Math.min(lighting.amber.power*0.34,0.78)));
  root.setProperty('--violet-spill',String(Math.min(lighting.violet.power*0.28,0.62)));
}
const faceReplacementControl=controls.querySelector('[data-setting="faceReplacement"]');
const faceReplacementOutput=controls.querySelector('[data-value="faceReplacement"]');
faceReplacementControl.checked=config.faceReplacement;
faceReplacementOutput.textContent=config.faceReplacement?'On':'Off';
faceReplacementControl.addEventListener('change',()=>{
  config.faceReplacement=faceReplacementControl.checked;
  faceReplacementOutput.textContent=config.faceReplacement?'On':'Off';
  requestRender();
});
for(const input of controls.querySelectorAll('input[type="range"]')){
  const key=input.dataset.setting;
  const value=key in lighting?lighting[key].power:config[key];
  input.value=String(value);
  controls.querySelector(`[data-value="${key}"]`).textContent=value.toFixed(2);
  input.addEventListener('input',()=>{
    const next=Number(input.value);
    if(key in lighting)lighting[key].power=next;
    else config[key]=next;
    if(key in lighting)updateFloorLightSpill();
    controls.querySelector(`[data-value="${key}"]`).textContent=next.toFixed(2);
    requestRender();
  });
}
updateFloorLightSpill();
