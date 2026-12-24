/* Gerda Residence — interactive tower → residence → room experience (three.js r147 UMD)
   Pick a floor on the tower, the floors above lift away and the residence opens as a cutaway,
   pick a room and the camera flies inside. Every move is a continuous camera path in one scene.
   The building is a full turn of photoreal pictures, the rooms are 360 degree photographs laid on the model. */
(function(){
'use strict';
const T=window.THREE;
const app=document.getElementById('app');
if(!T||!app){return}
if(T.ColorManagement)T.ColorManagement.legacyMode=false;
let renderer;
try{renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})}catch(e){renderer=null}
if(!renderer){app.classList.add('no3d');return}
renderer.setPixelRatio(1);
renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.9;

renderer.domElement.id='cv3d';app.querySelector('.stage').prepend(renderer.domElement);
const camera=new T.PerspectiveCamera(40,1,0.08,14000);camera.rotation.order='YXZ';
const SK={s:1,w:1};
const envTex=new T.Texture(),ENVM=new Set();

/* ---------- textures ---------- */
function canvasTex(w,h,draw,rep){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=16;if(rep)t.repeat.set(rep[0],rep[1]);return t}
function rnd(s){return function(){s=(s*16807)%2147483647;return (s-1)/2147483646}}
/* ---------- materials ---------- */
const M=(c,o)=>{const m=new T.MeshStandardMaterial(Object.assign({color:c,roughness:.8,metalness:0},o||{}));if(envTex)m.envMap=envTex;m.envMapIntensity=.55;ENVM.add(m);return m};
const mat={
 wall:M('#d3c2a9',{roughness:.95}),cap:M('#3a3a38',{roughness:.6}),door:M('#b39a88',{roughness:.55}),mirror:M('#dce8ea',{roughness:.12,metalness:.35,emissive:'#9fb4b6',emissiveIntensity:.22}),skirt:M('#5b3f2c',{roughness:.6}),
 wood:M('#b98f63'),deck:M('#a07a58'),tile:M('#cfc7bb'),
 glass:new T.MeshStandardMaterial({color:'#bcd8e6',transparent:true,opacity:.22,roughness:.05,metalness:.2,depthWrite:false}),
 cream:M('#e6d8c2'),beige:M('#d6c6ad'),sand:M('#c8b494'),navy:M('#2e3d5c'),blush:M('#d6a3a3'),rust:M('#8a3a2f',{roughness:.6}),
 lwood:M('#a67c52',{roughness:.6}),dwood:M('#6a4a33',{roughness:.6}),white:M('#f6f5f2',{roughness:.35}),stone:M('#ece8e2'),
 black:M('#1c1e22',{roughness:.4}),grey:M('#8a9098',{roughness:.5,metalness:.3}),gold:M('#c9a45c',{roughness:.3,metalness:.6}),copper:M('#b8734a',{roughness:.35,metalness:.8}),
 leaf:M('#5f7f4f'),pot:M('#e8e2d8'),
 shade:new T.MeshStandardMaterial({color:'#fff7ea',emissive:'#ffe2b0',emissiveIntensity:.9,roughness:.6}),
 led:new T.MeshBasicMaterial({color:'#ffe2b8'}),ceil:M('#efe3d1',{roughness:1,emissive:'#ffe4c2',emissiveIntensity:.22}),linen:M('#dcc7a8',{roughness:1}),sage:M('#8f9c7f',{roughness:.9}),terra:M('#b26f52',{roughness:.9}),walnut:M('#6e4630',{roughness:.6}),screen:M('#0e1014',{roughness:.15,metalness:.4})
};

const PLANS={
 /* walk: name, where you stand, what you face, code on the official plan, small-room lens */
 p2:{name:'2 өрөө',area:'57,91',s:100,
  walls:[[530,428,1075,445],[530,428,548,602],[530,780,548,935],[530,1020,548,1400],[1055,428,1075,895],[1055,877,1095,895],[1190,877,1240,895],[1220,877,1240,1400],[530,1385,628,1400],[843,1385,970,1400],[1150,1385,1240,1400],[870,428,888,800],[870,878,888,912],[965,772,1057,790],[888,772,900,790],[548,895,888,912],[1055,1028,1075,1100],[1075,1092,1222,1102]],
  wins:[[530,602,548,780],[628,1385,843,1400],[970,1385,1150,1400],[372,660,392,930]],
  doors:[[530,935,548,1020],[870,800,888,878],[900,772,965,790],[1095,877,1190,895]],
  paras:[[372,500,392,660],[372,930,392,1112],[372,500,530,515],[372,1095,530,1112]],
  wood:[[530,428,888,1400],[888,781,1060,1400],[1060,877,1235,1400]],tile:[[888,445,1055,781]],deck:[[392,512,530,1095]],
  furn:[['wardrobe',[548,445,870,498]],['bed',[660,560,866,752],'+x','blush'],['night',[834,520,868,553]],['night',[834,748,868,782]],['rug',[612,540,815,808],'sand'],
   ['desk',[566,836,718,893]],['chair',[640,820,0,0],'+z'],['low',[640,914,875,944]],
   ['shower',[888,445,1055,550]],['vanity',[993,567,1055,630],'+x'],['wc',[980,646,1055,692],'+x'],['washer',[990,708,1055,770]],
   ['rug',[600,1030,834,1322],'cream'],['sofa',[782,1040,882,1315],'-x'],['arm',[640,1012,738,1090],'+z'],['arm',[640,1265,738,1346],'-z'],['coffee',[626,1115,700,1220]],['tv',[550,1070,566,1310]],
   ['dtable',[960,1258,1038,1372]],['dchair',[940,1280,0,0],'+x'],['dchair',[940,1345,0,0],'+x'],['dchair',[1060,1280,0,0],'-x'],['dchair',[1060,1345,0,0],'-x'],['pendant',[999,1315,0,0],'z'],
   ['closet',[1077,1036,1220,1090]],['fridge',[1055,1104,1112,1166]],['counter',[1114,1102,1220,1162]],['counter',[1166,1160,1220,1385]],['cook',[1172,1292,1214,1346]],['upper',[1188,1170,1220,1383]],['sink',[1176,1168,1212,1214]],
   ['leaf',[800,874,868,879]],['leaf',[900,704,905,772]],['leaf',[548,935,608,940]],['leaf',[1095,884,1190,889]],
   ['plant',[878,1350,0,0]],['plant',[594,1348,0,0]],['plant',[505,1070,0,0]],['outchair',[425,860,0,0],'+x'],['outtable',[425,800,0,0]]],
  walk:[['Үүдний хэсэг',[1185,935],[900,1010],'A01'],['Зочны өрөө',[770,985],[700,1390],'A02',{l:[970,1088]}],['Гал тогоо',[930,1190],[1200,1210],'A02'],['Унтлагын өрөө',[838,830],[560,660],'A03',{l:[720,778]}],['Ариун цэврийн өрөө',[912,752],[1035,560],'A04',{d:.3,f:6,l:[948,627]}],['Тагт',[460,620],[455,1100],'A05',{l:[470,745]}]]},
 p3:{turn:true,name:'3 өрөө',area:'78,37',s:78,
  walls:[[380,425,400,1255],[625,425,642,562],[380,545,442,560],[584,545,698,560],[832,545,930,560],[1095,545,1170,560],[1155,545,1170,702],[1130,957,1175,1022],[1155,1020,1175,1080],[752,1062,1175,1080],[628,560,645,860],[620,920,638,955],[645,835,780,850],[838,835,870,850],[855,560,870,850],[515,952,655,964],[605,962,655,1005],[640,1003,655,1020],[640,1078,655,1140],[565,1125,655,1140],[515,962,530,1106],[398,1094,455,1106],[512,1094,588,1106],[572,1106,588,1240],[603,1140,616,1240],[752,957,775,1255],[752,957,787,970],[838,957,870,970],[855,957,870,1064],[775,1040,857,1052],[380,1238,665,1255],[735,1238,775,1255]],
  wins:[[442,545,500,560],[698,545,832,560],[930,545,1095,560],[1155,702,1170,815]],
  doors:[[500,545,584,560],[1155,815,1170,957],[628,860,638,920],[780,835,838,850],[640,1020,655,1078],[455,1094,512,1106],[787,957,838,970],[665,1238,735,1255]],
  paras:[[400,425,625,440],[1168,680,1290,696],[1275,680,1290,1140],[1165,1122,1290,1140],[1160,1075,1175,1140]],
  wood:[[398,552,1163,1064],[398,1062,765,1246]],tile:[[398,1100,580,1240],[522,962,647,1130],[768,964,862,1046]],deck:[[400,440,625,552],[1163,692,1277,1124]],
  furn:[['bed',[402,682,548,818],'-x','navy'],['night',[401,648,437,678]],['night',[401,822,437,850]],['rug',[458,645,568,838],'sand'],['desk',[401,563,450,641]],['chair',[468,602,0,0],'-x'],['desk',[401,866,430,952]],['chair',[446,912,0,0],'-x'],['shelf',[401,960,440,1092]],['low',[520,926,618,951]],
   ['bed',[647,636,782,752],'-x','blush'],['rug',[685,628,812,768],'cream'],['desk',[647,564,690,632]],['chair',[708,602,0,0],'-x'],['low',[647,794,764,833]],['wardrobe',[828,564,854,640]],
   ['rug',[905,592,1070,815],'cream'],['sofa',[1075,598,1150,808],'-x'],['arm',[970,572,1050,640],'+z'],['coffee',[972,672,1032,748]],['tv',[870,650,880,760]],
   ['dtable',[960,866,1084,930]],['dchair',[993,848,0,0],'+z'],['dchair',[1053,848,0,0],'+z'],['dchair',[993,948,0,0],'-z'],['dchair',[1053,948,0,0],'-z'],['pendant',[1022,898,0,0],'x'],
   ['counter',[871,964,912,1062]],['counter',[912,1020,1080,1062]],['fridge',[1082,1014,1130,1062]],['cook',[978,1026,1018,1056]],['upper',[914,1036,1080,1062]],['sink',[877,982,906,1020]],['washer',[806,998,852,1038],'-z'],['upper',[806,1012,852,1038]],
   ['shower',[530,964,600,1024]],['wc',[592,1078,626,1125],'+z'],['vanity',[530,1038,562,1092],'-x'],['shower',[400,1106,446,1238],'-x'],['vanity',[454,1198,512,1238],'+z'],['wc',[522,1186,557,1238],'+z'],
   ['leaf',[564,920,622,924]],['leaf',[652,1016,706,1020]],['leaf',[836,780,840,835]],['leaf',[512,1048,516,1094]],['leaf',[784,914,788,957]],['leaf',[1104,812,1155,816]],['leaf',[584,560,588,612]],['leaf',[665,1244,735,1249]],
   ['plant',[1142,832,0,0]],['plant',[890,572,0,0]],['outchair',[1232,1045,0,0],'-x'],['outtable',[1236,1000,0,0]],['plant',[420,462,0,0]]],
  walk:[['Үүдний хэсэг',[694,1205],[700,900],'C01',{l:[700,1152]}],['Коридор',[748,888],[560,888],'C02',{l:[700,892]}],['Зочны өрөө',[930,845],[1010,560],'C03',{l:[910,892]}],['Гал тогоо',[1106,986],[880,1030],'C03'],['Унтлагын өрөө',[806,808],[745,560],'C04',{l:[808,696]}],['Мастер унтлага',[598,862],[505,560],'C05',{l:[580,696]}],['Хувцасны өрөө',[488,958],[440,1090],'C06',{d:.2,f:8,l:[476,1030]}],['Мастер ариун цэврийн өрөө',[553,1122],[462,1225],'C07',{d:.42,f:10,l:[503,1152]}],['Ариун цэврийн өрөө',[629,1037],[552,1100],'C08',{d:.42,f:10,l:[599,1047]}],['Угаалгын машины өрөө',[806,957],[829,1036],'C09',{d:.62,f:12,l:[807,993]}],['Тагт',[1222,1000],[1222,690],'C10',{l:[1210,897]}],['Мастер тагт',[540,532],[500,430],'C11',{d:.1,l:[503,502]}]]}
};

PLANS.p2.furn.push(['panel',[548,1030,558,1350],'walnut'],['panel',[862,520,870,784],'terra'],['art',[640,912,780,918]]);
PLANS.p3.furn.push(['panel',[870,600,876,812],'walnut'],['panel',[400,640,406,856],'sage'],['panel',[645,632,650,756],'terra'],['art',[1149,588,1155,694]],['lamp',[1062,584,0,0]]);
const frameM=M('#3a4043',{roughness:.45,metalness:.45});
/* pane: clear with a soft diagonal reflection so the glass reads by day and by night */
const paneM=new T.MeshBasicMaterial({map:canvasTex(256,256,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='rgba(190,220,232,.10)';g.fillRect(0,0,w,h);[[.08,.26,.26],[.38,.07,.17]].forEach(b=>{g.fillStyle=`rgba(255,255,255,${b[2]})`;g.beginPath();g.moveTo(w*(b[0]+.42),0);g.lineTo(w*(b[0]+b[1]+.42),0);g.lineTo(w*(b[0]+b[1]-.1),h);g.lineTo(w*(b[0]-.1),h);g.fill()})}),transparent:true,side:T.DoubleSide,depthWrite:false,fog:false});
/* the opposite end of every room, found from the plan: [stand, face] or null when the room is too small */
let FARP=[];
/* ---------- apartment scene ---------- */
const scene=new T.Scene();
let plan=null, cx=0,cz=0,S=100, aptGroup=null, labelPts=[], floorM=[], wallM=[], ceil=null;
const H=2.7;
const P=(x,y)=>[(x-cx)/S,(y-cz)/S];
function add(g,geo,m,x,y,z,sh){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=sh!==false;o.receiveShadow=true;g.add(o);return o}
function boxR(g,r,y0,h,m,inset,sh){const i=inset||0;const [x1,z1]=P(r[0],r[1]),[x2,z2]=P(r[2],r[3]);const w=Math.max(.02,x2-x1-2*i),d=Math.max(.02,z2-z1-2*i);return add(g,new T.BoxGeometry(w,h,d),m,(x1+x2)/2,y0+h/2,(z1+z2)/2,sh)}
const RB=T.RoundedBoxGeometry;
function soft(g,w,h,d,m,x,y,z,r){const geo=RB?new RB(w,h,d,3,Math.min(r||.06,w/2.1,h/2.1,d/2.1)):new T.BoxGeometry(w,h,d);return add(g,geo,m,x,y,z)}
function rectC(r){const [x1,z1]=P(r[0],r[1]),[x2,z2]=P(r[2],r[3]);return {x1,z1,x2,z2,cx:(x1+x2)/2,cz:(z1+z2)/2,w:x2-x1,d:z2-z1}}
function dirVec(d){return {'+x':[1,0],'-x':[-1,0],'+z':[0,1],'-z':[0,-1]}[d]||[0,1]}

/* ---------- photographic tone curve for the whole picture (AgX) ---------- */
T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',`vec3 CustomToneMapping(vec3 c){c*=toneMappingExposure;const mat3 A=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104),B=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116);
c=A*max(c,vec3(1e-6));c=(clamp(log2(c),-12.47393,4.026069)+12.47393)/16.5;vec3 x2=c*c,x4=x2*x2;c=15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+.4298*x2+.1191*c-.00232;
float l=dot(c,vec3(.2126,.7152,.0722));c=max(c,vec3(0.));c=pow(c,vec3(1.1));l=dot(c,vec3(.2126,.7152,.0722));c=l+(c-l)*1.1;c=B*c;return pow(max(c,vec3(0.)),vec3(2.2));}`);
renderer.toneMapping=T.CustomToneMapping;
/* joins still meshes that share a material into one, so a phone draws dozens of things and not hundreds */
function fuse(group,list){const by=new Map();list.forEach(o=>{const k=o.material.uuid+o.castShadow+o.receiveShadow+o.renderOrder;if(!by.has(k))by.set(k,[]);by.get(k).push(o)});
 by.forEach(l=>{if(l.length<2)return;const P=[],N=[],U=[],v=new T.Vector3(),nm=new T.Matrix3();l.forEach(o=>{o.updateMatrix();let g=o.geometry;if(g.index)g=g.toNonIndexed();const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;nm.getNormalMatrix(o.matrix);for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrix);P.push(v.x,v.y,v.z);v.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();N.push(v.x,v.y,v.z);if(u)U.push(u.getX(i),u.getY(i));else U.push(0,0)}group.remove(o)});
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));const o=new T.Mesh(g,l[0].material);o.castShadow=l[0].castShadow;o.receiveShadow=l[0].receiveShadow;o.renderOrder=l[0].renderOrder;group.add(o)})}
/* ---------- one world: the pictures of the building outside, the residence inside ---------- */
const world=scene;
const TW=30,TD=22,FL=12,FH=3.1,BASE=4.4;const floorY=f=>BASE+f*FH;
const mixT=(a,b,t)=>a+(b-a)*t;
const GREEN=new T.Color();GREEN.r=15/255;GREEN.g=42/255;GREEN.b=36/255;
/* outside pictures live in their own scene, seen by a camera that stands where every picture was taken */
const extS=new T.Scene(),camT=new T.PerspectiveCamera(36,1,.5,2000);
const X={a:1,z:1,ox:0,oy:0,az:0};
const floors=[];
for(let f=0;f<FL;f++){const g=new T.Group();extS.add(g);const y=floorY(f),mb=(c,o)=>new T.MeshBasicMaterial(Object.assign({color:c,transparent:true,opacity:0,depthWrite:false,toneMapped:false},o));
 const hiM=mb('#ffcf86',{blending:T.AdditiveBlending});const hi=add(g,new T.BoxGeometry(TW+1.1,FH-.1,TD+1.1),hiM,0,y+FH/2,0);const edM=new T.LineBasicMaterial({color:'#ffd58f',transparent:true,opacity:0,toneMapped:false});const ed=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(TW+1.2,FH,TD+1.2)),edM);ed.position.set(0,y+FH/2,0);g.add(ed);const bdM=mb('#e9b96a');for(const yy of[y+.06,y+FH-.06])add(g,new T.BoxGeometry(TW+1.35,.14,TD+1.35),bdM,0,yy,0);
 const hit=new T.Mesh(new T.BoxGeometry(TW+1.2,FH,TD+1.2),new T.MeshBasicMaterial({visible:false}));hit.position.set(0,y+FH/2,0);hit.userData.f=f;g.add(hit);
 g.children.forEach(o=>o.renderOrder=5);floors.push({hx:g.children.filter(o=>o!==hit),g,f,y,hiM,edM,bdM,hit,hl:0})}
const hitBoxes=floors.map(o=>o.hit);
/* the glow wraps the building: an unseen block hides its far side */
{const o=new T.Mesh(new T.BoxGeometry(TW+.8,46,TD+.8),new T.MeshBasicMaterial({colorWrite:false}));o.position.y=20;o.renderOrder=1;extS.add(o)}
/* the turn of the building: 120 pictures, 3 degrees apart; between two of them every point slides along its own path */
/* phones: a small copy of the whole turn stays on the graphics chip, so turning never waits for a picture to be unpacked */
const PHONE=()=>app.clientWidth<=700||Math.min(screen.width,screen.height)<=500;
const NF=120,EXU={r0:{value:new T.Vector4(1,1,0,0)},r1:{value:new T.Vector4(1,1,0,0)},r2:{value:new T.Vector4(1,1,0,0)},r3:{value:new T.Vector4(1,1,0,0)},a0:{value:null},a1:{value:null},n0:{value:null},n1:{value:null},fd:{value:null},fn:{value:null},c:{value:new T.Vector4()},t:{value:new T.Vector2()},hs:{value:new T.Vector2()},an:{value:new T.Vector4()},az:{value:0},nt:{value:0},al:{value:1},zo:{value:new T.Vector3(1,0,0)},sc:{value:new T.Vector2(1,1)},cr:{value:1},gd:{value:new T.Vector4(1,1,1,0)}};
const extM=new T.ShaderMaterial({uniforms:EXU,transparent:true,depthTest:false,depthWrite:false,vertexShader:'varying vec2 n;void main(){n=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`precision highp float;varying vec2 n;uniform sampler2D a0,a1,n0,n1,fd,fn;uniform vec4 c,gd;uniform vec2 t,hs,sc;uniform vec3 zo;uniform float nt,al,cr,az;uniform vec4 an,r0,r1,r2,r3;
void ca(float a,out vec3 c,out vec3 f,out vec3 r,out vec3 u){a=radians(a+28.44);c=vec3(163.8*sin(a),40.,6.+163.8*cos(a));f=normalize(vec3(0.,22.,6.)-c);r=normalize(cross(f,vec3(0.,1.,0.)));u=cross(r,f);}
float bx(vec3 c,vec3 d,vec3 lo,vec3 hi){vec3 a=(lo-c)/d,b=(hi-c)/d,m=min(a,b),x=max(a,b);float n=max(max(m.x,m.y),m.z),e=min(min(x.x,x.y),x.z);return n<e?n:1e6;}
/* the building is known exactly: which point of it a pixel shows, and where another picture has the same point */
float hit(float a,vec2 q,float e,out vec3 P){vec3 c,f,r,u;ca(a,c,f,r,u);vec3 d=f+r*(q.x*2.-1.)*.3249197*1.7777778+u*(1.-q.y*2.)*.3249197;float t=min(bx(c,d,vec3(-15.4,0.,-11.4)-e,vec3(15.4,42.8,11.4)+e),bx(c,d,vec3(-5.5,42.,-3.5)-e*1.6,vec3(5.5,45.4,3.5)+e*1.6));P=c+d*t;return step(t,1e5);}
vec2 pj(float a,vec3 P){vec3 c,f,r,u;ca(a,c,f,r,u);vec3 v=P-c;float w=dot(v,f);return vec2(.5+dot(v,r)/w/.3249197/1.7777778*.5,.5-dot(v,u)/w/.3249197*.5);}
vec2 fl(sampler2D s,float i,float r,vec2 u){vec2 q=clamp(u,0.,1.)*vec2(127.,71.)+.5;vec3 p=texture2D(s,(vec2(mod(i,12.)*128.,(floor(i/12.)+r*10.)*72.)+q)/vec2(1536.,1440.)).rgb;return vec2(((p.r*255.+p.b)/255.-.5)*.24,(p.g-.5)*.12);}
vec2 cu(vec2 u,vec4 r){return clamp(vec2((u.x-.5)/cr+.5,u.y),.0015,.9985)*r.xy+r.zw;}
vec3 two(sampler2D A,sampler2D B,sampler2D F,float i,float j,float k,float two_,vec2 u,vec2 an_,vec4 ra,vec4 rb){if(two_<.5)return texture2D(A,cu(u,ra)).rgb;vec3 P;if(hit(az,u,0.,P)>.5)return mix(texture2D(A,cu(pj(an_.x,P),ra)).rgb,texture2D(B,cu(pj(an_.y,P),rb)).rgb,smoothstep(.25,.75,k));vec2 f=fl(F,i,0.,u),b=fl(F,i,1.,u);vec2 p=u-k*f,q=u-(1.-k)*b;float m=smoothstep(.3,.7,k),x=min(p.x,1.-p.x),y=min(q.x,1.-q.x);m=mix(m,1.,1.-smoothstep(0.,.006,x));m=mix(m,0.,(1.-smoothstep(0.,.006,y))*step(.006,x));float h0=hit(an_.x,p,.7,P),h1=hit(an_.y,q,.7,P);if(h0>h1)m=1.;if(h1>h0)m=0.;return mix(texture2D(A,cu(p,ra)).rgb,texture2D(B,cu(q,rb)).rgb,m);}
void main(){vec2 m=(n-zo.yz)/zo.x*sc;vec2 u=vec2(m.x*.5+.5,.5-m.y*.5);vec3 d=vec3(0.),e=vec3(0.);if(nt<.999)d=two(a0,a1,fd,c.x,c.y,t.x,hs.x,u,an.xy,r0,r1);if(nt>.001)e=two(n0,n1,fn,c.z,c.w,t.y,hs.y,u,an.zw,r2,r3);d=d*gd.rgb+gd.a*(1.-d);gl_FragColor=vec4(mix(d,e,nt),al);}`});
{const q=new T.Mesh(new T.PlaneGeometry(2,2),extM);q.frustumCulled=false;q.renderOrder=-10;extS.add(q)}
/* the angle at which each picture was really taken */
const ANG={d:[0.0,2.98,6.15,8.94,12.06,15.18,18.47,20.57,23.81,27.12,29.46,32.98,36.31,38.75,42.74,45.23,48.23,51.01,54.09,57.02,60.0,63.2,66.12,69.34,71.52,75.31,78.18,81.48,83.46,88.1,90.16,92.22,96.28,98.5,102.86,104.67,107.67,111.18,113.91,117.19,120.0,122.82,125.8,128.97,132.26,134.74,138.36,141.45,144.06,146.61,150.4,153.07,156.24,158.68,161.58,164.75,167.86,170.91,174.13,177.12,180.0,182.91,186.09,188.88,191.88,195.25,198.46,201.14,203.75,207.41,210.11,212.76,216.26,219.4,222.39,225.06,227.76,231.25,233.64,237.22,240.0,243.04,246.33,249.4,252.05,255.1,258.34,261.6,263.9,266.42,269.97,272.51,276.13,278.44,282.07,285.29,288.11,290.74,293.9,297.25,300.0,302.88,306.05,308.78,312.03,315.01,317.65,321.26,324.51,327.36,330.33,332.79,336.15,339.18,341.83,344.79,347.57,351.3,353.89,357.21],n:[0.0,2.86,5.93,9.19,11.84,14.68,18.02,21.09,23.75,27.14,30.16,32.94,36.24,38.74,41.86,45.38,48.4,50.71,53.86,57.32,60.0,63.0,66.1,68.67,71.98,74.89,77.6,81.32,83.81,87.31,90.02,92.7,95.77,99.19,102.04,105.37,107.68,111.16,114.31,117.34,120.0,123.08,126.23,128.8,131.62,134.71,137.81,140.71,143.86,147.04,150.25,152.42,156.17,159.24,162.28,164.71,167.9,170.91,174.27,176.66,180.0,182.95,185.7,188.9,191.94,195.25,198.44,201.4,204.08,207.13,210.03,212.91,215.76,218.67,221.88,224.75,228.12,231.22,234.26,237.0,240.0,242.9,245.85,249.24,252.39,255.05,258.02,260.5,263.58,266.56,269.54,273.14,275.52,279.45,281.46,284.7,288.21,291.32,294.13,297.1,300.0,302.76,306.1,309.14,312.23,314.77,317.74,321.36,324.13,327.02,329.89,332.89,335.56,339.14,342.04,344.71,347.92,351.21,354.24,357.25]};
const V21='v21a';
const blank=(()=>{const t=new T.DataTexture(new Uint8Array([20,40,34,255]),1,1);t.needsUpdate=true;return t})();
for(const k of['a0','a1','n0','n1','fd','fn'])EXU[k].value=blank;
const bmOK=typeof createImageBitmap==='function';
async function toTex(b,maxW){let im;if(bmOK){try{im=await createImageBitmap(b,{premultiplyAlpha:'none',colorSpaceConversion:'none'})}catch(_){im=await createImageBitmap(b)}if(maxW&&im.width>maxW){const s=await createImageBitmap(im,{resizeWidth:maxW,resizeHeight:Math.round(im.height*maxW/im.width),resizeQuality:'high'}).catch(()=>null);if(s){im.close();im=s}}}
 else{im=new Image();const u=URL.createObjectURL(b);await new Promise((ok,no)=>{im.onload=ok;im.onerror=no;im.src=u});URL.revokeObjectURL(u)}
 const t=new T.Texture(im);t.flipY=false;t.premultiplyAlpha=false;t.generateMipmaps=false;t.minFilter=t.magFilter=T.LinearFilter;t.encoding=T.LinearEncoding;t.needsUpdate=true;return t}
const drop=t=>{if(t&&t!==blank){t.dispose();if(t.image&&t.image.close)t.image.close()}};
const BL=new Map();const blob=u=>{if(!BL.has(u)){const p=(async()=>{for(let k=0;;k++){try{const r=await fetch(u);if(!r.ok)throw 0;return await r.blob()}catch(e){if(k>2)throw e;await new Promise(r=>setTimeout(r,500*(k+1)))}}})();BL.set(u,p);p.catch(()=>BL.delete(u))}return BL.get(u)};
const SEQ={};let vkey='';
function seqOf(k){const id=vkey+k;if(!SEQ[id])SEQ[id]={id,k,b:new Array(NF).fill(null),q:0,n:0,tx:new Map(),pend:new Set(),flow:null,asked:false};return SEQ[id]}
const mod=(a,n)=>((a%n)+n)%n;
/* the pictures travel in 12 parcels of 10, spread around the circle: the first parcel already gives the whole turn, each next one makes it finer */
const PKO=[0,6,3,9,1,7,4,10,2,8,5,11];
function pump(s){if(!s.o){const c=mod(Math.round(X.az/3),12);s.o=PKO.map(k=>(k+c)%12)}while(s.q<3&&s.o.length){const j=s.o.shift();s.q++;fetch(`q/${s.id}${j}.webp`).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>{const d=new DataView(b);let o=0,i=j;while(o+12<b.byteLength&&i<NF){const l=d.getUint32(o+4,true)+8;s.b[i]=new Blob([new Uint8Array(b,o,l)],{type:'image/webp'});s.n++;o+=l;i+=12}kick()}).catch(()=>{setTimeout(()=>{s.o.push(j);pump(s)},1500)}).finally(()=>{s.q--;pump(s)})}}
function openSeq(s){if(s.asked)return;s.asked=true;blob(`q/f${s.k}.webp`).then(b=>toTex(b)).then(t=>{s.flow=t;EXU['f'+s.k].value=t;kick()}).catch(()=>{});pump(s)}
const TIER={d:{t:[],go:0},n:{t:[],go:0}};
async function openTier(k){const S=TIER[k];if(S.go)return;S.go=1;for(const j of PKO){try{const t=await toTex(await blob(`q/l${k}${j}.webp`));while(dragging&&S.t.some(Boolean))await new Promise(r=>setTimeout(r,60));renderer.initTexture(t);if(t.image.close)t.image.close();BL.delete(`q/l${k}${j}.webp`);S.t[j]=t;kick()}catch(_){}await new Promise(r=>setTimeout(r,24))}}
const cellR=(v,i)=>{const k=Math.floor(i/12);v.set(.2,.5,(k%5)*.2,k>4?.5:0)};
const LRU=()=>app.clientWidth<900?(vkey==='p'?6:10):16;
function want(s,i){const b=s.b[i];if(!b||b===1)return;const t=s.tx.get(i);if(t){s.tx.delete(i);s.tx.set(i,t);return}if(s.pend.has(i)||s.pend.size>2)return;s.pend.add(i);toTex(b).then(t=>{renderer.initTexture(t);if(t.image.close)t.image.close();s.tx.set(i,t);s.pend.delete(i);const keep=new Set(['a0','a1','n0','n1'].map(k=>EXU[k].value));for(const[k,v]of s.tx){if(s.tx.size<=LRU())break;if(!keep.has(v)){s.tx.delete(k);drop(v)}}kick()},()=>{s.pend.delete(i)})}
let azD=1,azP=0,extDirty=true;const kick=()=>{extDirty=true};
let azV=0;/* degrees a second */
function pickPair(s,A,B,ci,ti){const p=mod(X.az/3,NF),i=Math.floor(p)%NF,j=(i+1)%NF,t=p-Math.floor(p),T_=vkey==='p'&&PHONE()?TIER[s.k]:null,ra=EXU[ci==='x'?'r0':'r2'].value,rb=EXU[ci==='x'?'r1':'r3'].value;
 const pair=(a,b)=>{EXU[A].value=a;EXU[B].value=b;EXU.c.value[ci]=i;EXU.c.value[ci==='x'?'y':'w']=j;EXU.t.value[ti]=t;EXU.hs.value[ti]=1;const R=ANG[s.k];if(ci==='x'){EXU.an.value.x=R[i];EXU.an.value.y=R[j]}else{EXU.an.value.z=R[i];EXU.an.value.w=R[j]}return true};
 if(!T_||azV<9){want(s,t<.5?i:j);want(s,t<.5?j:i)}
 if(!T_){for(let d=1;d<4;d++)want(s,mod(azD>0?j+d:i-d,NF));want(s,mod(azD>0?i-1:j+1,NF))}
 const a=s.tx.get(i),b=s.tx.get(j);if(a&&b&&s.flow){ra.set(1,1,0,0);rb.set(1,1,0,0);return pair(a,b)}
 if(T_&&s.flow){const la=T_.t[i%12],lb=T_.t[j%12];if(la&&lb){cellR(ra,i);cellR(rb,j);return pair(la,lb)}}
 let bk=-1,bd=99;for(const k of s.tx.keys()){const d=Math.min(mod(k-p,NF),mod(p-k,NF));if(d<bd){bd=d;bk=k}}
 if(T_){let lk=-1,ld_=99;for(let q=0;q<NF;q++){if(!T_.t[q%12])continue;const d=Math.min(mod(q-p,NF),mod(p-q,NF));if(d<ld_){ld_=d;lk=q}}if(lk>=0&&ld_<bd-.6){cellR(ra,lk);EXU[A].value=T_.t[lk%12];EXU.hs.value[ti]=0;return true}}
 if(bk<0)return false;ra.set(1,1,0,0);EXU[A].value=s.tx.get(bk);EXU.hs.value[ti]=0;return true}
const cl01=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),sst=(a,b,x)=>{const t=cl01((x-a)/(b-a));return t*t*(3-2*t)};
const nightOf=v=>Math.max(sst(.82,.95,v),1-sst(.08,.2,v)),noonOf=v=>sst(.24,.44,v)*(1-sst(.58,.78,v)),mornOf=v=>sst(.12,.2,v)*(1-sst(.24,.44,v));
let extReady=false,azW=0;
function placeT(){const w=app.clientWidth||1,h=app.clientHeight||1,as=w/h,vk=as<=.6?'p':'w';if(vk!==vkey){vkey=vk;if(vk==='p'&&PHONE())openTier('d');openSeq(seqOf('d'))}
 const a=(28.44+X.az)*Math.PI/180;camT.position.set(163.8*Math.sin(a),40,6+163.8*Math.cos(a));camT.lookAt(0,22,6);const R=16/9;camT.aspect=as;camT.fov=as>R?2*Math.atan(Math.tan(Math.PI/10)*R/as)*180/Math.PI:36;camT.updateProjectionMatrix();
 const e=camT.projectionMatrix.elements,ox=X.ox-(as<.58?Math.min(.13,.6/as-1.012)*X.z:0);X.sx=ox;for(let i=0;i<16;i+=4){e[i]=X.z*e[i]+ox*e[i+3];e[i+1]=X.z*e[i+1]+X.oy*e[i+3]}camT.projectionMatrixInverse.copy(camT.projectionMatrix).invert();camT.updateMatrixWorld();
 EXU.zo.value.set(X.z,ox,X.oy);EXU.sc.value.set(as>R?1:as/R,as>R?R/as:1);EXU.cr.value=vk==='p'?.3375:1}
function stepExt(){placeT();const d=X.az-azP;if(Math.abs(d)>.002)azD=Math.sign(d);azP=X.az;{const w=performance.now(),e=Math.max(8,w-azW);azW=w;azV+=(Math.abs(d)*1000/e-azV)*Math.min(1,e/90)}const nt=nightOf(tod),n=noonOf(tod),m=mornOf(tod);EXU.nt.value=nt;EXU.al.value=X.a;EXU.az.value=mod(X.az,360);
 EXU.gd.value.set(1+.02*n+.05*m,1+.06*n,1+.17*n+.09*m,.03*n+.03*m);let ok=true;
 if(nt<.999)ok=pickPair(seqOf('d'),'a0','a1','x','x')&&ok;if(nt>.001||todT>.82||todT<.2){const s=seqOf('n');if(vkey==='p'&&PHONE())openTier('n');openSeq(s);const r=pickPair(s,'n0','n1','z','y');if(nt>.001){if(!r){if(nt<1)EXU.nt.value=0;else ok=false}}}if(ok&&!extReady){extReady=true}return ok}
/* the building as a solid: every floor is a block that wears the photographs, so it can rise and open while the camera moves */
const BK={t0:{value:blank},t1:{value:blank},t2:{value:blank},t3:{value:blank},an:{value:new T.Vector4()},cr:EXU.cr,gd:EXU.gd,sl:{value:new T.Color()}};
const bkM=()=>new T.ShaderMaterial({uniforms:{...BK,al:{value:1},gl:{value:0},off:{value:0},tp:{value:1}},transparent:true,vertexShader:'uniform float off;varying vec3 P,N;void main(){vec4 w=modelMatrix*vec4(position,1.);P=w.xyz-vec3(0.,off,0.);N=normal;gl_Position=projectionMatrix*viewMatrix*w;}',
 fragmentShader:`precision highp float;varying vec3 P,N;uniform sampler2D t0,t1,t2,t3;uniform vec4 an,gd;uniform float al,gl,cr,tp;uniform vec3 sl;
vec2 pj(float a,vec3 P){a=radians(a+28.44);vec3 c=vec3(163.8*sin(a),40.,6.+163.8*cos(a)),f=normalize(vec3(0.,22.,6.)-c),r=normalize(cross(f,vec3(0.,1.,0.))),u=cross(r,f),v=P-c;float w=dot(v,f);return vec2((dot(v,r)/w/.3249197/1.7777778*.5)/cr+.5,.5-dot(v,u)/w/.3249197*.5);}
void main(){vec3 c;if(N.y>.5){if(tp<.5)discard;c=sl;}else if(N.y<-.5)c=sl*.7;else{if(N.z>.5)c=texture2D(t0,pj(an.x,P)).rgb;else if(N.x>.5)c=texture2D(t1,pj(an.y,P)).rgb;else if(N.z<-.5)c=texture2D(t2,pj(an.z,P)).rgb;else c=texture2D(t3,pj(an.w,P)).rgb;c=c*gd.rgb+gd.a*(1.-c);}
 c=mix(c,c*1.15+vec3(.24,.17,.06),gl);gl_FragColor=vec4(c,al);}`});
const block=new T.Group(),BKS=[];block.visible=false;world.add(block);
{const mk=(w,h,d,y,f,o)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),bkM());m.position.y=y+h/2;m.userData={y:y+h/2,f};m.renderOrder=6+o;block.add(m);BKS.push(m)};mk(TW+.7,BASE,TD+.7,0,-1,0);for(let f=0;f<FL;f++)mk(TW+.8,FH,TD+.8,floorY(f),f,f+1);mk(TW+.8,1.2,TD+.8,floorY(FL),FL,FL+1);mk(11,2.7,7,floorY(FL)+1.2,FL,FL+2)}
/* which photograph each side wears: the one on the screen for the sides in view, a frontal one for the others */
let sideT=[];
async function dressBlock(){const nt=nightOf(tod)>.5,k=nt?'n':'d',s=seqOf(k);const v=(28.44+X.az)*Math.PI/180,R=[];
 for(let i=0;i<4;i++){const a=i*Math.PI/2,on=Math.cos(v-a)>.2,q=mod((on?X.az:i*90-28.44)/3,NF);let b=-1,bd=99;for(let j=0;j<NF;j++){if(!s.b[j]||s.b[j]===1)continue;const d=Math.min(mod(j-q,NF),mod(q-j,NF));if(d<bd){bd=d;b=j}}R.push(b)}
 if(R.some(b=>b<0))return false;const U={};for(const b of new Set(R))U[b]=await toTex(s.b[b]);undress();sideT=Object.values(U);sideT.forEach(t=>{renderer.initTexture(t);if(t.image.close)t.image.close()});
 R.forEach((b,i)=>{BK['t'+i].value=U[b];BK.an.value.setComponent(i,ANG[k][b])});const g=nt?.26:.8;BK.sl.value.r=g;BK.sl.value.g=g*(nt?.98:.96);BK.sl.value.b=g*(nt?1.12:.89);return true}
function undress(){for(let i=0;i<4;i++)BK['t'+i].value=blank;sideT.forEach(drop);sideT=[]}
/* o: 0 closed, 1 open. Floors above rise one after another and fade, the chosen floor gives up its walls, the ones below step back at the end */
function openBlock(o,glow){for(const m of BKS){const f=m.userData.f,u=m.material.uniforms;let y=0,a=1;if(f>sel){const k=f-sel,p=sst(.03*Math.min(k,6)*0,1,o);y=p*(24+k*3.4)*(1-.0);a=1-sst(.18,.78,o)}else if(f===sel)a=1-sst(.2,.66,o);else a=1-sst(.6,.95,o);
  m.position.y=m.userData.y+y;u.off.value=y;u.al.value=a;u.gl.value=f===sel?glow:0;u.tp.value=f<sel-1?0:1;m.visible=a>.005}}
/* the residence sits in the front-right quarter of the chosen floor */
const aptRoot=new T.Group();aptRoot.visible=false;world.add(aptRoot);
function placeApt(f){aptRoot.position.set(-TW/2+aptW/2,floorY(f)+.32,TD/2-aptD/2);hall.position.set(-aptRoot.position.x,0,-aptRoot.position.z);aptRoot.updateMatrixWorld(true)}
/* what the windows look out on: two full panoramas, one for the lower floors and one for the upper */
const DOM={d:{value:blank},n:{value:blank},nt:{value:0},k:{value:0},gd:EXU.gd,g:{value:GREEN}};
const dome=new T.Mesh(new T.SphereGeometry(60,48,24),new T.ShaderMaterial({uniforms:DOM,side:T.BackSide,depthWrite:false,depthTest:false,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`precision highp float;varying vec3 d;uniform sampler2D d_,n;uniform float nt,k;uniform vec4 gd;uniform vec3 g;void main(){vec3 v=normalize(d);vec2 u=vec2(.5+atan(-v.x,v.z)*.15915494,clamp(((-asin(v.y)+1.346796)*.15915494*4096.-491.)/1024.,.002,.998));vec3 a=texture2D(d_,u).rgb,b=texture2D(n,u).rgb;a=a*gd.rgb+gd.a*(1.-a);gl_FragColor=vec4(mix(g,mix(a,b,nt),k),1.);}`.replace(/d_/g,'dd')}));DOM.dd=DOM.d;dome.renderOrder=-20;dome.frustumCulled=false;world.add(dome);
const PD=()=>PHONE()?'m':'p';
const PMAX=()=>Math.min(renderer.capabilities.maxTextureSize,(navigator.deviceMemory&&navigator.deviceMemory<4)?4096:6144);
const PH=new Map();/* photographs on the card, by name */
function photo(n){if(PH.has(n))return PH.get(n);const p=blob(`${PD()}/${n}.webp`).then(b=>toTex(b,PMAX())).then(t=>{t.wrapS=T.RepeatWrapping;t.needsUpdate=true;renderer.initTexture(t);if(t.image.close)t.image.close();p.t=t;return t});PH.set(n,p);p.catch(()=>PH.delete(n));return p}
function restExt(){if(app.clientWidth>900)return;const k=new Set(['a0','a1','n0','n1'].map(k=>EXU[k].value));for(const s of Object.values(SEQ))for(const[i,t]of s.tx)if(!k.has(t)){s.tx.delete(i);drop(t)}}
function forget(keep){for(const[n,p]of PH){if(keep.has(n)||!p.t)continue;PH.delete(n);drop(p.t)}}
const NIGHTS=new Set(['p2_1','p2_2','p2_3','p3_2','p3_3','p3_4','p3_5','p3_2f']),OUTD=new Set(['p2_5','p3_6','p3_11']);
/* projection of photographs on the model: two standing points inside, four views of the plan */
const zeroCube=(()=>{const f=()=>{const c=document.createElement('canvas');c.width=c.height=1;return c};const t=new T.CubeTexture([f(),f(),f(),f(),f(),f()]);t.needsUpdate=true;return t})();
const PJU={pA:{value:blank},pAn:{value:blank},pB:{value:blank},pBn:{value:blank},zA:{value:zeroCube},zB:{value:zeroCube},oA:{value:new T.Vector4(0,-99,0,0)},oB:{value:new T.Vector4(0,-99,0,0)},gA:{value:new T.Vector3(1,1,1)},gB:{value:new T.Vector3(1,1,1)},wB:{value:0},nt:{value:0},nn:{value:0},uDoll:{value:1},pD:{value:blank},zD:{value:blank},vM:{value:[0,1,2,3].map(()=>new T.Matrix4())},vP:{value:[0,1,2,3].map(()=>new T.Vector3())},vI:{value:new T.Vector4(0,1,2,3)},vW:{value:new T.Vector4(1,0,0,0)},gD:{value:new T.Vector3(1,1,1)}};
const PJV='varying vec3 vP;';
const PJF=`uniform sampler2D pA,pAn,pB,pBn,pD,zD;uniform samplerCube zA,zB;uniform vec4 oA,oB,vW;uniform vec3 gA,gB,gD;uniform float wB,nt,nn,uDoll;uniform ivec4 vI;uniform mat4 vM[4];uniform vec3 vO[4];
float unz(vec4 z){return (z.r*255.+z.g)/255.*64.;}
float seeC(samplerCube z,vec3 d,float l){float b=.035+l*.012,s=0.;vec3 a=abs(d);vec3 t=normalize(cross(d,a.y>.8*l?vec3(1.,0.,0.):vec3(0.,1.,0.)))*l*.0022,w=normalize(cross(d,t))*l*.0022;s+=step(l,unz(textureCube(z,d+t+w))+b);s+=step(l,unz(textureCube(z,d+t-w))+b);s+=step(l,unz(textureCube(z,d-t+w))+b);s+=step(l,unz(textureCube(z,d-t-w))+b);return s*.25;}
vec3 look(sampler2D p,sampler2D pn,samplerCube z,vec4 o,vec3 g,out float w){vec3 d=vP-o.xyz;float l=length(d),y=o.w,s=sin(y),c=cos(y);vec3 e=d/l;float la=asin(clamp(e.y,-1.,1.));vec2 u=vec2(.5+atan(dot(e.xz,vec2(-c,s)),dot(e.xz,vec2(s,c)))*.15915494,.5-la*.15915494/.42871);float in_=1.-smoothstep(1.27,1.335,abs(la));u.y=clamp(u.y,.004,.996);w=seeC(z,d,l)*mix(.02,1.,in_);vec3 q=textureLod(p,u,0.).rgb*g;if(nt>.001)q=mix(q,textureLod(pn,u,0.).rgb*g,nt);return q;}
float cov;vec3 ph0(){cov=1.;vec3 r=vec3(0.);float c0=1.;
 if(uDoll<.999){float a=0.,b=0.;vec3 ca=vec3(0.),cb=vec3(0.);if(wB<.999)ca=look(pA,pAn,zA,oA,gA,a);if(wB>.001)cb=look(pB,pBn,zB,oB,gB,b);a*=1.-wB;b*=wB;float s=a+b;r=(ca*a+cb*b)/max(s,1e-4);c0=smoothstep(.0,.02,s);}
 if(uDoll>.001){vec3 q=vec3(0.);float s=0.;for(int m=0;m<4;m++){int i=m==0?vI.x:m==1?vI.y:m==2?vI.z:vI.w;float vw=m==0?vW.x:m==1?vW.y:m==2?vW.z:vW.w;if(vw<.002&&s>.0035)break;vec4 h=vM[i]*vec4(vP,1.);vec2 n=h.xy/h.w*.5+.5;vec2 c=vec2(float(i-(i/2)*2),float(i/2));float l=distance(vP,vO[i]);vec2 zq=(n+c)*.5;float e0=l-unz(textureLod(zD,zq,0.)),v0=1.-smoothstep(.13,.28,e0),wd=0.;
   if(v0>0.){float e=max(max(l-unz(textureLod(zD,zq+vec2(.0012,.0007),0.)),l-unz(textureLod(zD,zq+vec2(-.0007,.0012),0.))),max(l-unz(textureLod(zD,zq+vec2(-.0012,-.0007),0.)),l-unz(textureLod(zD,zq+vec2(.0007,-.0012),0.))));wd=1.-smoothstep(.17,.32,e);}
   float k=v0*(wd*(vw+.006)+(vw+.05)*.004)+(vw+.05)*.0000006*(1.-smoothstep(.15,.4,e0));q+=k*textureLod(pD,(vec2(n.x,1.-n.y)+c)*.5,0.).rgb;s+=k;}
  float c1=smoothstep(.0,.00000002,s);r=mix(r,q/max(s,1e-9)*gD,uDoll);cov=mix(c0,c1,uDoll);}else cov=c0;
 return r;}
vec3 under(vec3 b,vec3 p){vec3 d=mix(vec3(.66,.57,.47),b*vec3(.93,.9,.86),smoothstep(.15,.4,dot(b,vec3(.33))))*gD;return mix(mix(b,d,uDoll),p,cov);}
`;
PJU.vO=PJU.vP;delete PJU.vP;
/* plain painted parts (wall tops, stair hall) */
const PMF=c=>{const k=new T.Color(c);return new T.ShaderMaterial({uniforms:{...PJU,col:{value:k}},vertexShader:PJV+'varying vec3 vN;void main(){vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'precision highp float;precision highp int;varying vec3 vP,vN;uniform vec3 col;\n'+PJF+'void main(){float s=.78+.16*abs(vN.z)+.1*max(vN.y,0.);vec3 q=ph0();gl_FragColor=vec4(under(pow(col,vec3(1./2.2))*s,q),1.);}'})};
/* distances, drawn once for each photograph so that it only lands on what it really shows */
const DM=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{c:{value:new T.Vector3()}},vertexShader:'varying vec3 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'precision highp float;varying vec3 p;uniform vec3 c;void main(){float d=clamp(distance(p,c)/64.,0.,.9999)*255.;float h=floor(d);gl_FragColor=vec4(h/255.,d-h,0.,1.);}'});
const rtO={minFilter:T.NearestFilter,magFilter:T.NearestFilter,generateMipmaps:false,type:T.UnsignedByteType,format:T.RGBAFormat,encoding:T.LinearEncoding};
const CUB=[0,1].map(()=>{const r=new T.WebGLCubeRenderTarget(PHONE()?640:1024,rtO);return {r,c:new T.CubeCamera(.05,64,r),key:''}});
function depthPass(fn,ceilOn){const hid=[],cv_=ceil.visible,hv=hall.visible,av=aptRoot.visible;aptGroup.traverse(o=>{if((o.isMesh||o.isSprite)&&o.visible&&(o.material===paneM||o.userData.nz)){hid.push(o);o.visible=false}});markers.forEach(m=>{if(m.o.visible){hid.push(m.o);m.o.visible=false}});[dome,cursorR].forEach(o=>{if(o.visible){hid.push(o);o.visible=false}});
 ceil.visible=ceilOn;hall.visible=ceilOn;aptRoot.visible=true;const oc=new T.Color();renderer.getClearColor(oc);const tm=renderer.toneMapping,rt=renderer.getRenderTarget(),oe=renderer.outputEncoding;renderer.toneMapping=T.NoToneMapping;renderer.setClearColor(0xffffff,1);world.overrideMaterial=DM;world.updateMatrixWorld(true);
 try{fn()}finally{world.overrideMaterial=null;renderer.setClearColor(oc,1);renderer.toneMapping=tm;renderer.setRenderTarget(rt);hid.forEach(o=>o.visible=true);ceil.visible=cv_;hall.visible=hv;aptRoot.visible=av}}
let cubN=0;
const DOLL={};
const DV={p2:{R:9.72},p3:{R:11.666667}};
async function dollReady(key){const t=await photo(key+'_doll');let D=DOLL[key];if(!D){D=DOLL[key]={rt:new T.WebGLRenderTarget(2048,2048,rtO),f:-1,cams:[0,1,2,3].map(i=>{const c=new T.PerspectiveCamera(30,1,1,64),az=(-24.27+90*i)*Math.PI/180,el=(i?47:40.6)*Math.PI/180,d=DV[key].R*2.75;c.userData.o=[d*Math.cos(el)*Math.sin(az),.6+d*Math.sin(el),d*Math.cos(el)*Math.cos(az)];return c})}}
 const U=aptRoot.position;D.cams.forEach((c,i)=>{const o=c.userData.o;c.position.set(U.x+o[0],U.y+o[1],U.z+o[2]);c.lookAt(U.x,U.y+.6,U.z);c.updateMatrixWorld();c.updateProjectionMatrix();PJU.vM.value[i].multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);PJU.vO.value[i].copy(c.position)});
 if(D.f<0){D.f=1;depthPass(()=>{const a=renderer.autoClear;D.rt.scissorTest=true;renderer.setRenderTarget(D.rt);D.cams.forEach((c,i)=>{D.rt.viewport.set((i%2)*1024,(i>>1)*1024,1024,1024);D.rt.scissor.set((i%2)*1024,(i>>1)*1024,1024,1024);DM.uniforms.c.value.copy(c.position);renderer.setRenderTarget(D.rt);renderer.clear();renderer.render(world,c)});renderer.autoClear=a},false)}
 PJU.pD.value=t;PJU.zD.value=D.rt.texture}
/* a standing point: name of its photograph, position, direction */
let spA=null,spB=null;
const spotOf=(i,sd)=>{const o=side;side=sd;const r=roomPose(i);side=o;const nm=plan.key+'_'+i+(sd?'f':'');return {n:nm,p:r.pos,y:Math.atan2(r.tg.x-r.pos.x,r.tg.z-r.pos.z)}};
const nightOn=()=>nightOf(todT)>.001;
async function loadSpot(s){const j=[photo(s.n)];if(NIGHTS.has(s.n)&&nightOn())j.push(photo(s.n+'n'));await Promise.all(j);await loadOut();return s}
async function loadOut(){const h=sel>=6?'o_hi':'o_lo',j=[photo(h)];if(nightOn())j.push(photo(h+'n'));await Promise.all(j);DOM.k_=h}
function setSpot(sl,s){const C=CUB.find(c=>c!==(sl==='A'?(spB&&spB.C):(spA&&spA.C)))||CUB[0];s.C=C;C.c.position.copy(s.p);depthPass(()=>{DM.uniforms.c.value.copy(s.p);world.add(C.c);C.c.updateMatrixWorld(true);C.c.update(renderer,world);world.remove(C.c)},true);if(sl==='A')spA=s;else spB=s;bindSpots()}
function bindSpots(){const nt=nightOf(tod);PJU.nt.value=nt;const g=(s,v)=>{const N=NIGHTS.has(s.n)&&PH.get(s.n+'n')&&PH.get(s.n+'n').t;if(N||nt<.001)v.set(1,1,1);else if(OUTD.has(s.n))v.set(mixT(1,.30,nt),mixT(1,.33,nt),mixT(1,.46,nt));else v.set(mixT(1,.86,nt),mixT(1,.79,nt),mixT(1,.70,nt))};
 for(const[s,L]of[[spA,'A'],[spB,'B']]){if(!s)continue;const d=PH.get(s.n),n=PH.get(s.n+'n');if(!d||!d.t)continue;PJU['p'+L].value=d.t;PJU['p'+L+'n'].value=n&&n.t?n.t:d.t;PJU['z'+L].value=s.C.r.texture;PJU['o'+L].value.set(s.p.x,s.p.y,s.p.z,s.y);g(s,PJU['g'+L].value)}
 const h=DOM.k_;if(h){const d=PH.get(h),n=PH.get(h+'n');if(d&&d.t)DOM.d.value=d.t;if(n&&n.t)DOM.n.value=n.t;DOM.nt.value=n&&n.t?nt:0;DOM.dd=DOM.d}
 PJU.gD.value.set(mixT(1,.84,nt),mixT(1,.78,nt),mixT(1,.74,nt))}
function settle(){if(spB){spA=spB;spB=null}PJU.wB.value=0;bindSpots();const k=new Set([spA&&spA.n,spA&&spA.n+'n',sel>=6?'o_hi':'o_lo',sel>=6?'o_hin':'o_lon',plan.key+'_doll']);if(app.clientWidth>900)for(const n of PH.keys())if(PH.size<9)k.add(n);forget(k)}
function ahead(){const k=plan.key;let i=0;const go=()=>{if(plan.key!==k||i>=plan.walk.length)return;const n=`${k}_${i++}`;blob(`${PD()}/${n}.webp`).then(()=>nightOn()&&NIGHTS.has(n)?blob(`${PD()}/${n}n.webp`):0).then(go,go)};blob(PD()+'/'+(sel>=6?'o_hi':'o_lo')+'.webp').then(go,go)}

const roomsEl=document.getElementById('roomTabs');
let aptW=10,aptD=10,TURN=1;
/* lift hall behind the front door */
const hall=new T.Group();aptRoot.add(hall);{const st=PMF('#cfc8bb'),wl=PMF('#e3dccf'),lf=PMF('#aab1b3'),hb=PMF('#1c1e22'),hg=PMF('#c9a45c');
 add(hall,new T.BoxGeometry(12.5,.3,8.6),st,-3,-.17,1.35,false);add(hall,new T.BoxGeometry(9,H,.2),wl,-4.2,H/2,-2.9);add(hall,new T.BoxGeometry(.2,H,4),wl,3.2,H/2,-1);
 for(const x of[-6.4,-3.6]){add(hall,new T.BoxGeometry(1.25,2.2,.06),lf,x,1.1,-2.78,false);add(hall,new T.BoxGeometry(.02,2.2,.07),hb,x,1.1,-2.77,false);add(hall,new T.BoxGeometry(.12,.22,.05),hg,x+.85,1.15,-2.78,false)}
 for(let i=0;i<9;i++)add(hall,new T.BoxGeometry(1.2,.16,.28),st,1.2,.08+i*.16,-2.2+i*.28)}
/* ---------- the residence: modelled in Blender, light and shadow computed there and stored with the model.
   Four light layers (sky, lamps, morning sun, evening sun) are mixed live by the time of day ---------- */
const APT={},IMU={uSky:{value:new T.Color()},uS0:{value:new T.Color()},uS1:{value:new T.Color()},uLamp:{value:new T.Color()},uEm:{value:new T.Color()},uK:{value:1},uCeil:{value:1}},TXC=new Map(),TL=new T.TextureLoader();
const loadTex=(u,o={})=>{if(!TXC.has(u))TXC.set(u,new Promise((ok,no)=>TL.load(u,t=>{t.flipY=false;t.encoding=T.LinearEncoding;if(o.rep){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8}if(o.lm){t.anisotropy=4}ok(t)},undefined,no)));return TXC.get(u)};
const imat=(A,kind,tex,ceilP)=>{const u={...IMU,...PJU,rS:{value:A.h.rs},rL:{value:A.h.rl},rU:{value:A.h.ru},eS:{value:A.env[0]},eL:{value:A.env[1]},rE:{value:A.h.re}},d={};if(tex){u.uT={value:tex};d.TEX=1}if(kind==='flat'){u.lS={value:A.lm[0]};u.lL={value:A.lm[1]};u.lU={value:A.lm[2]};d.LM=1}if(kind==='em')d.EM=1;if(ceilP)d.CEIL=1;
 return new T.ShaderMaterial({uniforms:u,defines:d,transparent:!!ceilP,vertexShader:`attribute vec4 aC;varying vec4 vC;varying vec3 vN,vP;varying vec2 vU;uniform float uK;
#ifdef LM
attribute vec2 aL;varying vec2 vL;
#else
attribute vec4 aS,aA;varying vec4 vS,vA;
#endif
void main(){vC=aC;vU=uv*16.;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;
#ifdef LM
vL=aL;
#else
vS=aS;vA=aA;
#endif
gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`precision highp float;precision highp int;varying vec4 vC;varying vec3 vN,vP;varying vec2 vU;uniform vec3 uSky,uS0,uS1,uLamp,uEm;uniform float rS,rL,rU,rE,uCeil;uniform sampler2D eS,eL;
#ifdef TEX
uniform sampler2D uT;
#endif
#ifdef LM
varying vec2 vL;uniform sampler2D lS,lL,lU;
#else
varying vec4 vS,vA;
#endif
vec3 sq(vec3 a){return a*a;}
${PJF}
void main(){vec3 q0=ph0();if(cov>.985){gl_FragColor=vec4(q0,1.);
#ifdef CEIL
gl_FragColor.a=uCeil;
#endif
return;}
#ifdef EM
gl_FragColor=vec4(uEm*pow(vC.rgb,vec3(2.2)),1.);
#else
vec3 b=pow(vC.rgb,vec3(2.2));
#ifdef TEX
b*=pow(texture2D(uT,vU).rgb,vec3(2.2));
#endif
float me=step(.5,vC.a),ro=fract(vC.a*2.*.998);
#ifdef LM
vec3 s=sq(texture2D(lS,vL).rgb)*rS,l=sq(texture2D(lL,vL).rgb)*rL,u=sq(texture2D(lU,vL).rgb)*rU;
#else
vec3 s=sq(vS.rgb)*rS,l=sq(vA.rgb)*rL,u=sq(vec3(vS.a,vA.a,0.))*rU;
#endif
vec3 e=s*uSky+l*uLamp+u.x*uS0+u.y*uS1;
vec3 V=normalize(cameraPosition-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;float nv=max(dot(N,V),0.);vec3 R=reflect(-V,N);
vec2 q=vec2(atan(R.z,R.x)*.15915494+.5,acos(clamp(R.y,-1.,1.))*.31830989);float L=ro*6.5;
#ifdef GL_EXT_shader_texture_lod
vec3 a=sq(texture2DLodEXT(eS,q,L).rgb)*uSky,c=sq(texture2DLodEXT(eL,q,L).rgb)*uLamp;
#else
vec3 a=sq(textureLod(eS,q,L).rgb)*uSky,c=sq(textureLod(eL,q,L).rgb)*uLamp;
#endif
vec3 F0=mix(vec3(.04),b,me),F=F0+(max(vec3(1.-ro),F0)-F0)*pow(1.-nv,5.);float occ=clamp(dot(e,vec3(.33))*1.6+.12,0.,1.);
vec3 col=b*e*(1.-me*.62)+(a+c)*rE*F*occ*(1.-ro*.35);
gl_FragColor=vec4(col,1.);
#ifdef CEIL
gl_FragColor.a=uCeil;
#endif
#endif
#include <tonemapping_fragment>
#include <encodings_fragment>
gl_FragColor.rgb=under(gl_FragColor.rgb,q0);
}`})};
async function gunz(b){if(window.DecompressionStream)return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());if(!window.fflate)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/fflate@0.8.2/umd/index.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)});return fflate.gunzipSync(new Uint8Array(b))}
function loadApt(key){if(APT[key])return APT[key];const p=(async()=>{
 const [hr,...im]=await Promise.all([fetch(`apt/${key}.json`).then(r=>{if(!r.ok)throw 0;return r.json()}).then(j=>{const b=atob(j.model),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}),...['sky','lamp','sun'].map(n=>loadTex(`apt/${key}_${n}.webp`,{lm:1})),...['es','el'].map(n=>loadTex(`apt/${key}_${n}.webp`))]);
 const raw=await gunz(hr),dv=new DataView(raw.buffer),hl=dv.getUint32(0,true),h=JSON.parse(new TextDecoder().decode(raw.subarray(4,4+hl)));let o=4+hl;
 /* byte planes with running differences, one stream for each component */
 const rd=(n,c,B,bytes)=>{const A=new B(n*c),out=new Uint8Array(A.buffer);for(let k=0;k<c;k++){const lo=raw.subarray(o,o+n);o+=n;if(bytes===1){let v=0;for(let i=0;i<n;i++){v=v+lo[i]&255;out[i*c+k]=v}}else{const hi=raw.subarray(o,o+n);o+=n;let v=0;for(let i=0;i<n;i++){v=v+(lo[i]|hi[i]<<8)&65535;A[i*c+k]=v}}}return A};
 const A={h,lm:im.slice(0,3),env:im.slice(3)};A.parts=[];
 for(const g of h.groups){const n=g.v,q=new T.BufferGeometry(),at=(nm,arr,c,nrm)=>q.setAttribute(nm,new T.BufferAttribute(arr,c,nrm));at('position',rd(n,4,Int16Array,2),4,true);at('normal',rd(n,4,Int8Array,1),4,true);at('uv',rd(n,2,Int16Array,2),2,true);at('aC',rd(n,4,Uint8Array,1),4,true);if(g.k==='flat')at('aL',rd(n,2,Uint16Array,2),2,true);else{at('aS',rd(n,4,Uint8Array,1),4,true);at('aA',rd(n,4,Uint8Array,1),4,true)}
  const ix=new Uint32Array(g.i);let v=0;const p=[0,1,2,3].map(()=>{const s=raw.subarray(o,o+g.i);o+=g.i;return s});for(let i=0;i<g.i;i++){v=v+(p[0][i]|p[1][i]<<8|p[2][i]<<16|p[3][i]<<24)|0;ix[i]=v}q.setIndex(new T.BufferAttribute(n<65536?new Uint16Array(ix):ix,1));
  const t=g.t?await loadTex(`apt/t_${g.t}.webp`,{rep:1}):null,m=new T.Mesh(q,g.k==='glass'?paneM:imat(A,g.k,t,g.c));m.scale.setScalar(h.R);m.frustumCulled=false;m.raycast=()=>{};m.userData.c=g.c;if(g.k==='glass')m.renderOrder=3;if(g.c)m.renderOrder=1;A.parts.push(m)}
 return A})();APT[key]=p;p.then(a=>APT[key].ready=a,()=>{delete APT[key]});return p}
function setPlan(key){plan=PLANS[key];plan.key=key;S=plan.s;const all=[...plan.walls,...plan.wins,...plan.paras];let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const r of all){a=Math.min(a,r[0]);b=Math.min(b,r[1]);c=Math.max(c,r[2]);d=Math.max(d,r[3])}cx=(a+c)/2;cz=(b+d)/2;aptW=(c-a)/S;aptD=(d-b)/S}
const PROX=new T.MeshBasicMaterial(),HOME={};
/* each residence is put together once and then only shown again, so changing floors never rebuilds anything */
function attachApt(H_){const A=APT[H_.key]&&APT[H_.key].ready;if(!A)return false;for(const m of A.parts){const to=m.userData.c?H_.ceil:H_.g;if(m.parent!==to)to.add(m);m.visible=true}return true}
const CAPM=PMF('#ece6da');
function buildApt(key){
 if(aptGroup)aptRoot.remove(aptGroup);const old=HOME[key];
 if(old){setPlan(key);aptGroup=old.g;ceil=old.ceil;TURN=old.turn;NAV=old.nav;FARP=old.far;markers=old.markers;aptSize=old.size;aptRoot.add(aptGroup);ceil.visible=ceilMat.opacity>.01;attachApt(old);fillRooms();return}
 setPlan(key);
 const g=new T.Group();aptGroup=g;g.userData.key=key;aptRoot.add(g);TURN=plan.turn?-1:1;g.rotation.y=plan.turn?Math.PI:0;const w0=aptW,d0=aptD;
 /* unseen boxes answer taps, so the detailed model is never searched */
 const px=new T.Group();px.visible=false;g.add(px);for(const r of[...plan.wood,...plan.tile,...plan.deck])boxR(px,r,0,.02,PROX);for(const r of plan.walls)boxR(px,r,0,H,PROX);for(const r of plan.wins)boxR(px,r,0,.5,PROX);for(const r of plan.paras)boxR(px,r,0,1,PROX);
 for(const f of plan.furn)if(f[1][2]>0&&!['rug','leaf','upper','panel','art'].includes(f[0]))boxR(px,f[1],0,f[0]==='wardrobe'||f[0]==='closet'||f[0]==='shelf'||f[0]==='shower'||f[0]==='fridge'?2.4:f[0]==='bed'||f[0]==='coffee'?.5:.8,PROX);
 {const caps=[];for(const r of[...plan.walls,...plan.wins,...(plan.doors||[]),...plan.paras])caps.push(boxR(g,r,H,.03,CAPM,0,false));fuse(g,caps)}
 ceil=new T.Group();ceil.visible=false;g.add(ceil);
 buildNav();stepBack();findFar();buildMarkers(g);aptSize=Math.max(w0,d0);HOME[key]={key,g,ceil,turn:TURN,nav:NAV,far:FARP,markers,size:aptSize};attachApt(HOME[key]);fillRooms();
}
function fillRooms(){
 roomsEl.innerHTML=plan.walk.map((w,i)=>`<button type="button" data-room="${i}">${w[0]}</button>`).join('');
 roomsEl.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>goRoom(+b.dataset.room)));
 document.getElementById('roomList').innerHTML=plan.walk.map((w,i)=>`<li><button type="button" data-room="${i}"><span>${w[0]}</span><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 3l5 5-5 5"/></svg></button></li>`).join('');
 document.querySelectorAll('#roomList button').forEach(b=>b.addEventListener('click',()=>goRoom(+b.dataset.room)));
}
let aptSize=10,NAV=null,markers=[],free=null;
const mkRingG=new T.RingGeometry(.2,.27,40),mkDotG=new T.CircleGeometry(.2,32);
function buildMarkers(g){markers=[];const mg=new T.Group();g.add(mg);
 plan.walk.forEach((w,i)=>{const [x,z]=P(w[1][0],w[1][1]);const o=new T.Group();o.position.set(x,.06,z);
  const rm=new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:0,depthWrite:false}),dmM=new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:0,depthWrite:false});
  const ring=new T.Mesh(mkRingG,rm),dot=new T.Mesh(mkDotG,dmM),hit=new T.Mesh(new T.CircleGeometry(.6,16),new T.MeshBasicMaterial({visible:false}));
  [ring,dot,hit].forEach(m=>{m.rotation.x=-Math.PI/2;o.add(m)});dot.position.y=-.005;hit.userData.room=i;mg.add(o);markers.push({o,rm,dmM,hit,i,a:0})})}
function buildNav(){const S_=plan.s,mW=.11*S_,mF=.08*S_,ex=.06*S_;
 const fl=[...plan.wood,...plan.tile,...plan.deck].map(r=>[r[0]-ex,r[1]-ex,r[2]+ex,r[3]+ex]);
 const bl=[...plan.walls,...plan.wins,...plan.paras].map(r=>[r[0]-mW,r[1]-mW,r[2]+mW,r[3]+mW]);
 const skip=new Set(['leaf','upper','rug','panel','art','pendant','plant','lamp','tv','chair','dchair','outchair','outtable']);
 for(const f of plan.furn){const r=f[1];if(skip.has(f[0])||!(r[2]>0))continue;bl.push([r[0]-mF,r[1]-mF,r[2]+mF,r[3]+mF])}
 const ok=(x,z)=>fl.some(r=>x>=r[0]&&x<=r[2]&&z>=r[1]&&z<=r[3])&&!bl.some(r=>x>r[0]&&x<r[2]&&z>r[1]&&z<r[3]);
 const st=.06*S_;
 const clear=(a,b,ta,tb)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(L/st));for(let k=0;k<=n;k++){const u=k/n,d0=u*L,d1=(1-u)*L;if(d0<ta||d1<tb)continue;if(!ok(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u))return false}return true};
 const gs=.28*S_;let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const r of fl){x0=Math.min(x0,r[0]);z0=Math.min(z0,r[1]);x1=Math.max(x1,r[2]);z1=Math.max(z1,r[3])}
 const nx=Math.ceil((x1-x0)/gs)+1,nz=Math.ceil((z1-z0)/gs)+1,cell=(i,j)=>[x0+i*gs,z0+j*gs],okc=new Uint8Array(nx*nz);
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const c=cell(i,j);okc[i*nz+j]=ok(c[0],c[1])?1:0}
 function nearest(p,tol){let best=-1,bd=1e9;for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){if(!okc[i*nz+j])continue;const c=cell(i,j),d=Math.hypot(c[0]-p[0],c[1]-p[1]);if(d<bd&&d<2.2*S_&&clear(p,c,tol,0)){bd=d;best=i*nz+j}}return best}
 function path(a,b){const ta=ok(a[0],a[1])?0:.45*S_,tb=ok(b[0],b[1])?0:.45*S_;if(clear(a,b,ta,tb))return [a,b];
  const s0=nearest(a,ta),g0=nearest(b,tb);if(s0<0||g0<0)return null;
  const N=nx*nz,gsc=new Float32Array(N).fill(1e9),came=new Int32Array(N).fill(-1),done=new Uint8Array(N),open=[s0];gsc[s0]=0;const gx=Math.floor(g0/nz),gz=g0%nz;
  const h=k=>Math.hypot(Math.floor(k/nz)-gx,k%nz-gz);
  while(open.length){let bi=0;for(let q=1;q<open.length;q++)if(gsc[open[q]]+h(open[q])<gsc[open[bi]]+h(open[bi]))bi=q;const k=open.splice(bi,1)[0];if(k===g0)break;if(done[k])continue;done[k]=1;const ki=Math.floor(k/nz),kj=k%nz;
   for(let di=-1;di<=1;di++)for(let dj=-1;dj<=1;dj++){if(!di&&!dj)continue;const ni=ki+di,nj=kj+dj;if(ni<0||nj<0||ni>=nx||nj>=nz)continue;const nk=ni*nz+nj;if(!okc[nk]||done[nk])continue;if(di&&dj&&!clear(cell(ki,kj),cell(ni,nj),0,0))continue;const ng=gsc[k]+(di&&dj?1.414:1);if(ng<gsc[nk]){gsc[nk]=ng;came[nk]=k;open.push(nk)}}}
  if(came[g0]<0&&g0!==s0)return null;const pts=[b];for(let k=g0;k>=0;k=came[k]){pts.push(cell(Math.floor(k/nz),k%nz));if(k===s0)break}pts.push(a);pts.reverse();
  const out=[pts[0]];let i=0;while(i<pts.length-1){let j=pts.length-1;for(;j>i+1;j--){if(clear(pts[i],pts[j],i===0?ta:0,j===pts.length-1?tb:0))break}out.push(pts[j]);i=j}return out}
 function snap(p){if(ok(p[0],p[1]))return p;let best=null,bd=.9*S_;for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){if(!okc[i*nz+j])continue;const c=cell(i,j),d=Math.hypot(c[0]-p[0],c[1]-p[1]);if(d<bd){bd=d;best=c}}return best}
 NAV={ok,path,snap}}
/* stand as far back as the room allows, like a photographer with an ultra-wide lens */
function stepBack(){if(plan.back)return;plan.back=true;const ds=(plan.doors||[]),bl=[...plan.walls,...plan.wins,...plan.paras];for(const w of plan.walk){if(w[4]&&w[4].d)continue;const L=Math.hypot(w[2][0]-w[1][0],w[2][1]-w[1][1])||1,dx=(w[2][0]-w[1][0])/L,dz=(w[2][1]-w[1][1])/L;let b=w[1];for(let d=.08*S;d<1.5*S;d+=.08*S){const x=w[1][0]-dx*d,z=w[1][1]-dz*d;if(!NAV.ok(x,z)||ds.some(r=>x>r[0]-.25*S&&x<r[2]+.25*S&&z>r[1]-.25*S&&z<r[3]+.25*S)||bl.some(r=>x>r[0]-.2*S&&x<r[2]+.2*S&&z>r[1]-.2*S&&z<r[3]+.2*S))break;b=[x,z]}w[1]=b}}
function findFar(){const bl=[...plan.walls,...plan.wins,...plan.paras,...(plan.doors||[])],hit=(x,z)=>bl.some(r=>x>r[0]-2&&x<r[2]+2&&z>r[1]-2&&z<r[3]+2);
 const hand={p2:{'Үүдний хэсэг':[[905,1000],[1185,935]],'Гал тогоо':[[1125,1366],[915,1110]]},p3:{'Коридор':[[590,892],[760,888]],'Гал тогоо':[[938,990],[1120,905]]}}[plan===PLANS.p2?'p2':'p3'];
  FARP=plan.walk.map(w=>{const hd=hand[w[0]];if(hd)return [NAV.snap(hd[0])||hd[0],hd[1]];const [ax,az]=w[1],fl=Math.hypot(w[2][0]-ax,w[2][1]-az)||1,fx=(w[2][0]-ax)/fl,fz=(w[2][1]-az)/fl;const cand=[];
  for(let q=0;q<72;q++){const t=q/72*Math.PI*2,c=Math.cos(t),v=Math.sin(t);for(let d=.1*S;d<4.6*S;d+=.1*S){const x=ax+c*d,z=az+v*d;if(hit(x,z)&&d>.35*S)break;if(!NAV.ok(x,z))continue;const dot=c*fx+v*fz;if(dot<.25||d<.85*S)continue;cand.push([d*(.45+.55*dot),x,z])}}
  cand.sort((a,b)=>b[0]-a[0]);let best=null;for(let q=0;q<cand.length&&!best;q+=q<12?1:6){const c=cand[q],pt=NAV.path([ax,az],[c[1],c[2]]);if(!pt)continue;let L=0;for(let k=1;k<pt.length;k++)L+=Math.hypot(pt[k][0]-pt[k-1][0],pt[k][1]-pt[k-1][1]);if(L<7*S)best=[c[1],c[2]]}
  if(!best)return null;return [[best[0],best[1]],[ax,az]]})}
const toPlan=v=>{const U=aptRoot.position;return [(v.x-U.x)*TURN*S+cx,(v.z-U.z)*TURN*S+cz]};
const eyeAt=p=>{const [x,z]=PW(p[0],p[1]),U=aptRoot.position;return V(U.x+x,U.y+1.55,U.z+z)};
function bakeLook(){const d=new T.Vector3();camera.getWorldDirection(d);cur.pos.copy(camera.position);cur.tg.copy(camera.position).addScaledVector(d,4);look.yaw=look.yawT=look.pitch=look.pitchT=0}
function walkTo(tp,finalTg){if(!NAV)return null;const pts=NAV.path(toPlan(cur.pos),tp);if(!pts)return null;
 const wp=pts.map(eyeAt);wp[0]=cur.pos.clone();if(wp.length===2&&wp[0].distanceTo(wp[1])<.15)return null;
 const curve=new T.CatmullRomCurve3(wp,false,'centripetal',.5),L=curve.getLength();
 let ft=finalTg;if(!ft){const a=wp[wp.length-2],b=wp[wp.length-1],d=V(b.x-a.x,0,b.z-a.z).normalize();ft=b.clone().add(d.multiplyScalar(4));ft.y=b.y-.35}
 fly={curve,L,d:Math.min(3.8,Math.max(1.5,L/1.5+.8)),t:0,t0:cur.tg.clone(),t1:ft.clone(),last:V(0,0,-1)};return new Promise(r=>fly.done=r)}
function nearRoom(p){let bi=room,bd=1e9;plan.walk.forEach((w,i)=>{const f=(FARP[i]||w.slice(1))[0],d=Math.min(Math.hypot(w[1][0]-p[0],w[1][1]-p[1]),Math.hypot(f[0]-p[0],f[1]-p[1]));if(d<bd){bd=d;bi=i}});return bd<1.6*S?bi:-1}
function lookBack(a,b){const pts=NAV.path(a,b);if(!pts||pts.length<2)return null;const q=pts[pts.length-2],L=Math.hypot(b[0]-q[0],b[1]-q[1])||1,dx=(b[0]-q[0])/L,dz=(b[1]-q[1])/L,bl=[...plan.walls,...plan.wins,...plan.paras];
 for(let d=0;d<2.1*S;d+=.08*S){const x=b[0]+dx*d,z=b[1]+dz*d;if(bl.some(r=>x>r[0]&&x<r[2]&&z>r[1]&&z<r[3])){const e=eyeAt(b);return V(e.x-dx*4*TURN,e.y-.35,e.z-dz*4*TURN)}}return null}
async function walkFree(tp){if(busy||state!=='room')return;const t=NAV.snap(tp);if(!t)return;busy=true;bakeLook();free=null;
 {const r=nearRoom(t);if(r>=0&&spA&&spA.n!==plan.key+'_'+r){try{const c=spotOf(r,0);await loadSpot(c);setSpot('B',c)}catch(_){}}}
 const from=toPlan(cur.pos),pr=walkTo(t,lookBack(from,t));if(!pr){busy=false;return}await pr;settle();free={pos:cur.pos.clone(),tg:cur.tg.clone()};const r=nearRoom(t);if(r>=0&&r!==room)side=0;room=r<0?room:r;markRoom(r<0);busy=false}
const ceilMat={opacity:0};

let _=0;
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
const sstep=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const V=(x,y,z)=>new T.Vector3(x,y,z);
let state='tower',sel=6,room=0,busy=false,hover=-1;
const cur={pos:V(66,96,196),tg:V(0,24,0)};let fly=null;const look={yaw:0,pitch:0,yawT:0,pitchT:0};let swing=1,orbit=0,orbitT=0,dragging=false;
const portrait=()=>camera.aspect<.8;
function unitPose(){const U=aptRoot.position,R=aptSize,k=portrait()?1.65:1.14;return {pos:V(U.x-R*.55*k,U.y+R*1.12*k,U.z+R*1.22*k),tg:V(U.x,U.y-.3,U.z)}}
let side=0;
const PW=(x,y)=>{const p=P(x,y);return [p[0]*TURN,p[1]*TURN]};
function roomPose(i){const w=side&&FARP[i]?[0,...FARP[i],0,plan.walk[i][4]]:plan.walk[i],U=aptRoot.position;const [x,z]=PW(w[1][0],w[1][1]),[tx,tz]=PW(w[2][0],w[2][1]);const dx=tx-x,dz=tz-z,l=Math.hypot(dx,dz)||1;return {pos:V(U.x+x,U.y+1.55,U.z+z),tg:V(U.x+x+dx/l*4,U.y+(w[4]&&w[4].d?1.55-4*w[4].d:1.2),U.z+z+dz/l*4)}}
/* zoom: wheel or pinch. Outside it closes in on whatever is under the pointer; inside a room it walks forward, then narrows the lens */
const zm={z:1,ox:0,oy:0,oz:0,tilt:0,f:0};
function zoomReset(){zm.z=1;zm.ox=zm.oy=zm.oz=zm.tilt=zm.f=0}
function zoomed(p){const tg=V(p.tg.x+zm.ox,p.tg.y+zm.oy,p.tg.z+zm.oz),d=p.pos.clone().sub(p.tg).multiplyScalar(zm.z);if(zm.tilt){const r=d.length(),h=Math.hypot(d.x,d.z),e=Math.max(.22,Math.min(1.08,Math.atan2(d.y,h)+zm.tilt)),k=r*Math.cos(e)/h;d.x*=k;d.z*=k;d.y=r*Math.sin(e)}return {pos:d.add(tg),tg}}
const zRay=new T.Raycaster(),zPl=new T.Plane(V(0,1,0),0);
function clampX(){const m=X.z-1;X.ox=cl01(X.ox,-m,m);X.oy=cl01(X.oy,-m,m)}
function zoomBy(a,cx,cy){if(busy||fly)return;
 if(state==='tower'){const z0=X.z,z=cl01(z0*Math.exp(a*.17),1,5);if(Math.abs(z-z0)<1e-4)return;const r=cv.getBoundingClientRect(),nx=(cx-r.left)/r.width*2-1,ny=-(cy-r.top)/r.height*2+1,k=z/z0;X.ox=nx-(nx-X.ox)*k;X.oy=ny-(ny-X.oy)*k;X.z=z;clampX();return}
 if(state==='room')return;
 const lo=.3,hi=1.5,z0=zm.z,z=Math.max(lo,Math.min(hi,z0*Math.exp(-a*.17)));if(Math.abs(z-z0)<1e-4)return;
 if(a>0){const r=cv.getBoundingClientRect();ndc.set((cx-r.left)/r.width*2-1,-(cy-r.top)/r.height*2+1);zRay.setFromCamera(ndc,camera);let p=null;
  zPl.constant=-(aptRoot.position.y+.8);
  if(!p){p=zRay.ray.intersectPlane(zPl,new T.Vector3());const L=aptSize*.8,c=aptRoot.position;if(p&&Math.hypot(p.x-c.x,p.z-c.z)>L)p=null}
  if(p){const b=unitPose().tg,k=1-z/z0;zm.ox+=(p.x-b.x-zm.ox)*k;zm.oy+=(p.y-b.y-zm.oy)*k;zm.oz+=(p.z-b.z-zm.oz)*k}}
 else if(z0<1){const k=z>=1?0:(1-z)/(1-z0);zm.ox*=k;zm.oy*=k;zm.oz*=k;zm.tilt*=k}
 zm.z=z}
function restPose(){return state!=='room'?zoomed(unitPose()):(free||roomPose(room))}
function startFly(to,mid,dur,onT){const p0=camera.position.clone(),t0=cur.tg.clone();fly={p0,p1:mid||p0.clone().lerp(to.pos,.5),p2:to.pos.clone(),t0,t1:to.tg.clone(),d:dur,t:0,onT};return new Promise(r=>fly.done=r)}
function planGaze(F){const N=90,un=(a,r)=>r+Math.atan2(Math.sin(a-r),Math.cos(a-r)),p0=F.curve.getPointAt(0),p1=F.curve.getPointAt(1),g=(t,p)=>{const x=t.x-p.x,y=t.y-p.y,z=t.z-p.z;return [Math.atan2(x,z),y/(Math.hypot(x,z)||1)*4]},[a0,y0]=g(F.t0,p0),[b,y1]=g(F.t1,p1);
 let w=[],last=a0;for(let k=0;k<=N;k++){const u=k/N,e=u*u*u*(u*(u*6-15)+10),A=F.curve.getPointAt(Math.max(0,e-.12)),B=F.curve.getPointAt(Math.min(1,e+.12));last=un(Math.atan2(B.x-A.x,B.z-A.z),last);w.push(last)}
 const short=F.L<2.2,a1=un(b,short?a0:w[Math.round(N*.6)]);
 let y=w.map((v,k)=>{const u=k/N;if(short)return a0+(a1-a0)*sstep(0,1,u);const s=sstep(0,.5,u),z=sstep(.35,1,u);return (a0+(v-a0)*s)*(1-z)+a1*z});
 for(let r=0;r<45;r++)y=y.map((v,k)=>k===0?a0:k===N?a1:(y[k-1]+v*2+y[k+1])/4);
 F.yaw=y;F.y0=y0;F.y1=y1;let tr=0;for(let k=1;k<=N;k++)tr+=Math.abs(y[k]-y[k-1]);F.d=Math.min(6,Math.max(F.d,1.2+tr*.7))}
/* a turn around the plan: angle, height and distance each move evenly */
const sph=(p,t)=>{const d=p.clone().sub(t),r=d.length();return [Math.atan2(d.x,d.z),Math.asin(d.y/r),r]};
function orbFly(from,to,dur,onT){const a=sph(from.pos,from.tg),b=sph(to.pos,to.tg);b[0]=a[0]+Math.atan2(Math.sin(b[0]-a[0]),Math.cos(b[0]-a[0]));fly={orb:[a,b],t0:from.tg.clone(),t1:to.tg.clone(),d:dur,t:0,onT};return new Promise(r=>fly.done=r)}
function stepFly(dt){const F=fly;F.t=Math.min(1,F.t+dt/F.d);
 if(F.orb){const e=ease(F.t),[a,b]=F.orb,h=a[0]+(b[0]-a[0])*e,v=a[1]+(b[1]-a[1])*e,r=Math.exp(Math.log(a[2])*(1-e)+Math.log(b[2])*e);cur.tg.lerpVectors(F.t0,F.t1,e);cur.pos.set(cur.tg.x+r*Math.cos(v)*Math.sin(h),cur.tg.y+r*Math.sin(v),cur.tg.z+r*Math.cos(v)*Math.cos(h));if(F.onT)F.onT(F.t);if(F.t>=1){fly=null;F.done()}return}
 if(F.curve){if(!F.yaw)planGaze(F);const u=F.t,e=u*u*u*(u*(u*6-15)+10),p=F.curve.getPointAt(e),q=u*F.yaw.length,n=F.yaw.length-1,a=Math.min(n,u*n),i0=Math.floor(a),i1=Math.min(n,i0+1),y=F.yaw[i0]+(F.yaw[i1]-F.yaw[i0])*(a-i0),v=F.y0+(F.y1-F.y0)*e;if(spB)PJU.wB.value=sstep(.12,.88,e);
  cur.pos.copy(p);cur.tg.set(p.x+Math.sin(y)*4,p.y+v,p.z+Math.cos(y)*4);if(F.t>=1){cur.pos.copy(p);fly=null;F.done()}return}
 const e=ease(F.t),u=1-e;
 cur.pos.set(u*u*F.p0.x+2*u*e*F.p1.x+e*e*F.p2.x,u*u*F.p0.y+2*u*e*F.p1.y+e*e*F.p2.y,u*u*F.p0.z+2*u*e*F.p1.z+e*e*F.p2.z);cur.tg.lerpVectors(F.t0,F.t1,ease(Math.min(1,F.t*1.15)));
 if(F.onT)F.onT(F.t);if(F.t>=1){fly=null;F.done()}}
function rotAbout(p,c,a){if(!a)return p;const dx=p.x-c.x,dz=p.z-c.z,co=Math.cos(a),si=Math.sin(a);return V(c.x+dx*co+dz*si,p.y,c.z-dx*si+dz*co)}
function setCeil(a){ceilMat.opacity=IMU.uCeil.value=a;if(ceil)ceil.visible=a>.01;hall.visible=a>.01}
const setDoll=v=>{PJU.uDoll.value=v},setDome=v=>{DOM.k.value=v};
/* small timed changes that run beside the camera */
const tws=new Set();const tween=(d,fn)=>new Promise(r=>tws.add({t:0,d,fn,r}));function stepTw(dt){for(const w of[...tws]){w.t=Math.min(1,w.t+dt/w.d);w.fn(w.t);if(w.t>=1){tws.delete(w);w.r()}}}
let towO=0;const towAz=()=>towO*180/Math.PI;
function floorN(f){const k=[X.z,X.ox,X.oy];X.z=1;X.ox=X.oy=0;placeT();const a=(28.44+X.az)*Math.PI/180,v=new T.Vector3(Math.sin(a)*8,floorY(f)+FH/2,Math.cos(a)*8).project(camT);[X.z,X.ox,X.oy]=k;return v}
/* the picture moves in on (or back from) one floor */
function zoomPic(f,to,d,fade){const n=floorN(f),z0=X.z,s0=[z0*n.x+X.ox,z0*n.y+X.oy],s1=to>1?[portrait()?0:-.12,portrait()?.18:0]:[n.x,n.y];return tween(d,t=>{const e=ease(t),z=Math.exp(Math.log(z0)*(1-e)+Math.log(to)*e),c=(z-1)/(Math.max(z0,to)-1||1),q=to>1?e:1-c;X.z=z;X.ox=s0[0]+(s1[0]-s0[0])*q-z*n.x;X.oy=s0[1]+(s1[1]-s0[1])*q-z*n.y;if(to===1&&t>=1)X.ox=X.oy=0;if(z>=1)clampX();fade(t)})}
/* ---------- state moves ---------- */
const ui={set(s){app.dataset.state=s},wait(n){const w=document.getElementById('wait');if(w){w.dataset.n=n;clearTimeout(ui.t);if(n===2)ui.t=setTimeout(()=>w.dataset.n=0,3500)}}};
let XF=null;
const farPose=()=>{const U=aptRoot.position,u=unitPose(),r=u.pos.distanceTo(u.tg)*1.9,a=(28.44+X.az)*Math.PI/180,e=.42;return {pos:V(U.x+r*Math.cos(e)*Math.sin(a),U.y+r*Math.sin(e),U.z+r*Math.cos(e)*Math.cos(a)),tg:V(U.x,U.y,U.z)}};
const nap=ms=>new Promise(r=>setTimeout(r,ms));
/* waits quietly; the notice appears only when the picture is really late */
async function need(p){let d=false;const q=Promise.resolve(p).then(v=>{d=true;return v});q.catch(()=>{});const t=setTimeout(()=>{if(!d)ui.wait(1)},350);try{const v=await q;ui.wait(0);return v}finally{clearTimeout(t)}}
async function goUnit(key,f){if(busy)return;busy=true;try{await need(Promise.all([loadApt(key),photo(key+'_doll')]))}catch(_){ui.wait(2);busy=false;return}hideCard();free=null;zoomReset();
 if(typeof f==='number'&&f!==sel&&state!=='tower'){await leaveToTower(true)}
 if(typeof f==='number')sel=f;if(!aptGroup||aptGroup.userData.key!==key){buildApt(key)}else if(HOME[key])attachApt(HOME[key]);
 placeApt(sel);await dollReady(key);aptRoot.visible=true;setPanel();
 const from=state;state='unit';ui.set('moving');
 if(from==='tower'){towO=orbit;setCeil(0);setDoll(1);setDome(0);await openFrom(true)}
 else if(from==='room'){setCeil(0);const to=unitPose(),c=camera.position;await startFly(to,V(c.x,aptRoot.position.y+7,c.z),2.2,t=>{setDoll(sstep(.04,.42,t));setDome(1-sstep(.0,.3,t))});setDoll(1);setDome(0)}
 orbitT=orbit=0;ui.set('unit');busy=false;ahead()}
async function goRoom(i,sd){if(busy||!plan)return;busy=true;const far=sd&&hasFar(i)?1:0;let sp;try{sp=spotOf(i,far);await need(loadSpot(sp))}catch(_){ui.wait(2);busy=false;return}
 side=far;const from=state;room=i;free=null;zoomReset();state='room';ui.set('moving');markRoom();
 const to=roomPose(i),c=camera.position,U=aptRoot.position;look.yawT=look.pitchT=0;
 if(from==='unit'){spB=null;setSpot('A',sp);PJU.wB.value=0;await startFly(to,V(to.pos.x,U.y+7.5,to.pos.z),2.3,t=>{setCeil(sstep(.8,.97,t));setDoll(1-sstep(.5,.86,t));setDome(sstep(.5,.8,t))});setDoll(0);setDome(1);setCeil(1);settle()}
 else{bakeLook();if(!spA||spA.n!==sp.n)setSpot('B',sp);const pr=walkTo(toPlan(to.pos),to.tg);if(pr)await pr;else await startFly(to,V((c.x+to.pos.x)/2,U.y+1.6,(c.z+to.pos.z)/2),1.6,t=>{if(spB)PJU.wB.value=sstep(.1,.9,t)});settle()}
 look.yaw=look.pitch=0;ui.set('room');busy=false}
async function leaveToTower(chain){if(!chain&&busy)return;busy=true;const from=state;ui.set('moving');hover=-1;
 if(from==='room'){const to=unitPose();setCeil(0);await startFly(to,V(camera.position.x,aptRoot.position.y+7,camera.position.z),1.6,t=>{setDoll(sstep(.04,.42,t));setDome(1-sstep(0,.3,t))});orbit=orbitT=0}
 zoomReset();X.az=towAz();X.z=1;X.ox=X.oy=0;setDoll(1);setDome(0);await openFrom(false);
 state='tower';orbit=orbitT=towO;aptRoot.visible=false;if(!chain){ui.set('tower');busy=false}}
/* one unbroken move between the whole building and the open floor */
async function openFrom(fwd){placeT();let ok=false;try{ok=await dressBlock()}catch(_){}
 const v=new T.Vector3();camT.getWorldDirection(v);const L=163,A={pos:camT.position.clone(),tg:camT.position.clone().addScaledVector(v,L)},B=fwd?unitPose():{pos:cur.pos.clone(),tg:cur.tg.clone()},s={z:X.z,ox:X.sx||0,oy:X.oy},f0=camT.fov,f1=portrait()?56:40;
 block.visible=ok;const at=t=>{const e=ease(t),o=sst(.1,.74,t);openBlock(o,1-sst(.0,.5,t));X.a=1-sst(.0,.17,t);XF={k:e,z:Math.exp(Math.log(s.z)*(1-e)),ox:s.ox*(1-e),oy:s.oy*(1-e),f:f0+(f1-f0)*e}};
 if(fwd){cur.pos.copy(A.pos);cur.tg.copy(A.tg);orbit=orbitT=0;at(0);await orbFly(A,B,3.4,at)}else{at(1);await orbFly(B,A,3.1,t=>at(1-t))}
 XF=null;block.visible=false;undress();X.a=fwd?0:1;X.z=1;X.ox=X.oy=0;camera.fov=f1;camera.updateProjectionMatrix();if(fwd)restExt()}
/* ---------- panel + tower card ---------- */
const INFO={p2:{n:'2 өрөө',a:'57,91',r:'2',b:'1',pr:'239,9 сая₮',d:'Нээлттэй зочны өрөө, гал тогоо, тагттай гэрэл ихтэй байр.'},p3:{n:'3 өрөө',a:'78,37',r:'3',b:'2',pr:'325,2 сая₮',d:'Мастер унтлага, хувцасны өрөө, хоёр тагттай айл өрхийн байр.'}};
const fnum=f=>f+2;
function setPanel(){const i=INFO[plan.key];const q=id=>document.getElementById(id);q('uFloor').textContent=fnum(sel)+'-р давхар · A7 блок';q('uName').textContent=i.n;q('uRooms').textContent=i.r;q('uBath').textContent=i.b;q('uArea').textContent=i.a;q('uPrice').textContent=i.pr;
 q('crumb').textContent=fnum(sel)+'-р давхар · '+i.n;document.querySelectorAll('[data-plan]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.plan===plan.key))}
function markRoom(none){document.querySelectorAll('#roomTabs button').forEach((b,j)=>b.setAttribute('aria-current',!none&&j===room))}
const card=document.getElementById('floorCard');
function showCard(f,x,y){hover=f;document.getElementById('cFloor').textContent=fnum(f)+'-р давхар';card.dataset.f=f;card.hidden=false;
 const r=app.getBoundingClientRect();if(innerWidth<700){card.style.left='';card.style.top=''}else{card.style.left=Math.min(r.width-300,x+24)+'px';card.style.top=Math.max(80,Math.min(r.height-200,y-60))+'px'}
 document.querySelectorAll('#rail button').forEach(b=>b.setAttribute('aria-current',+b.dataset.f===f))}
function hideCard(){card.hidden=true;document.querySelectorAll('#rail button').forEach(b=>b.removeAttribute('aria-current'))}
card.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>goUnit(b.dataset.go,+card.dataset.f)));
document.getElementById('rail').innerHTML=Array.from({length:FL},(_,i)=>FL-1-i).map(f=>`<button type="button" data-f="${f}">${fnum(f)}</button>`).join('');
document.querySelectorAll('#rail button').forEach(b=>{const f=+b.dataset.f;b.addEventListener('mouseenter',()=>{if(state==='tower'&&!busy){hover=f}});b.addEventListener('click',()=>{if(state!=='tower'||busy)return;const r=b.getBoundingClientRect(),a=app.getBoundingClientRect();showCard(f,r.left-a.left-300,r.top-a.top)})});
document.querySelectorAll('[data-plan]').forEach(b=>b.addEventListener('click',async()=>{if(busy)return;const k=b.dataset.plan;if(state==='tower'){goUnit(k,sel);return}if(plan.key===k)return;
 busy=true;try{ui.wait(1);await loadApt(k);await photo(k+'_doll');if(state==='room')await Promise.all([photo(k+'_0'),loadOut()]);ui.wait(0)}catch(_){ui.wait(2);busy=false;return}await dipFade(()=>{side=0;free=null;buildApt(k);placeApt(sel);todDone=-1;setPanel();spA=spB=null;dollReady(k);if(state==='room'){room=0;markRoom();const p=roomPose(0);cur.pos.copy(p.pos);cur.tg.copy(p.tg);camera.position.copy(p.pos);look.yaw=look.yawT=look.pitch=look.pitchT=0;setCeil(1);setSpot('A',spotOf(0,0));settle()}else{orbit=orbitT=0}});busy=false;ahead()}));
document.querySelectorAll('[data-back="tower"]').forEach(b=>b.addEventListener('click',()=>leaveToTower()));
document.querySelectorAll('[data-back="unit"]').forEach(b=>b.addEventListener('click',()=>goUnit(plan.key)));
document.querySelectorAll('[data-open]').forEach(b=>b.addEventListener('click',e=>{e.preventDefault();const [k,f]=b.dataset.open.split(':');goUnit(k,f?+f:sel)}));
const fadeEl=document.getElementById('veil');
function dipFade(fn){return new Promise(res=>{fadeEl.style.opacity=1;setTimeout(()=>{fn();requestAnimationFrame(()=>{fadeEl.style.opacity=0;setTimeout(res,450)})},380)})}

/* ---------- pointer: hover/tap floors, drag to turn, drag to look ---------- */
const cv=renderer.domElement,ray=new T.Raycaster(),ndc=new T.Vector2();let pd=null;
function pickFloor(e){placeT();const r=cv.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(ndc,camT);const h=ray.intersectObjects(hitBoxes,false)[0];return h?h.object.userData.f:-1}
const pts=new Map();let pinch=0;const span=()=>{const[a,b]=[...pts.values()];return {d:Math.hypot(a.x-b.x,a.y-b.y)||1,x:(a.x+b.x)/2,y:(a.y+b.y)/2}};
cv.addEventListener('wheel',e=>{e.preventDefault();let d=e.deltaY*(e.deltaMode===1?33:e.deltaMode===2?300:1);if(e.ctrlKey)d*=5;zoomBy(-Math.max(-200,Math.min(200,d))/100,e.clientX,e.clientY)},{passive:false});
for(const n of['gesturestart','gesturechange'])cv.addEventListener(n,e=>e.preventDefault(),{passive:false});
cv.addEventListener('pointerdown',e=>{if(e.isPrimary)pts.clear();pts.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pts.size===2){pinch=span().d;if(pd)pd.multi=true;return}if(pts.size>2)return;pd={x:e.clientX,y:e.clientY,sx:e.clientX,t:e.timeStamp,m:0,h:null}});
cv.addEventListener('pointermove',e=>{const pt=pts.get(e.pointerId);if(pt){pt.x=e.clientX;pt.y=e.clientY}
 if(pts.size>=2){if(pts.size===2){const s=span(),a=Math.log(s.d/pinch)/.17;if(Math.abs(a)>.06){zoomBy(a,s.x,s.y);pinch=s.d}}return}
 if(pd&&pd.multi===true){pd.x=e.clientX;pd.y=e.clientY;pd.multi=2}
 if(pd){const dx=e.clientX-pd.x,dy=e.clientY-pd.y;pd.m+=Math.abs(dx)+Math.abs(dy);if(pd.h===null&&pd.m>6){pd.h=true;if(pd.h){dragging=true;try{cv.setPointerCapture(e.pointerId)}catch(_){}}}
  if(pd.h){if(state==='room'){look.yawT+=dx*(e.pointerType==='mouse'?.004:.0078);look.pitchT=Math.max(-.72-tilt0(),Math.min(.72-tilt0(),look.pitchT+dy*.0036))}else if(state==='tower'){orbitT-=dx*.0052/Math.sqrt(X.z);X.oy-=dy/cv.clientHeight*2;clampX()}else{orbitT-=dx*.006*Math.max(.35,Math.min(1,zm.z));if(Math.abs(dy)>Math.abs(dx)*.6)zm.tilt=Math.max(-.6,Math.min(.75,zm.tilt+dy*.004))}}pd.x=e.clientX;pd.y=e.clientY;return}
 if(e.pointerType==='mouse'&&state==='room'&&!busy){const h=pickRoom(e);{cursorR.userData.on=0;cv.style.cursor=h&&h.room!==undefined?'pointer':'grab'}}
 if(e.pointerType==='mouse'&&state==='tower'&&!busy){const f=pickFloor(e);if(f!==hover&&card.hidden)hover=f;cv.style.cursor=f>=0?'pointer':'grab'}});
const cursorR=new T.Mesh(new T.RingGeometry(.16,.22,36),new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.0,depthWrite:false}));cursorR.rotation.x=-Math.PI/2;aptRoot.add(cursorR);
function pickRoom(e){if(!aptGroup)return null;const r=cv.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(ndc,camera);
 const hs=ray.intersectObjects(aptGroup.children,true);for(const h of hs){const o=h.object;if(o.userData.room!==undefined){const m=markers[o.userData.room];if(m&&m.a>.3)return {room:o.userData.room};continue}if(o.material&&o.material.visible===false)continue;if(ceil&&ceil.children.includes(o))continue;
  const ly=h.point.y-aptRoot.position.y;if(ly<.09&&ly>-.2)return {floor:h.point.clone()};return null}return null}
const up=e=>{pts.delete(e.pointerId);if(pts.size||!pd)return;const tap=!pd.multi&&pd.m<14&&e.timeStamp-pd.t<700;pd=null;dragging=false;
 if(tap&&state==='room'&&!busy){const h=pickRoom(e);if(h&&h.room!==undefined)goRoom(h.room);return}if(tap&&state==='tower'&&!busy){const f=pickFloor(e);if(f>=0){const r=app.getBoundingClientRect();showCard(f,e.clientX-r.left,e.clientY-r.top)}else hideCard()}};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',e=>{pts.delete(e.pointerId);pd=null;dragging=false});
cv.addEventListener('pointerleave',()=>{if(state==='tower'&&card.hidden)hover=-1});
addEventListener('keydown',e=>{if(e.key==='Escape'){if(state==='room')goUnit(plan.key);else if(state==='unit')leaveToTower();else hideCard()}});

/* ---------- loop ---------- */
/* Same sharpness on every device: whenever the view is at rest it is drawn at the screen's full resolution.
   A slow graphics card only gets a lighter picture while the camera is moving, and recovers by itself. */
const HQ=!!window.GERDA_HQ;let lv=0,fA=16,fN=0,okN=0,ups=0,warm=0,ratio=0,restT=0,lastDraw=0,hitch=0;const qP=new T.Vector3(),qQ=new T.Quaternion();
const fullRatio=()=>{const w=app.clientWidth||1,h=app.clientHeight||1;if(PHONE())return Math.min(3,devicePixelRatio);return HQ?devicePixelRatio:Math.max(.9,Math.min(3,Math.max(devicePixelRatio,1.5),Math.sqrt(5.4e6/(w*h))))};
const setRatio=r=>{if(Math.abs(r-ratio)<.01)return;ratio=r;lastDraw=0;renderer.setPixelRatio(r);warm=Math.max(warm,6)};
function tune(ms){if(HQ||document.hidden)return;if(clock.elapsedTime<3)return;if(warm>0){warm--;return}if(ms>4*fA&&ms>180&&fA<48&&++hitch<3)return;if(ms<120)hitch=0;
 fA+=(Math.min(ms,400)-fA)*.08;fN++;if(fA>(PHONE()?38:48)){okN=0;if(fN>24&&lv<3){lv++;fN=0;fA=30;warm=8}}else if(fA<22&&lv>0){if(++okN>150&&ups<2){lv--;ups++;okN=0;fN=0}}else okN=0;document.body.classList.toggle('lite',lv>2)}
/* returns false when this frame can be skipped */
function sharpen(raw){const c=X.a>.001?camT:camera,moved=tws.size>0||qP.distanceToSquared(c.position)>1e-6||1-Math.abs(qQ.dot(c.quaternion))>1e-8||extDirty;extDirty=false;qP.copy(c.position);qQ.copy(c.quaternion);restT=moved||fly||dragging?0:restT+raw;if(PHONE()){const go=fly||tws.size||dragging||(X.a>.5&&azV>7)||Math.abs(orbitT-orbit)>.02||Math.abs(look.yawT-look.yaw)>.02||Math.abs(look.pitchT-look.pitch)>.02;calm=go?0:calm+raw;setRatio(Math.min(fullRatio(),calm>.22?3:[2,1.7,1.4,1.2][lv]));tune(raw*1000);return true}
 const rest=restT>.18||lv===0;
 setRatio(fullRatio()*(rest?1:[1,.8,.62,.5][lv]));if(!rest||lv===0){tune(raw*1000);return true}
 const n=performance.now();if(restT>.4&&n-lastDraw<60)return false;lastDraw=n;return true}
const clock=new T.Clock();let visible=true,paused=false,pT=0;
new IntersectionObserver(e=>{visible=e[0].isIntersecting},{threshold:0}).observe(app);
function size(){const w=app.clientWidth,h=app.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;if(camera.view)camera.setViewOffset(w,h,w*voX,h*voY,w,h);camera.updateProjectionMatrix()}
let voX=0,voY=0,calm=1;
/* 13 mm equivalent, the phone's 0.5x: about 106 degrees along the long side of the frame */
/* the photographs reach 77 degrees up and down: the further the look is raised or lowered, the narrower the lens, so their edge never shows */
const tilt0=()=>{const p=roomPose(room);return Math.atan2(p.pos.y-p.tg.y,Math.hypot(p.tg.x-p.pos.x,p.tg.z-p.pos.z))};
const lensCap=()=>2*(76-Math.abs(tilt0()+look.pitch)*180/Math.PI);
function fovWant(){if(state==='tower')return portrait()?56:40;const p=portrait(),w=state==='room'&&!free&&plan.walk[room][4],e=w&&w.f?Math.min(w.f,4):0;return state==='room'?Math.min(lensCap(),camera.aspect<1?104+e:Math.max(68,2*Math.atan(Math.tan(108*Math.PI/360)/camera.aspect)*180/Math.PI)+e)-zm.f:(p?56:40)}
new ResizeObserver(size).observe(app);
/* ---------- time of day: the slider runs from before dawn to night. The sun follows its real summer path over Ulaanbaatar
   (47.9 N): up in the north-east, high in the south at 12:52, down in the north-west; the moon takes over at night ---------- */
const TODDEF=.8,HOUR=v=>3.4+v*19.6,LAT=47.9*Math.PI/180,DEC=22*Math.PI/180;
const sunAt=h=>{const a=(h-12.87)*Math.PI/12,sy=Math.sin(LAT)*Math.sin(DEC)+Math.cos(LAT)*Math.cos(DEC)*Math.cos(a),n=Math.cos(LAT)*Math.sin(DEC)-Math.sin(LAT)*Math.cos(DEC)*Math.cos(a),w=Math.cos(DEC)*Math.sin(a);return new T.Vector3(w,sy,n)};/* +x west, +z north */
const TOD=[
 {e:-14,zen:'#050a16',hor:'#101c30',glow:'#000000',gnd:'#06080c',cl:'#18222f',hs:'#5b76a6',hg:'#10151c',hi:.2,sc:'#9fb8e8',si:.2,fog:'#0d1624',lamp:1,win:1.7,star:1,env:.5,sky:'#4a5670',sk:.07,exp:1.6},
 {e:-5,zen:'#152750',hor:'#7b7890',glow:'#a8583a',gnd:'#1c1a1e',cl:'#5a4654',hs:'#7f8fbd',hg:'#29262a',hi:.42,sc:'#9fb8e8',si:0,fog:'#4c4650',lamp:1,win:1.5,star:.3,env:.8,sky:'#8d9ab8',sk:.7,exp:1.5},
 {e:1,zen:'#325f86',hor:'#e6b898',glow:'#dc8a50',gnd:'#4a4038',cl:'#d6a08a',hs:'#a4b0cc',hg:'#4a4138',hi:.62,sc:'#ff8a4c',si:1.1,fog:'#b7a298',lamp:.8,win:1.1,star:0,env:1,sky:'#b4bcd4',sk:1.8,exp:1.42},
 {e:10,zen:'#4a90b8',hor:'#f7e6cc',glow:'#d8aa74',gnd:'#6d6252',cl:'#fff6ea',hs:'#b9cade',hg:'#5c5342',hi:.82,sc:'#ffbd82',si:2.5,fog:'#d3cbbb',lamp:.42,win:.55,star:0,env:1,sky:'#dfe6ee',sk:3.2,exp:1.4},
 {e:28,zen:'#317ab0',hor:'#c2d6e6',glow:'#8a7a5c',gnd:'#7d7564',cl:'#ffffff',hs:'#c2d8ee',hg:'#6a6250',hi:.92,sc:'#ffe6c6',si:3,fog:'#c0ccd2',lamp:.3,win:.12,star:0,env:1,sky:'#f0f5fb',sk:4.4,exp:1.12},
 {e:66,zen:'#2a70ac',hor:'#b4cfe6',glow:'#6a6252',gnd:'#847c6a',cl:'#ffffff',hs:'#c4dcf4',hg:'#706854',hi:1,sc:'#fff3e2',si:3.2,fog:'#bccbd6',lamp:.28,win:.06,star:0,env:1,sky:'#f2f6fc',sk:4.8,exp:.98}];
const cA=new T.Color(),cB=new T.Color(),mixC=(a,b,t)=>cA.set(a).lerp(cB.set(b),t);
let tod=TODDEF,todT=TODDEF,todDone=-1;
function applyTod(){todDone=tod;const s=sunAt(HOUR(tod)),e=Math.asin(Math.max(-1,Math.min(1,s.y)))*180/Math.PI;let i=0;while(i<TOD.length-2&&e>TOD[i+1].e)i++;const a=TOD[i],b=TOD[i+1],t=Math.max(0,Math.min(1,(e-a.e)/(b.e-a.e))),n=k=>a[k]+(b[k]-a[k])*t,c=k=>mixC(a[k],b[k],t);
 SK.s=n('si');renderer.toneMappingExposure=n('exp');paneM.opacity=.35*n('hi');const L=n('lamp');
 const lc=IMU;lc.uSky.value.copy(c('sky')).convertSRGBToLinear().multiplyScalar(n('sk'));lc.uS0.value.setRGB(0,0,0);const pm=Math.max(0,1-Math.abs(HOUR(tod)-19)/2.1);lc.uS1.value.copy(c('sc').convertSRGBToLinear()).multiplyScalar(SK.s*.42*pm*pm*(3-2*pm)*(e>-4?1:0));lc.uLamp.value.setRGB(1,1,1).multiplyScalar(.35+1.0*L);lc.uEm.value.setRGB(1,.94,.84).multiplyScalar(1.6+1.6*L);
 bindSpots();kick()}
let nightAsk='';
function setTod(v){todT=Math.max(0,Math.min(1,v));if(nightOn()){const j=[];if(state==='room'&&spA&&NIGHTS.has(spA.n))j.push(spA.n+'n');if(state!=='tower'&&DOM.k_)j.push(DOM.k_+'n');const q=j.join();if(q&&q!==nightAsk){nightAsk=q;Promise.all(j.map(photo)).then(()=>{nightAsk='';bindSpots();kick()},()=>{nightAsk=''})}}}
const flipB=document.getElementById('flip'),flV=new T.Vector3();if(flipB)flipB.addEventListener('click',()=>{if(state==='room'&&!busy)goRoom(room,free?0:!side)});
const hasFar=i=>plan.key==='p3'&&i===2&&!!FARP[i];
function placeFlip(){if(!flipB)return;let on=state==='room'&&!busy&&!!(free||side||hasFar(room));if(on){const w=free||side?plan.walk[room][1]:FARP[room][0],q=PW(w[0],w[1]),U=aptRoot.position;flV.set(U.x+q[0],U.y+.75,U.z+q[1]);const far=Math.hypot(flV.x-camera.position.x,flV.z-camera.position.z);camera.updateMatrixWorld();const cs=flV.clone().applyMatrix4(camera.matrixWorldInverse),back=cs.z>-.2;flV.project(camera);on=far>.8;if(back){flV.x=cs.x<0?-2:2;flV.y=-.1}
  if(on){const W=app.clientWidth,h=app.clientHeight,m=40,x=Math.max(m,Math.min(W-m,(flV.x*.5+.5)*W)),y=Math.max(160,Math.min(h-(portrait()?190:176),(.5-flV.y*.5)*h));flipB.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`}}
 flipB.classList.toggle('on',on)}
const tmpT=new T.Vector3();let swK=0,swV=0;
function frame(){requestAnimationFrame(frame);const raw=clock.getDelta(),dt=Math.min(.05,raw),fdt=Math.min(.2,raw);if(!visible||paused)return;const t=clock.elapsedTime;
 {if(Math.abs(todT-tod)>.0008)tod+=(todT-tod)*Math.min(1,dt*9);else tod=todT;if(Math.abs(tod-todDone)>1e-5)applyTod()}
 {const p=portrait(),on=state==='unit',wx=on&&!p&&app.clientWidth>700?.15:0,wy=on&&p?.22:0;if(XF||Math.abs(wx-voX)+Math.abs(wy-voY)>.0005){const k=XF?1:Math.min(1,dt*2.6),q=XF?XF.k:1;voX+=(wx*q-voX)*k;voY+=(wy*q-voY)*k;const w=app.clientWidth,h=app.clientHeight;camera.setViewOffset(w,h,w*voX,h*voY,w,h)}}
 if(!XF){const fw=fovWant();if(Math.abs(camera.fov-fw)>.05){camera.fov+=(fw-camera.fov)*Math.min(1,dt*(fly?2.2:4));camera.updateProjectionMatrix()}}
 stepTw(fdt);
 const tower=state==='tower'&&!busy;floors.forEach((F,i)=>{const w=(tower&&i===hover)||(busy&&i===sel&&XF&&X.a>.3)?1:0;F.hl+=(w-F.hl)*Math.min(1,dt*9);F.hiM.opacity=F.hl*.34*X.a;F.edM.opacity=F.hl*X.a;F.bdM.opacity=F.hl*.95*X.a;F.hx.forEach(o=>o.visible=F.hl>.01)});
 {const inR=state==='room';for(const m of markers){const wp=m.o.getWorldPosition(tmpT);const dd=Math.hypot(wp.x-cur.pos.x,wp.z-cur.pos.z);const w=inR&&!busy&&dd>.9?1:0;m.a+=(w-m.a)*Math.min(1,dt*5);m.rm.opacity=m.a*.95;m.dmM.opacity=m.a*(.22+.1*Math.sin(t*3+m.i));const sc=1+.07*Math.sin(t*2.4+m.i);m.o.scale.set(sc,1,sc);m.o.visible=m.a>.01}
  const cw=inR&&!busy&&cursorR.userData.on?.85:0;cursorR.material.opacity+=(cw-cursorR.material.opacity)*Math.min(1,dt*10);cursorR.visible=cursorR.material.opacity>.01}
 if(fly){swK=0;stepFly(fly.curve?Math.min(fdt,.08):fdt);camera.position.copy(cur.pos);camera.lookAt(cur.tg)}
 else if(state==='tower'){if(!busy){if(!dragging&&!(card.hidden===false)&&X.z<1.05&&!lv){if(PHONE()){if(Math.abs(orbitT-orbit)<.004){const g=Math.PI/60,c=(Math.floor(orbitT/g)+.5)*g;swK=Math.min(1,swK+dt*.4);if(orbitT>c+g*.4)swing=-1;else if(orbitT<c-g*.4)swing=1;swV+=(swing-swV)*Math.min(1,dt*1.2);orbitT+=dt*.009*swV*swK}}else{swK=Math.min(1,swK+dt*.4);orbitT+=dt*.035*swing*swK}}else{swK=0;swV=0}orbit+=(orbitT-orbit)*Math.min(1,dt*5);X.az=orbit*180/Math.PI}}
 else if(!busy||state==='room'){const rp=restPose();const k=1-Math.pow(.03,dt);
  if(state==='room'){if(!busy){cur.pos.lerp(rp.pos,k);cur.tg.lerp(rp.tg,k)}look.yaw+=(look.yawT-look.yaw)*Math.min(1,dt*6);look.pitch+=(look.pitchT-look.pitch)*Math.min(1,dt*6);
   swK=Math.min(1,swK+dt*.25);const sway=lv?0:Math.sin(t*.25)*.03*swK*swK;tmpT.subVectors(cur.tg,cur.pos);const l=tmpT.length(),a=look.yaw+sway;const x=tmpT.x*Math.cos(a)+tmpT.z*Math.sin(a),z=-tmpT.x*Math.sin(a)+tmpT.z*Math.cos(a);
   camera.position.copy(cur.pos);camera.lookAt(cur.pos.x+x,cur.pos.y+tmpT.y-Math.tan(look.pitch)*l,cur.pos.z+z)}
  else{if(!dragging&&!(zm.z<.9||zm.tilt||lv)&&Math.abs(orbitT)<.5){if(orbitT>.3)swing=-1;else if(orbitT<-.3)swing=1;orbitT+=dt*.03*swing}orbit+=(orbitT-orbit)*Math.min(1,dt*5);const p=rotAbout(rp.pos,rp.tg,orbit);cur.pos.lerp(p,k);cur.tg.lerp(rp.tg,k);
   /* keep the distance while turning quickly */const R=p.distanceTo(rp.tg),d=cur.pos.clone().sub(cur.tg);if(d.length()>.01)cur.pos.copy(cur.tg).addScaledVector(d.normalize(),R);camera.position.copy(cur.pos);camera.lookAt(cur.tg)}}
 if(X.a>.001){if(!stepExt()&&state==='tower'){}}
 if(X.a<1){const U=aptRoot.position,a=Math.atan2(camera.position.x-U.x,camera.position.z-U.z)*180/Math.PI;const L=[0,1,2,3].map(i=>[i,sst(.3,.7,1-Math.abs(((a+24.27-90*i)%360+540)%360-180)/90)]).sort((x,y)=>y[1]-x[1]);L.forEach((x,i)=>{PJU.vI.value.setComponent(i,x[0]);PJU.vW.value.setComponent(i,x[1])});dome.position.copy(camera.position)}
 if(XF){camera.fov=XF.f;camera.updateProjectionMatrix();const e=camera.projectionMatrix.elements;for(let i=0;i<16;i+=4){e[i]=XF.z*e[i]+XF.ox*e[i+3];e[i+1]=XF.z*e[i+1]+XF.oy*e[i+3]}camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()}
 camera.updateMatrixWorld();placeFlip();
 if(sharpen(raw)){renderer.autoClear=true;if(X.a<.999)renderer.render(world,camera);if(X.a>.001){if(X.a<.999)renderer.clearDepth();renderer.autoClear=X.a>=.999;renderer.render(extS,camT);renderer.autoClear=true}}
 if(ld&&extReady){ld.style.opacity=0;const l=ld;ld=null;setTimeout(()=>l.remove(),700)}}
let ld=document.getElementById('load3d');swing=1;
setPlan('p3');setPlan('p2');setCeil(0);applyTod();size();camera.position.copy(cur.pos);ui.set('tower');placeT();requestAnimationFrame(frame);
addEventListener('resize',()=>{lastDraw=0;restT=0;kick()});
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();setTimeout(()=>location.reload(),400)});
(async()=>{while(!extReady)await nap(200);await nap(900);for(const k of['p2','p3']){try{const A=await loadApt(k);await blob(`${PD()}/${k}_doll.webp`);while(busy||fly||dragging)await nap(150);for(const t of[...A.lm,...A.env]){renderer.initTexture(t);await nap(16)}}catch(_){}}
 /* everything the first visit needs is prepared while the building is standing still */
 const quiet=async()=>{while(busy||fly||dragging||azV>1)await nap(160)};
 for(const k of['p3','p2']){try{await quiet();if(k==='p2')await photo('p2_doll');await quiet();if(state!=='tower')break;buildApt(k);placeApt(sel);if(k==='p2')await dollReady(k)}catch(_){}await nap(60)}
 try{await quiet();if(state==='tower'&&aptGroup){const rt=new T.WebGLRenderTarget(16,16),run=()=>{const o=renderer.getRenderTarget();aptRoot.visible=ceil.visible=block.visible=hall.visible=true;renderer.setRenderTarget(rt);renderer.render(world,camera);renderer.setRenderTarget(null);renderer.render(world,camera);renderer.setRenderTarget(o);aptRoot.visible=ceil.visible=block.visible=hall.visible=false;extDirty=true;stepExt();renderer.autoClear=true;renderer.render(extS,camT)};run();rt.dispose()}}catch(_){}
 try{await blob(PD()+'/p2_1.webp')}catch(_){}})();
window.gerda3d={info:()=>({...renderer.info.render}),R:renderer,parts:()=>APT[plan.key].ready.parts.map(m=>[m.geometry.index.count/3|0,m.geometry.attributes.position.count,m.renderOrder,!!m.userData.c]),ready:()=>['p2','p3'].map(k=>!!(APT[k]&&APT[k].ready)),ext:()=>extReady,hour:()=>HOUR(todT),quality:()=>({lv,ratio,full:fullRatio(),rest:restT,ms:fA,w:cv.width,h:cv.height}),side:()=>side,plan:()=>plan.key,look:y=>{look.yawT=y},turn:v=>{orbit=orbitT=v},home:()=>{if(state==='tower'){X.z=1;X.ox=X.oy=0;orbitT=0}},enter:async(k,code)=>{if(busy)return;if(state==='tower'||plan.key!==k)await goUnit(k,sel);const i=plan.walk.findIndex(w=>w[3]===code);if(i>=0)await goRoom(i)},spots:k=>PLANS[k].walk.filter(w=>w[4]&&w[4].l).map(w=>[w[3],w[0],...w[4].l]),zoomBy,tod:v=>v===undefined?todT:setTod(v),step:(f)=>{window.__st=f},tilt:v=>{zm.tilt=v},snapTod:()=>{tod=todT;applyTod()},pause:v=>{clearTimeout(pT);if(v)pT=setTimeout(()=>paused=true,700);else paused=false},goUnit,goRoom,leaveToTower,walkFree,state:()=>state,busy:()=>busy,pos:()=>toPlan(cur.pos),X:()=>({...X}),loaded:()=>Object.values(SEQ).map(s=>[s.id,s.n,s.q,s.tx.size]),low:()=>TIER.d.t.filter(Boolean).length,azv:()=>azV,mem:()=>({...renderer.info.memory,ph:[...PH.keys()]}),setDoll,setDome,PJU,DOM};
})();
