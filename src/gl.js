// 繪圖引擎：WebGL2 自寫。地形先烘成貼圖，每幀只做便宜的合成。
(function (G) {
'use strict';
const { W, H, makeRng, makeNoise } = G.World, HS = .62;
const SUN = (() => { const v = [-.62, .66, -.42], l = Math.hypot(...v); return v.map(a => a / l); })();
const NOISE = `
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}`;
const HEAD = '#version 300 es\nprecision highp float;precision highp sampler2D;\n';
const QUAD = HEAD + 'out vec2 u;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1);u=p;gl_Position=vec4(p*2.-1.,0,1);}';
const S_BAKE = HEAD + `in vec2 u;out vec4 o;uniform sampler2D uH,uA,uR;uniform vec3 uSun;uniform vec2 uWH;${NOISE}
float hb(vec2 p){return texture(uH,p/uWH).r;}
float hd(vec2 p){float h=hb(p);float m=smoothstep(1.2,7.,h);return h+(fb(p*1.1)-.48)*(.12+m*1.9)*step(0.,h)+(abs(fb(p*.55+9.)-.5)*-2.+.4)*m*1.3;}
void main(){vec2 p=u*uWH;float h=hb(p);vec4 a=texture(uA,p/uWH);float riv=texture(uR,u).r;
 float e=.22;vec3 n=normalize(vec3(hd(p-vec2(e,0))-hd(p+vec2(e,0)),2.*e/.62*.8,hd(p-vec2(0,e))-hd(p+vec2(0,e))));
 float slope=1.-n.y,g=fb(p*.9),g2=fb(p*3.7+3.),mo=a.r+(g-.5)*.22,te=a.g+(g-.5)*.12;
 vec3 lush=mix(vec3(.24,.40,.16),vec3(.36,.52,.19),g2),step_=mix(vec3(.58,.57,.27),vec3(.68,.62,.33),g2),des=mix(vec3(.80,.62,.36),vec3(.89,.74,.48),g2),tun=mix(vec3(.45,.49,.38),vec3(.56,.57,.46),g2);
 vec3 c=mix(step_,lush,smoothstep(.36,.6,mo));c=mix(c,des,smoothstep(.36,.2,mo)*smoothstep(.42,.6,te));c=mix(c,tun,smoothstep(.34,.17,te));
 c=mix(c,vec3(.17,.31,.13),a.a*smoothstep(.45,.62,g+a.a*.2)*.6);
 vec3 rock=mix(vec3(.43,.39,.37),vec3(.60,.55,.49),g2);rock=mix(rock,vec3(.72,.52,.36),smoothstep(.62,.8,te)*.6);
 float rk=smoothstep(3.4,6.5,h+g*2.)*.75+smoothstep(.32,.6,slope)*.7;c=mix(c,rock,clamp(rk,0.,1.));
 float sn=smoothstep(8.6,11.,h+(g2-.5)*4.-te*3.5+1.5)*smoothstep(.78,.45,slope)+smoothstep(.13,.04,te+(g2-.5)*.1);c=mix(c,vec3(.93,.95,.99),clamp(sn,0.,1.));
 c=mix(vec3(.86,.77,.55),c,smoothstep(.16,.5,h+(g2-.5)*.2));
 if(h<0.){float d=-h;c=mix(vec3(.80,.74,.54),vec3(.18,.42,.45),smoothstep(0.,3.,d));}
 float sh=1.;if(h>-.4){vec3 q=vec3(p.x,h*.62+.12,p.y);float t=.35;float pen=1.;for(int i=0;i<44;i++){vec3 r=q+uSun*t;float d=r.y-max(0.,hd(r.xz))*.62;pen=min(pen,.5+d*5./(1.+t*.25));if(pen<0.)break;t+=.25+t*.055;}sh=clamp(pen,0.,1.);}
 float ao=0.;for(int i=0;i<8;i++){float an=float(i)*.785;vec2 d=vec2(cos(an),sin(an));ao+=max(0.,hb(p+d*3.)-h)*.35+max(0.,hb(p+d*1.2)-h)*.4;}ao=1./(1.+ao*.16);
 float df=max(0.,dot(n,uSun));vec3 L=vec3(1.30,1.16,.92)*df*sh+vec3(.36,.45,.60)*ao*(.62+.38*n.y)+vec3(.10,.08,.05);
 c*=L;c=mix(c,vec3(.10,.30,.42)*(.7+.5*df),riv*step(0.,h));o=vec4(c*.92,riv);}`;
const S_OWN = HEAD + `in vec2 u;out vec4 o;uniform sampler2D uI;uniform vec2 uWH;uniform vec3 uP[24];${NOISE}
void main(){vec2 p=u*uWH;p+=vec2(vn(p*.9)-.5,vn(p*.9+40.)-.5)*1.1+vec2(vn(p*2.7+5.)-.5,vn(p*2.7+70.)-.5)*.45;ivec2 c=ivec2(floor(p));float ac[24];for(int i=0;i<24;i++)ac[i]=0.;
 for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ivec2 k=clamp(c+ivec2(x,y),ivec2(0),ivec2(uWH)-1);int id=int(texelFetch(uI,k,0).r*255.+.5);if(id==255)continue;vec2 d=vec2(k)+.5-p;ac[id]+=exp(-dot(d,d)*.75);}
 float b=0.,s=0.;int bi=0;for(int i=0;i<24;i++){if(ac[i]>b){s=b;b=ac[i];bi=i;}else if(ac[i]>s)s=ac[i];}
 if(b<=0.||bi==0){o=vec4(0);return;}float d=(b-s)/(b+s);float e=1.-smoothstep(0.,.97,d);o=vec4(uP[bi],.4+.6*e);}`;
const V_TER = HEAD + `layout(location=0)in vec2 a;uniform mat4 uM;uniform sampler2D uH;uniform vec2 uWH;out vec2 p;out float h;out float dz;void main(){p=a;h=texture(uH,a/uWH).r;gl_Position=uM*vec4(a.x,h*.62,a.y,1);dz=gl_Position.w;}`;
const COMMON = `uniform float uT,uFog,uSnow,uFlash,uGloom,uDist;
vec3 post(vec3 c,float dz){c*=1.-uGloom*.45;c=mix(c,vec3(.80,.86,.90)*(1.-uGloom*.5),smoothstep(uFog,uFog*3.2,dz)*.75);return c+uFlash;}`;
const S_TER = HEAD + `in vec2 p;in float h;in float dz;out vec4 o;uniform sampler2D uB,uO,uS,uN,uA;uniform vec2 uWH;uniform float uTint;uniform vec4 uCur;uniform vec3 uCurC;${COMMON}
void main(){vec2 u=p/uWH;vec4 b=texture(uB,u);vec4 w=texture(uO,u);vec4 s=texture(uS,u);vec3 c=b.rgb;float n1=texture(uN,p*.11).r,n2=texture(uN,p*.43).g,close=smoothstep(170.,35.,uDist);
 c*=1.+((n2-.5)*.34+(n1-.5)*.2)*close;
 float L=dot(c,vec3(.3,.55,.15));
 c=mix(c,mix(vec3(.95,.74,.42),vec3(.72,.48,.26),n1)*(L*1.6+.12),s.r*.72*step(0.,h));
 c=mix(c,vec3(.13,.11,.10)+vec3(.9,.28,.05)*pow(max(0.,n2-.35),2.)*1.2*step(.9,s.b),s.b*.72*(.55+n1*.6));
 c=mix(c,vec3(.42,.52,.22)*(L*1.5+.1),s.a*.55);
 vec4 ax=texture(uA,u);float te=ax.g;{float ur=smoothstep(.30,.62,ax.b+(n2-.5)*.22);vec3 dirt=mix(vec3(.70,.58,.40),vec3(.60,.50,.36),n2);dirt=mix(dirt,vec3(.62,.60,.57)*(.85+n2*.3),smoothstep(.80,1.,ax.b));c=mix(c,dirt*(L*1.1+.42),ur*.80*step(0.,h));}float sn=uSnow*smoothstep(1.02-.55*uSnow*.6,.35,te+(n1-.5)*.4);c=mix(c,vec3(.90,.94,1.)*(L*.95+.42),sn*.85*step(0.,h));
 if(w.a>.01&&h>-.3){float e=clamp((w.a-.4)/.6,0.,1.),cv=min(1.,w.a/.4);vec3 t=w.rgb;vec3 f=t*(L*1.35+.26);c=mix(c,f,cv*uTint*.88);float band=smoothstep(.30,.86,e);c=mix(c,t*(L*.7+.72),cv*band*.72);c=mix(c,vec3(.10,.07,.06),smoothstep(.90,1.,e)*.72*cv);}
 if(b.a>.05&&h>0.){float g=texture(uN,p*.21+vec2(uT*.02,uT*.013)).g;c=mix(c,vec3(.16,.40,.52)+pow(g,5.)*2.2,b.a*.72*(1.-sn*.7));}
 if(s.g>.01&&h>0.){float g=texture(uN,p*.10+uT*.02).r,m=s.g*smoothstep(3.4,.8,h+n1);c=mix(c,vec3(.27,.40,.42)+pow(g,4.)*1.1,m*.86);}
 float cl=smoothstep(.52,.78,texture(uN,p*.0042+vec2(uT*.0016,uT*.0007)).r*.62+texture(uN,p*.011-vec2(uT*.002,0.)).g*.42);c*=1.-cl*.22;
 if(uCur.w>0.){float d=distance(p,uCur.xy),r=uCur.z,a=atan(p.y-uCur.y,p.x-uCur.x);float ln=smoothstep(.5,.0,abs(d-r)-max(.12,uDist*.0012));float in_=smoothstep(r,r*.2,d);c=mix(c,uCurC,ln*(.65+.35*step(0.,sin(a*14.+uT*2.))));c=mix(c,uCurC,(1.-step(r,d))*.17);}
 o=vec4(post(c,dz),1);}`;
const V_WAT = HEAD + `uniform mat4 uM;uniform vec2 uWH;out vec2 p;out float dz;void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);p=(q*5.-2.)*uWH;gl_Position=uM*vec4(p.x,-.02,p.y,1);dz=gl_Position.w;}`;
const S_WAT = HEAD + `in vec2 p;in float dz;out vec4 o;uniform sampler2D uH,uN;uniform vec2 uWH;uniform vec3 uEye,uSun;${COMMON}
void main(){vec2 u=p/uWH;bool in_=u.x>0.&&u.y>0.&&u.x<1.&&u.y<1.;float h=in_?texture(uH,u).r:-9.;vec2 ed=min(u,1.-u)*uWH;float edge=min(ed.x,ed.y);h=mix(-9.,h,smoothstep(0.,6.,edge));float d=max(0.,-h);
 vec2 a=texture(uN,p*.047+vec2(uT*.010,uT*.006)).rg-.5,b=texture(uN,p*.131-vec2(uT*.017,-uT*.011)).rg-.5;vec2 k=(a+b*.8);float nr=smoothstep(230.,50.,uDist);vec3 n=normalize(vec3(k.x*(.16+.3*nr),1.,k.y*(.16+.3*nr)));vec3 v=normalize(uEye-vec3(p.x,0.,p.y));
 vec3 c=mix(vec3(.24,.62,.62),vec3(.07,.30,.43),smoothstep(.3,3.6,d));c=mix(c,vec3(.035,.17,.30),smoothstep(3.,9.,d));c*=.88+k.x*.55;float fr=pow(1.-max(0.,dot(n,v)),4.);c=mix(c,vec3(.72,.84,.92),fr*.55);
 float sp=pow(max(0.,dot(reflect(-uSun,n),v)),260.);c+=vec3(1.,.93,.75)*sp*.28*nr;
 float fo=sin(d*9.-uT*1.3+a.x*9.)*.5+.5;float f=smoothstep(.75,.05,d)*smoothstep(.45,.95,fo+b.y*.9)+smoothstep(.16,.02,d)*.7;c=mix(c,vec3(.94,.98,.97),clamp(f,0.,1.)*.8);c=mix(c,vec3(.82,.90,.95),uSnow*.35*smoothstep(3.,.4,d));
 float al=smoothstep(.0,1.5,d)*.62+.34;float far=smoothstep(-.5,-1.8,min(min(u.x,u.y),min(1.-u.x,1.-u.y)));c=post(c,dz);c=mix(c,vec3(.80,.86,.90)*(1.-uGloom*.5),far);o=vec4(c,in_?mix(al,1.,smoothstep(1.5,4.,d)):1.);}`;
const V_INS = HEAD + `layout(location=0)in vec3 a;layout(location=1)in vec3 n;layout(location=2)in vec4 c;layout(location=3)in vec4 i;layout(location=4)in vec2 s;layout(location=5)in vec4 t;
uniform mat4 uM;uniform vec3 uSun;uniform float uT,uSh,uSnow;out vec3 col;out float dz;out float em;
void main(){vec3 q=a*vec3(s.x,s.x*s.y,s.x);float k=c.a;if(k>2.5){float w=a.x;q.z+=sin(uT*5.+i.x*3.+a.x*4.)*.13*w*s.x;q.y+=sin(uT*4.+a.x*3.)*.04*w*s.x;}
 float cs=cos(i.w),sn=sin(i.w);q=vec3(q.x*cs-q.z*sn,q.y,q.x*sn+q.z*cs);vec3 N=vec3(n.x*cs-n.z*sn,n.y,n.x*sn+n.z*cs);
 if(uSh>.5){float y=max(0.,q.y);q.xz-=uSun.xz/uSun.y*y*.8;q.y=.05;col=vec3(0);em=0.;}
 else{vec3 b=k>.5&&(k<1.5||k>2.5)?t.rgb*c.rgb:c.rgb;b=mix(b,b*t.rgb*1.6,k<.5?t.a:0.);b=mix(b,vec3(.93,.96,1.),uSnow*smoothstep(.2,.75,N.y)*.8);float d=max(0.,dot(N,uSun));if(k>2.5)d=abs(dot(N,uSun))*.6+.4;col=b*(vec3(1.24,1.10,.88)*d+vec3(.38,.45,.58)*(.65+.35*N.y));em=k>1.5&&k<2.5?1.:0.;if(em>.5)col=c.rgb;}
 gl_Position=uM*vec4(i.xyz+q,1);dz=gl_Position.w;}`;
const S_INS = HEAD + `in vec3 col;in float dz;in float em;out vec4 o;uniform float uSh;${COMMON}void main(){if(uSh>.5){o=vec4(.03,.04,.09,.36);return;}o=vec4(post(col,dz),1);}`;
const V_PAR = HEAD + `layout(location=0)in vec4 p;layout(location=1)in vec4 c;layout(location=2)in vec4 v;uniform mat4 uM;uniform vec3 uR,uU,uEye;out vec2 q;out vec4 col;out float k;
void main(){q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;float ty=floor(v.w+.5);k=ty;float add=0.;col=c;vec3 w;
 if(ty==3.)w=p.xyz+vec3(q.x,0.,q.y)*p.w;else if(ty==2.||ty==5.){vec3 ax=v.xyz;vec3 s=normalize(cross(ax,uEye-p.xyz));w=p.xyz+ax*q.y*.5+s*q.x*p.w;}else{float an=v.x,cs=cos(an),sn=sin(an);vec2 r=vec2(q.x*cs-q.y*sn,q.x*sn+q.y*cs);w=p.xyz+(uR*r.x+uU*r.y)*p.w;}
 gl_Position=uM*vec4(w,1);if(ty==6.||ty==0.)gl_Position.z-=.004*gl_Position.w;}`;
const S_PAR = HEAD + `in vec2 q;in vec4 col;in float k;out vec4 o;uniform sampler2D uN;uniform float uGloom;
void main(){float r=length(q),a;vec3 c=col.rgb;if(k<.5){float n=texture(uN,q*.16+col.rg*3.).r;a=smoothstep(1.,.15,r+(n-.5)*.7);c*=.78+.34*smoothstep(1.,-1.,q.y+(n-.5));o=vec4(c*a*col.a,a*col.a);}
 else if(k<1.5){a=exp(-r*r*4.5)*smoothstep(1.,.7,r);o=vec4(c*a*col.a,0.);}
 else if(k<2.5){a=(1.-abs(q.x))*(1.-abs(q.y));o=vec4(c*a*col.a,a*col.a*.5);}
 else if(k<3.5){a=smoothstep(.16,.0,abs(r-.82))*col.a;o=vec4(c*a,a*.25);}
 else if(k<4.5){a=smoothstep(1.,.3,r)*col.a;o=vec4(c*a,a);}
 else if(k<5.5){a=exp(-q.x*q.x*9.)*col.a;o=vec4(mix(c,vec3(1),exp(-q.x*q.x*40.))*a,0.);}
 else{float n=texture(uN,q*.22+col.rg).r*.6+texture(uN,q*.5-col.rg).g*.4;a=smoothstep(1.,.2,r+(n-.45)*1.1);c*=.80+.30*smoothstep(.9,-.6,-q.y+(n-.5)*1.2);o=vec4(c*a*col.a,a*col.a);}}`;

class Engine {
  constructor(cv) {
    this.cv = cv; const gl = this.gl = cv.getContext('webgl2', { antialias: true, stencil: true, alpha: false, powerPreference: 'high-performance' }); if (!gl) throw Error('此瀏覽器不支援 WebGL2');
    this.mobile = Math.min(screen.width, screen.height) < 820; this.q = 1; this.BK = this.mobile ? 5 : 8; if (gl.getParameter(gl.MAX_TEXTURE_SIZE) < W * this.BK) this.BK = 5;
    this.cam = { x: W / 2, z: H / 2, d: 330, yaw: 0, tx: W / 2, tz: H / 2, td: 330, tyaw: 0 }; this.shake = 0; this.flash = 0; this.gloom = 0; this.snow = 0; this.time = 0; this.cur = null; this.tint = .5; this.wFx = 1;
    const P = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a.replace('[0]', '')] = gl.getUniformLocation(p, a); } return { p, u }; };
    this.pBake = P(QUAD, S_BAKE); this.pOwn = P(QUAD, S_OWN); this.pTer = P(V_TER, S_TER); this.pWat = P(V_WAT, S_WAT); this.pIns = P(V_INS, S_INS); this.pPar = P(V_PAR, S_PAR);
    const T = (w, h, i, f, t, lin, wrap) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, i, w, h, 0, f, t, null); const m = lin ? gl.LINEAR : gl.NEAREST; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, m); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, m); const r = wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, r); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, r); return x; };
    this.tH = T(W, H, gl.R16F, gl.RED, gl.FLOAT, 1); this.tA = T(W, H, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, 1); this.tI = T(W, H, gl.R8, gl.RED, gl.UNSIGNED_BYTE, 0); this.tS = T(W / 2, H / 2, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, 1);
    this.bw = W * this.BK; this.bh = H * this.BK; this.tB = T(this.bw, this.bh, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, 1); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    this.OK = 4; this.tO = T(W * 4, H * 4, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, 1); this.tR = T(4, 4, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, 1);
    const F = t => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return f; }; this.fB = F(this.tB); this.fO = F(this.tO); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    { // 可接續的雜訊貼圖
      const n = 256, d = new Uint8Array(n * n * 4), r = makeRng(77), lay = c => { const o = new Float32Array(n * n); let am = 1, tot = 0; for (let g = 8; g <= 128; g *= 2) { const v = new Float32Array(g * g).map(() => r.f()); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x / n * g, Y = y / n * g, i = X | 0, j = Y | 0, a = X - i, b = Y - j, u = a * a * (3 - 2 * a), w = b * b * (3 - 2 * b), q = (i, j) => v[(j % g) * g + i % g]; o[y * n + x] += am * ((q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - w) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * w); } tot += am; am *= .55; } let lo = 9, hi = -9; for (const z of o) { lo = Math.min(lo, z); hi = Math.max(hi, z); } for (let i = 0; i < n * n; i++) d[i * 4 + c] = 255 * (o[i] - lo) / (hi - lo); }; lay(0); lay(1); lay(2);
      this.tN = T(n, n, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, 1, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, n, n, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    }
    this.idB = new Uint8Array(W * H).fill(255); this.stB = new Uint8Array(W / 2 * H / 2 * 4); this.pal = new Float32Array(72);
    this.vNone = gl.createVertexArray();
    this.meshes = {}; this.batches = {}; for (const k in G.Models) this.addMesh(k, G.Models[k]());
    // 粒子
    this.PN = this.mobile ? 1800 : 3600; const N = this.PN; this.pn = 0; this.pp = new Float32Array(N * 16); this.pd = new Float32Array(N * 12); // 模擬資料 / 上傳資料
    this.pv = gl.createVertexArray(); gl.bindVertexArray(this.pv); this.pb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.pb); gl.bufferData(gl.ARRAY_BUFFER, this.pd.byteLength, gl.DYNAMIC_DRAW); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null);
    this.VP = new Float32Array(16); this.eye = [0, 0, 0]; this.clouds = []; const r = makeRng(5); for (let i = 0; i < (this.mobile ? 26 : 44); i++) { const gx = r.f() * W * 1.3 - W * .15, gz = r.f() * H * 1.3 - H * .15; for (let j = 0; j < 3; j++) this.clouds.push([gx + r.r(-16, 16), 38 + r.r(-2, 5), gz + r.r(-7, 7), r.r(11, 20), r.f() * 6.28, r.f(), r.f()]); }
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); G.onGLLost && G.onGLLost(); });
  }
  addMesh(k, g) { const gl = this.gl, v = gl.createVertexArray(); gl.bindVertexArray(v); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 40, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 40, 12); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 40, 24); const ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, 40, 0); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 2, gl.FLOAT, false, 40, 16); gl.enableVertexAttribArray(5); gl.vertexAttribPointer(5, 4, gl.FLOAT, false, 40, 24); for (const i of [3, 4, 5]) gl.vertexAttribDivisor(i, 1); gl.bindVertexArray(null); this.meshes[k] = { v, ib, n: g.length / 10, c: 0, cap: 0 }; }
  setInst(k, arr, n) { const gl = this.gl, m = this.meshes[k]; m.c = n; if (!n) return; gl.bindBuffer(gl.ARRAY_BUFFER, m.ib); if (n > m.cap) { m.cap = Math.ceil(n * 1.4) + 8; gl.bufferData(gl.ARRAY_BUFFER, m.cap * 40, gl.DYNAMIC_DRAW); } gl.bufferSubData(gl.ARRAY_BUFFER, 0, arr, 0, n * 10); }
  setWorld(w) {
    const gl = this.gl; this.w = w; this.hv = Float32Array.from(w.h); this.upH(0, 0, W, H); const a = new Uint8Array(W * H * 4); for (let i = 0; i < W * H; i++) { a[i * 4] = 255 * Math.min(1, w.moist[i] + w.wet[i] * .3); a[i * 4 + 1] = 255 * w.temp[i]; a[i * 4 + 2] = 0; a[i * 4 + 3] = w.h[i] > .3 ? 255 * Math.max(0, Math.min(1, (w.moist[i] - .5) * 3)) : 0; } gl.bindTexture(gl.TEXTURE_2D, this.tA); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, a); this.aux = a;
    const c = document.createElement('canvas'), s = this.BK > 5 ? 6 : 4; c.width = W * s; c.height = H * s; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#fff'; const nz = makeNoise(makeRng(w.seed + 3)); for (const l of w.rivers) for (let i = 1; i < l.length; i++) { const p = l[Math.max(0, i - 2)], a = l[i - 1], b = l[i], j = q => [q[0] + nz.n2(q[0] * .4, q[1] * .4) * .7, q[1] + nz.n2(q[0] * .4 + 50, q[1] * .4) * .7], A = j(a), B = j(b), C = j(l[Math.min(l.length - 1, i + 1)]); x.lineWidth = Math.max(.35, a[2] * .62) * s; x.beginPath(); x.moveTo((A[0] + B[0]) / 2 * s, (A[1] + B[1]) / 2 * s); x.quadraticCurveTo(B[0] * s, B[1] * s, (B[0] + C[0]) / 2 * s, (B[1] + C[1]) / 2 * s); x.stroke(); }
    gl.bindTexture(gl.TEXTURE_2D, this.tR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
    // 地形網格：只留陸地與淺海
    const id = []; for (let y = 0; y < H - 1; y++) for (let q = 0; q < W - 1; q++) { let m = -99; for (let b = -1; b < 3; b++) for (let a = -1; a < 3; a++) m = Math.max(m, w.h[Math.min(H - 1, Math.max(0, y + b)) * W + Math.min(W - 1, Math.max(0, q + a))]); if (m < -4) continue; const i = y * W + q; id.push(i, i + W, i + 1, i + 1, i + W, i + W + 1); }
    if (!this.vT) { this.vT = gl.createVertexArray(); gl.bindVertexArray(this.vT); const v = new Float32Array(W * H * 2); for (let i = 0; i < W * H; i++) { v[i * 2] = i % W + .5; v[i * 2 + 1] = ((i / W) | 0) + .5; } const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); this.iT = gl.createBuffer(); } gl.bindVertexArray(this.vT); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.iT); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(id), gl.STATIC_DRAW); this.nT = id.length; gl.bindVertexArray(null);
    this.idB.fill(255); for (let i = 0; i < W * H; i++) if (w.pid[i] >= 0) this.idB[i] = 0; this.pn = 0; this.bake(0, 0, W, H); this.ownerUp(0, 0, W, H);
  }
  upH(x, y, w, h) { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.tH); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, W); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, w, h, gl.RED, gl.FLOAT, this.hv, y * W + x); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); }
  bind(i, t) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.activeTexture(gl.TEXTURE0); }
  quad(p, f, k, x, y, w, h) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, W * k, H * k); gl.enable(gl.SCISSOR_TEST); gl.scissor(x * k, y * k, w * k, h * k); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.bindVertexArray(this.vNone); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
  bake(x, y, w, h) { const gl = this.gl, p = this.pBake; x = Math.max(0, x | 0); y = Math.max(0, y | 0); w = Math.min(W - x, Math.ceil(w)); h = Math.min(H - y, Math.ceil(h)); gl.useProgram(p.p); this.bind(0, this.tH); this.bind(1, this.tA); this.bind(2, this.tR); gl.uniform1i(p.u.uH, 0); gl.uniform1i(p.u.uA, 1); gl.uniform1i(p.u.uR, 2); gl.uniform3fv(p.u.uSun, SUN); gl.uniform2f(p.u.uWH, W, H); this.quad(p, this.fB, this.BK, x, y, w, h); gl.bindTexture(gl.TEXTURE_2D, this.tB); gl.generateMipmap(gl.TEXTURE_2D); }
  setPal(list) { for (let i = 0; i < list.length && i < 23; i++) { const c = parseInt(list[i].slice(1), 16); this.pal[i * 3 + 3] = (c >> 16) / 255; this.pal[i * 3 + 4] = ((c >> 8) & 255) / 255; this.pal[i * 3 + 5] = (c & 255) / 255; } }
  ownerUp(x, y, w, h) { const gl = this.gl, p = this.pOwn; x = Math.max(0, x); y = Math.max(0, y); w = Math.min(W - x, w); h = Math.min(H - y, h); gl.bindTexture(gl.TEXTURE_2D, this.tI); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, W); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, w, h, gl.RED, gl.UNSIGNED_BYTE, this.idB, y * W + x); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); gl.useProgram(p.p); this.bind(0, this.tI); gl.uniform1i(p.u.uI, 0); gl.uniform2f(p.u.uWH, W, H); gl.uniform3fv(p.u.uP, this.pal); const X = Math.max(0, x - 3), Y = Math.max(0, y - 3); this.quad(p, this.fO, this.OK, X, Y, Math.min(W - X, w + 6), Math.min(H - Y, h + 6)); }
  urbanUp(u, y, h) { const a = this.aux, gl = this.gl; for (let i = y * W, n = (y + h) * W; i < n; i++) a[i * 4 + 2] = u[i]; gl.bindTexture(gl.TEXTURE_2D, this.tA); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, W, h, gl.RGBA, gl.UNSIGNED_BYTE, a, y * W * 4); }
  stateUp() { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.tS); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, W / 2, H / 2, gl.RGBA, gl.UNSIGNED_BYTE, this.stB); }
  ground(x, z) { if (x < 0 || z < 0 || x >= W - 1 || z >= H - 1) return 0; x -= .5; z -= .5; const i = Math.max(0, x | 0), j = Math.max(0, z | 0), a = x - i, b = z - j, h = this.hv, k = j * W + i; return Math.max(0, ((h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + W] * (1 - a) + h[k + W + 1] * a) * b)) * HS; }
  // ---- 相機 ----
  resize() { const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, this.mobile ? 2 : 1.75) * this.q; const a = Math.round(w * d), b = Math.round(h * d); if (this.cv.width !== a || this.cv.height !== b) { this.cv.width = a; this.cv.height = b; } this.vw = w; this.vh = h; this.maxD = Math.max(H * .56, W * (w < h ? .58 : .47) / (w / h)) / Math.tan(.30) * .9; }
  camera(dt) {
    const c = this.cam, k = 1 - Math.exp(-dt * 9); c.td = Math.max(24, Math.min(this.maxD, c.td)); const m = Math.max(0, 1 - c.td / this.maxD); c.tx = Math.max(W * .5 - W * .47 * Math.min(1, m * 1.6 + (this.vw < this.vh ? .5 : .02)), Math.min(W * .5 + W * .47 * Math.min(1, m * 1.6 + (this.vw < this.vh ? .5 : .02)), c.tx)); c.tz = Math.max(H * .5 - H * .47 * Math.min(1, m * 1.6), Math.min(H * .5 + H * .5 * Math.min(1, m * 1.6), c.tz));
    c.x += (c.tx - c.x) * k; c.z += (c.tz - c.z) * k; c.d += (c.td - c.d) * k; c.yaw += (c.tyaw - c.yaw) * k; const t = Math.min(1, Math.max(0, (c.d - 24) / 190)), pit = .66 + .46 * Math.sqrt(t); const gy = this.ground(c.x, c.z) * (1 - t * .8); this.pit = pit;
    let sx = 0, sy = 0; if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 1.1); const a = this.shake * this.shake * c.d * .012; sx = (Math.random() - .5) * a; sy = (Math.random() - .5) * a; }
    const cy = Math.cos(c.yaw), sny = Math.sin(c.yaw), cp = Math.cos(pit), sp = Math.sin(pit), f = [-sny * cp * -1, -sp, -cy * cp]; const e = this.eye; e[0] = c.x - f[0] * c.d + sx; e[1] = gy - f[1] * c.d + sy; e[2] = c.z - f[2] * c.d; const r = [cy, 0, sny], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]]; this.R = r; this.U = u; this.F = f;
    const as = this.vw / this.vh, tf = 1 / Math.tan(.30), n = Math.max(2, c.d * .12), fa = c.d * 4 + 300, A = tf / as, B = tf, C = -(fa + n) / (fa - n), D = -2 * fa * n / (fa - n), dr = -(r[0] * e[0] + r[1] * e[1] + r[2] * e[2]), du = -(u[0] * e[0] + u[1] * e[1] + u[2] * e[2]), df = f[0] * e[0] + f[1] * e[1] + f[2] * e[2]; const M = this.VP; for (let i = 0; i < 3; i++) { M[i * 4] = A * r[i]; M[i * 4 + 1] = B * u[i]; M[i * 4 + 2] = -C * f[i]; M[i * 4 + 3] = f[i]; } M[12] = A * dr; M[13] = B * du; M[14] = C * df + D; M[15] = -df;
  }
  proj(x, y, z, o) { const M = this.VP, w = M[3] * x + M[7] * y + M[11] * z + M[15]; o[0] = ((M[0] * x + M[4] * y + M[8] * z + M[12]) / w * .5 + .5) * this.vw; o[1] = (.5 - (M[1] * x + M[5] * y + M[9] * z + M[13]) / w * .5) * this.vh; o[2] = w; return o; }
  pick(px, py) { const nx = px / this.vw * 2 - 1, ny = 1 - py / this.vh * 2, t = Math.tan(.30), as = this.vw / this.vh, d = [0, 1, 2].map(i => this.F[i] + this.R[i] * nx * t * as + this.U[i] * ny * t), e = this.eye; if (d[1] >= -.01) return null; let s = (e[1] - 14) / -d[1]; s = Math.max(0, s); const st = Math.max(.2, this.cam.d * .004); for (let i = 0; i < 500; i++) { const x = e[0] + d[0] * s, y = e[1] + d[1] * s, z = e[2] + d[2] * s; if (y <= this.ground(x, z)) return [x, z]; s += st; } return null; }
  // ---- 粒子 ---- 型：0煙 1光點 2雨絲 3地環 4雪片 5光束 6雲
  part(ty, x, y, z, vx, vy, vz, life, size, grow, r, g, b, a, grav, drag) { let i = this.pn; if (i >= this.PN) i = (Math.random() * this.PN) | 0; else this.pn++; const p = this.pp, k = i * 16; p[k] = x; p[k + 1] = y; p[k + 2] = z; p[k + 3] = vx; p[k + 4] = vy; p[k + 5] = vz; p[k + 6] = life; p[k + 7] = life; p[k + 8] = size; p[k + 9] = grow; p[k + 10] = r; p[k + 11] = g; p[k + 12] = b; p[k + 13] = a; p[k + 14] = grav || 0; p[k + 15] = ty + (drag ? .25 : 0); }
  parts(dt) {
    const p = this.pp, d = this.pd; let n = this.pn; for (let i = 0; i < n; i++) { let k = i * 16; p[k + 6] -= dt; if (p[k + 6] <= 0) { n--; if (i < n) p.copyWithin(k, n * 16, n * 16 + 16); i--; continue; } const ty = p[k + 15] | 0; if (ty !== 5) { p[k + 4] -= p[k + 14] * dt; if (p[k + 15] - ty > .2) { const f = Math.exp(-dt * 2.2); p[k + 3] *= f; p[k + 4] *= f; p[k + 5] *= f; } p[k] += p[k + 3] * dt; p[k + 1] += p[k + 4] * dt; p[k + 2] += p[k + 5] * dt; } p[k + 8] += p[k + 9] * dt; const q = i * 12, t = p[k + 6] / p[k + 7], al = p[k + 13] * Math.min(1, t * 1.6) * Math.min(1, (1 - t) * 8 + (ty === 5 || ty === 1 || ty === 2 ? 1 : 0)); d[q] = p[k]; d[q + 1] = p[k + 1]; d[q + 2] = p[k + 2]; d[q + 3] = p[k + 8]; d[q + 4] = p[k + 10]; d[q + 5] = p[k + 11]; d[q + 6] = p[k + 12]; d[q + 7] = al; const s = ty === 2 ? .035 : 1; d[q + 8] = ty === 0 || ty === 6 ? p[k + 10] * 9 + t : p[k + 3] * s; d[q + 9] = p[k + 4] * s; d[q + 10] = p[k + 5] * s; d[q + 11] = ty; } this.pn = n; return n;
  }
  common(p) { const gl = this.gl, u = p.u; gl.useProgram(p.p); gl.uniformMatrix4fv(u.uM, false, this.VP); u.uT && gl.uniform1f(u.uT, this.time % 3600); u.uFog && gl.uniform1f(u.uFog, this.cam.d * 1.25 + 40); u.uSnow && gl.uniform1f(u.uSnow, this.snow); u.uFlash && gl.uniform1f(u.uFlash, this.flash); u.uGloom && gl.uniform1f(u.uGloom, this.gloom); u.uDist && gl.uniform1f(u.uDist, this.cam.d); u.uWH && gl.uniform2f(u.uWH, W, H); u.uSun && gl.uniform3fv(u.uSun, SUN); u.uEye && gl.uniform3fv(u.uEye, this.eye); }
  frame(dt, hide) {
    const gl = this.gl; this.time += dt; this.flash = Math.max(0, this.flash - dt * 2.6); this.resize(); this.camera(dt); const np = this.parts(dt);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.cv.width, this.cv.height); const g = 1 - this.gloom * .5; gl.clearColor(.80 * g, .86 * g, .90 * g, 1); gl.clearStencil(0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.disable(gl.CULL_FACE);
    let p = this.pTer; this.common(p);[[0, 'uH', this.tH], [1, 'uB', this.tB], [2, 'uO', this.tO], [3, 'uS', this.tS], [4, 'uN', this.tN], [5, 'uA', this.tA]].forEach(([i, n, t]) => { this.bind(i, t); gl.uniform1i(p.u[n], i); }); gl.uniform1f(p.u.uTint, this.tint); const c = this.cur; gl.uniform4f(p.u.uCur, c ? c.x : 0, c ? c.y : 0, c ? c.r : 0, c ? 1 : 0); gl.uniform3f(p.u.uCurC, ...(c ? c.c : [1, 1, 1])); gl.bindVertexArray(this.vT); gl.drawElements(gl.TRIANGLES, this.nT, gl.UNSIGNED_INT, 0);
    // 水
    p = this.pWat; this.common(p); gl.uniform1i(p.u.uH, 0); gl.uniform1i(p.u.uN, 4); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); gl.bindVertexArray(this.vNone); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    // 物件與平面影子
    p = this.pIns; this.common(p); const far = this.cam.d > 260; if (!far && this.q > .6) { gl.uniform1f(p.u.uSh, 1); gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.depthMask(false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-3, -6); for (const k in this.meshes) { const m = this.meshes[k]; if (!m.c || m.noSh || (hide && hide(k))) continue; gl.bindVertexArray(m.v); gl.drawArraysInstanced(gl.TRIANGLES, 0, m.n, m.c); } gl.disable(gl.POLYGON_OFFSET_FILL); gl.depthMask(true); gl.disable(gl.STENCIL_TEST); }
    gl.disable(gl.BLEND); gl.uniform1f(p.u.uSh, 0); for (const k in this.meshes) { const m = this.meshes[k]; if (!m.c || (hide && hide(k))) continue; gl.bindVertexArray(m.v); gl.drawArraysInstanced(gl.TRIANGLES, 0, m.n, m.c); }
    // 粒子與雲
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); p = this.pPar; this.common(p); gl.uniform3fv(p.u.uR, this.R); gl.uniform3fv(p.u.uU, this.U); gl.uniform1i(p.u.uN, 4); gl.bindVertexArray(this.pv); gl.bindBuffer(gl.ARRAY_BUFFER, this.pb); if (np) { gl.bufferData(gl.ARRAY_BUFFER, this.pd.byteLength, gl.DYNAMIC_DRAW); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.pd, 0, np * 12); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, np); }
    const ca = Math.max(0, Math.min(1, (this.cam.d - 105) / 120)) * .17 * this.wFx; if (ca > .01) { const d = this.cd || (this.cd = new Float32Array(this.clouds.length * 12)); let k = 0; for (const q of this.clouds) { let x = (q[0] + this.time * .8 + W * .2) % (W * 1.4) - W * .2; const e = Math.min(1, Math.min(x + W * .2, W * 1.2 - x) / 30); d[k] = x; d[k + 1] = q[1]; d[k + 2] = q[2]; d[k + 3] = q[3]; const v = g; d[k + 4] = .97 * v; d[k + 5] = .985 * v; d[k + 6] = v; d[k + 7] = ca * e; d[k + 8] = q[4]; d[k + 11] = 6; k += 12; } gl.bufferData(gl.ARRAY_BUFFER, this.pd.byteLength, gl.DYNAMIC_DRAW); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d, 0, k); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, k / 12); }
    gl.depthMask(true); gl.disable(gl.BLEND); gl.bindVertexArray(null);
  }
}
G.Engine = Engine; G.HS = HS;
})(globalThis);
