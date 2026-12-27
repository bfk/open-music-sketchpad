// feel my goosebumps: one field of hairs, fourteen states. usage: field CLIP [frame...|all]  -> rgb24 on stdout
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <stdint.h>
#define W 1920
#define HH 1080
#define FPS 30
#define PI 3.14159265f
typedef struct{float x,y,z;}V;
static inline V v3(float x,float y,float z){V a={x,y,z};return a;}
static inline V add(V a,V b){return v3(a.x+b.x,a.y+b.y,a.z+b.z);}
static inline V sub(V a,V b){return v3(a.x-b.x,a.y-b.y,a.z-b.z);}
static inline V mul(V a,float k){return v3(a.x*k,a.y*k,a.z*k);}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline V nrm(V a){return mul(a,1/sqrtf(dot(a,a)+1e-12f));}
static inline V crs(V a,V b){return v3(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
static inline float cl(float x,float a,float b){return x<a?a:x>b?b:x;}
static inline float ss(float a,float b,float x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
static inline float mix(float a,float b,float t){return a+(b-a)*t;}
static inline V mixv(V a,V b,float t){return add(mul(a,1-t),mul(b,t));}
static inline float ga(float x){return expf(-x*x);}
static uint32_t rs=1;static inline float rnd(){rs^=rs<<13;rs^=rs>>17;rs^=rs<<5;return (rs>>8)/16777216.f;}

enum{NIGHT,ONE,JUMP,SILENCE,GETOUT,SIX,FALL,DARK,BREATH,DIVE,UNDER,AIR,WAVES,WATERS,NCLIP};
static const char*names[]={"night","one","jump","silence","getout","six","fall","dark","breath","dive","under","air","waves","waters"};
// A = where the hold begins, P = its period, both in seconds
static const float A_[]={72,80,28,8,64,34,34,54,14,5,64,30,88,46}, P_[]={20,16,16,20,16,12.5f,10,20,10,4,20,20,16,24};
static const float GAIN[]={2.1f,2.5f,1.35f,1.7f,1.55f,1,1,1.25f,1.75f,1.3f,1.15f,1.45f,2.7f,2.1f};
static int C;static float P;

// ---- buffers: a pyramid, so that out-of-focus hairs are drawn small and spread wide
#define NL 6
static float*B[NL];static int BW[NL],BH[NL];
static inline void px(int l,int x,int y,float a,V c){if((unsigned)x>=(unsigned)BW[l]||(unsigned)y>=(unsigned)BH[l])return;float*p=B[l]+3*(y*BW[l]+x);p[0]+=a*c.x;p[1]+=a*c.y;p[2]+=a*c.z;}
static void thin(int l,float x0,float y0,float x1,float y1,V c0,V c1){
  float dx=x1-x0,dy=y1-y0;if(fmaxf(x0,x1)<0||fmaxf(y0,y1)<0||fminf(x0,x1)>BW[l]||fminf(y0,y1)>BH[l])return;
  float m=fmaxf(fabsf(dx),fabsf(dy));if(m>4000)return;float len=sqrtf(dx*dx+dy*dy);
  int n=(int)ceilf(m);if(n<1)n=1;float k=len/n;
  for(int i=0;i<n;i++){float u=(i+.5f)/n,x=x0+dx*u-.5f,y=y0+dy*u-.5f;V c=mul(mixv(c0,c1,u),k);int ix=(int)floorf(x),iy=(int)floorf(y);float fx=x-ix,fy=y-iy;
    px(l,ix,iy,(1-fx)*(1-fy),c);px(l,ix+1,iy,fx*(1-fy),c);px(l,ix,iy+1,(1-fx)*fy,c);px(l,ix+1,iy+1,fx*fy,c);}}
static void caps(int l,float x0,float y0,float x1,float y1,float r,V c0,V c1){
  float X0=fminf(x0,x1)-r-1,X1=fmaxf(x0,x1)+r+1,Y0=fminf(y0,y1)-r-1,Y1=fmaxf(y0,y1)+r+1;if(X1<0||Y1<0||X0>BW[l]||Y0>BH[l])return;
  int a=(int)fmaxf(X0,0),b=(int)fminf(X1,BW[l]-1),c=(int)fmaxf(Y0,0),d=(int)fminf(Y1,BH[l]-1);float dx=x1-x0,dy=y1-y0,q=dx*dx+dy*dy+1e-6f;
  for(int y=c;y<=d;y++)for(int x=a;x<=b;x++){float px_=x+.5f-x0,py=y+.5f-y0,u=cl((px_*dx+py*dy)/q,0,1),ex=px_-u*dx,ey=py-u*dy,D=sqrtf(ex*ex+ey*ey),k=cl(r-D+.5f,0,1);if(k>0)px(l,x,y,k,mixv(c0,c1,u));}}
static void head(float X,float Y,float r,V c){int a=(int)fmaxf(X-r-1,0),b=(int)fminf(X+r+1,W-1),d=(int)fmaxf(Y-r-1,0),e=(int)fminf(Y+r+1,HH-1);for(int y=d;y<=e;y++)for(int x=a;x<=b;x++){float D=hypotf(x+.5f-X,y+.5f-Y),k=cl(r-D+.5f,0,1);if(k>0){float*p=B[0]+3*(y*W+x);p[0]+=(c.x-p[0])*k;p[1]+=(c.y-p[1])*k;p[2]+=(c.z-p[2])*k;}}}
// a line w px wide, blurred by coc px
static void stroke(float x0,float y0,float x1,float y1,float w,float coc,V c0,V c1){
  float lv=coc>1?log2f(coc):0;if(lv>NL-1.01f)lv=NL-1.01f;int l=(int)lv;float f=lv-l;
  for(int k=0;k<2;k++){float g=k?f:1-f;if(g<.004f)continue;int L=l+k;float s=1.f/(1<<L),ww=w*s;
    if(ww>1.6f)caps(L,x0*s,y0*s,x1*s,y1*s,ww/2,mul(c0,g),mul(c1,g));else thin(L,x0*s,y0*s,x1*s,y1*s,mul(c0,g*ww),mul(c1,g*ww));}}

// ---- camera
typedef struct{V p,x,y,z;float f,foc,ap;}Cam;
static Cam look(V p,V t,float fov,float foc,float ap,float roll){Cam c;c.p=p;c.z=nrm(sub(t,p));V u=fabsf(c.z.y)>.995f?v3(0,0,1):v3(0,1,0);c.x=nrm(crs(u,c.z));c.y=crs(c.z,c.x);
  V x=c.x,y=c.y;c.x=add(mul(x,cosf(roll)),mul(y,sinf(roll)));c.y=sub(mul(y,cosf(roll)),mul(x,sinf(roll)));c.f=HH/2/tanf(fov*PI/360);c.foc=foc;c.ap=ap;return c;}
static inline int proj(const Cam*c,V w,float*x,float*y,float*z){V d=sub(w,c->p);*z=dot(d,c->z);if(*z<.04f)return 0;float k=c->f/ *z;*x=W/2+dot(d,c->x)*k;*y=HH/2-dot(d,c->y)*k;return 1;}
#define cyc(n) (sinf(2*PI*(n)*t/P))
#define cyk(n) (cosf(2*PI*(n)*t/P))
static Cam cam(float t){
  switch(C){
  case NIGHT:{float u=ss(0,58,t);return look(v3(.25f*u,1.05f+.15f*u,-2.7f),v3(.1f,.0f,.55f),42,3.0f,2.2f,0);}
  case ONE:{float u=ss(0,80,t);return look(v3(mix(-.5f,.5f,u),mix(2.5f,3.6f,u),mix(-3.6f,-3.3f,u)),v3(0,0,.35f),46,4.4f,1.7f,0);}
  case WAVES:{float u=ss(0,88,t);return look(v3(mix(.5f,0,u),mix(3.6f,3.0f,u),mix(-3.3f,-3.7f,u)),v3(0,0,.35f),46,4.6f,1.7f,0);}
  case WATERS:{float u=ss(0,46,t);return look(v3(0,mix(3.0f,1.05f,u),mix(-3.7f,-2.6f,u)),v3(mix(0,.1f,u),0,mix(.35f,.45f,u)),mix(46,40,u),mix(4.6f,2.9f,u),mix(1.7f,3.0f,u),0);}
  case JUMP:{float u=ss(0,26,t);return look(v3(0,1.9f,-2.75f),v3(0,0,.35f),48,3.2f,1.4f,.05f*u);};
  case SILENCE:return look(v3(0,10.f,-.02f),v3(0,0,0),14.5f,10.f,0,0);
  case GETOUT:return look(v3(-.2f+.12f*cyc(1),1.75f+.08f*cyk(1),-2.7f),v3(.05f,.05f,.62f),52,3.2f,2.2f,-.05f+.03f*cyc(1));
  case SIX:case FALL:return look(v3(0,3.5f,-2.5f),v3(0,0,.02f),44,4.2f,1.0f,0);
  case DARK:{return look(v3(-.5f,.85f,-1.25f),v3(.05f,0,.36f),42,1.75f,3.2f,0);}
  case BREATH:case DIVE:{float u=C==DIVE?1:ss(0,13,t);return look(v3(0,mix(.9f,2.6f,u),mix(-2.4f,-1.9f,u)),v3(0,.05f,.35f),44,mix(2.8f,3.2f,u),C==DIVE?60:2.0f,0);}
  case UNDER:{float u=ss(42,64,t);return look(v3(.1f*cyc(1),.42f,-1.6f),v3(0,mix(.42f,.95f,u),.4f),50,1.6f+.25f*cyc(1),9,.05f*cyk(1));}
  case AIR:{float u=ss(0,16,t),q=ss(14,30,t);return look(v3(0,mix(1.1f,4.4f,u),mix(-2.6f,-2.8f,u)),v3(0,0,mix(1.1f,.2f,u)),mix(50,46,q),mix(2.9f,5.0f,u),mix(3.2f,.8f,u),0);}
  }return look(v3(0,3,-3),v3(0,0,0),45,4,4,0);}

// ---- looping noise: sines whose time frequencies divide the hold period
static float NS[8][6];
static void noise2(float x,float z,float t,float fr,int o,float*a,float*b){float s=0,c=0;for(int i=0;i<4;i++){float*q=NS[(i+o)&7];float p=fr*(q[0]*x+q[1]*z)+q[2]+q[3]*2*PI*t/P;s+=q[4]*sinf(p);c+=q[4]*cosf(p*1.13f-q[3]*2*PI*t/P*.13f+q[5]);}*a=s*.5f;*b=c*.5f;}

static float seamz(float x){return .30f+.34f*sinf(.75f*x+.5f)+.09f*sinf(2.1f*x+1.3f)+.025f*sinf(6.3f*x);}
static float seamd(float x,float z){float s=.255f*cosf(.75f*x+.5f)+.19f*cosf(2.1f*x+1.3f);return (z-seamz(x))/sqrtf(1+s*s);}

static const V MOON={.70f,.85f,1.0f},SOD={1.0f,.36f,.045f},ROSE={1.0f,.62f,.60f},PEARL={1.0f,.93f,.86f};
static V nacre(float a){V c=v3(.5f+.5f*cosf(2*PI*(a+.02f)),.5f+.5f*cosf(2*PI*(a+.33f)),.5f+.5f*cosf(2*PI*(a+.62f)));return add(mul(PEARL,.60f),mul(c,.44f));}

typedef struct{float x,z,L,a,b,c,rho,th,sg;}Hair;
typedef struct{V r;float lx,lz,up,L,w;V c;float cap;V cc;int off;}Out;

// a loop from the score crossing the field. u: along travel. ph: phase in steps at this place. returns the pulse and its slope
static float train(float ph,float len,const int*on,int n,const float*act,float stepw,float*sl){float s=0,d=0;ph=ph-len*floorf(ph/len);
  for(int j=0;j<n;j++){if(act[j]<=0)continue;float q=ph-on[j];if(q>len/2)q-=len;if(q<-len/2)q+=len;float w=q<0?stepw*.55f:stepw*1.25f;float g=act[j]*ga(q/w);s+=g;d+=-g*q/w;}*sl=d;return s;}
static float strips(float v,float a,float b,float c,float d){v+=.16f*sinf(2.3f*v+.6f);float r=a;r=mix(r,b,ss(-1.45f,-.75f,v));r=mix(r,c,ss(-.35f,.35f,v));return mix(r,d,ss(.75f,1.45f,v));}

static const int ONA[]={0,3,4,6},ONB[]={0,2,5},ONC[]={0,1,4};
static void field(const Hair*h,float t,Out*o){
  float x=h->x,z=h->z,n1,n2;o->off=0;o->cap=0;o->w=1;
  float d=seamd(x,z),part=ga(d/.09f),side=d>0?1:-1,rx=h->a-.5f,rz=h->b-.5f;
  float y=0,lx=.0f,lz=0,up=.5f,L=h->L;V c=mul(MOON,.1f);
  #define PART(k) {lz+=side*part*(k);up*=1-.55f*part*(k);if(fabsf(d)<.012f*(k))o->off=1;}
  switch(C){
  case NIGHT:{ // the poem hesitates; each phrase leaves a light behind it
    noise2(x,z,t,1.1f,0,&n1,&n2);lx=.9f+.25f*n1;lz=.3f*n2;up=.28f;
    static const float pt[]={7,17,25,30.5f,38,46,53},pxx[]={-1.0f,.9f,-.3f,1.5f,-1.5f,.35f,0},pz[]={.2f,1.1f,-.5f,.1f,1.4f,.4f,.5f},pr[]={.55f,.7f,.4f,.45f,.9f,.75f,2.2f};
    float g=0;for(int i=0;i<7;i++){float q=t-pt[i];if(q<-1)continue;float e=ss(-1,2.2f,q)*expf(-fmaxf(q-1,0)/5.f);float dx=(x-pxx[i])/pr[i],dz=(z-pz[i])/pr[i]/1.25f;g+=e*ga(sqrtf(dx*dx+dz*dz))*(i==6?.55f:1)*(1-ss(60,72,t));}
    float sx=1.3f*cyk(1),hd=.30f*ss(52,60,t)*ga((x-sx)/.8f)*ga((z-.5f-.3f*cyc(1))/.8f);g+=hd;
    up+=.75f*cl(g,0,1);lx*=1-.5f*cl(g,0,1);c=mul(MOON,.02f+1.35f*g);PART(.5f);break;}
  case ONE:{ // three loops enter one by one, shear apart, and are cut off
    noise2(x,z,t,1.3f,1,&n1,&n2);lx=.25f+.18f*n1;lz=.18f*n2;up=.55f;float cut=1-ss(65,70,t),sl;V col=mul(MOON,.045f);
    for(int k=0;k<3;k++){float an=(k==0?78:k==1?-28:205)*PI/180,cx=cosf(an),cz=sinf(an),u=x*cx+z*cz,v=-x*cz+z*cx,st=k==0?0:k==1?24:34;float tau=t-st-(u+2.6f)/.85f;if(tau<0||t<st)continue;
      float len=k==0?strips(v,8,9,9.5f,10):k==1?strips(v,8,7,9,10):strips(v,6,7,7.5f,8);float ph=tau/.5f;int n=k==0?4:3;float act[4];for(int j=0;j<n;j++)act[j]=ss(j*8.f,j*8.f+.8f,tau)*cut;
      float s=train(ph,len,k==0?ONA:k==1?ONB:ONC,n,act,.34f,&sl);lx-=cx*(1.15f*s);lz-=cz*(1.15f*s);y+=.13f*s;up+=.35f*s;
      col=add(col,mul(k==0?MOON:k==1?v3(.86f,.90f,.95f):v3(.55f,.72f,.98f),.72f*s));}
    float tr=ss(66,72,t);float jx=sinf(2*PI*(22+floorf(h->c*9))*t/P+h->a*6.28f);lx+=.045f*jx*tr;col=add(col,mul(MOON,.10f*tr*(1+n2)));c=col;PART(.8f);break;}
  case JUMP:{ // the field streams towards an edge it never reaches, and the nothing comes nearer
    float R=6.4f,zz=h->z+R*t/P;zz=-2.6f+fmodf(zz+2.6f+R*4,R);z=zz;noise2(x,0,t,1.2f,2,&n1,&n2);float ze=mix(2.6f,-.62f,ss(0,27,t))+.20f*sinf(1.1f*x+.6f)+.10f*sinf(2.7f*x+1)+.07f*n1;
    float k=ze-z;if(k<-.16f){o->off=1;return;}float over=ga(fmaxf(k,0)/.42f),near=ga(fmaxf(k,0)/1.5f),fade=ss(-2.6f,-2.1f,z);noise2(x,h->z,0,1.5f,4,&n1,&n2);
    float rip=.5f+.5f*sinf(2*PI*(zz/R*8)-0+1.2f*n1);
    lx=.20f*n2+.3f*rx;lz=.55f+1.3f*over+.35f*near;up=.55f-.45f*over+.2f*rip;y=-.35f*over*over*(k<.12f?1:.6f);L=h->L*(1+.5f*over);
    c=mul(MOON,fade*(.09f+.34f*rip*rip+.40f*near*rip+.42f*over*ss(-.16f,.02f,k)));o->r=v3(x,y,z);o->lx=lx;o->lz=lz+.2f*rz;o->up=up;o->L=L;o->c=c;return;}
  case SILENCE:{ // every hair standing; the only stillness in the piece
    noise2(x,z,t,.9f,2,&n1,&n2);lx=.10f*rx;lz=.10f*rz;up=1.6f;L=h->L*(.85f+.3f*h->c);float g=ga(sqrtf(x*x*.45f+z*z)/1.15f);c=mul(MOON,(.16f+1.7f*g)*(1+.30f*n1*ss(0,6,t))*(.25f+1.5f*h->a*h->a));PART(.8f);break;}
  case GETOUT:{ // each wave starts at the bottom and breaks at the top; the shore pulls sideways
    float n3,n4;noise2(x,z,t,1.6f,3,&n1,&n2);{noise2(x,z,2*t,3.4f,5,&n3,&n4);}
    static const float at[]={3,10,25,46,64,80,96};float s=0,sl=0;for(int i=0;i<7;i++){float q=(t-at[i])*1.05f-(z+2.4f)+.22f*n1+.12f*sinf(1.7f*x+i*1.9f*(i<4));float amp=i==0?.45f:1;float w=q<0?.26f:1.0f;float g=amp*ga(q/w);s+=g;if(q>0)sl+=g;}
    y=.46f*s+.05f*n1;lx=.55f*n3+.55f*(1-cl(s,0,1));lz=1.7f*s+.5f*n4;up=.45f+.3f*s+.25f*n1;
    float sh=ss(.2f,2.4f,x+.30f*(z-.4f))*(.55f+.45f*ss(20,30,t))*(.35f+.65f*ss(-.5f,.6f,sinf(5.2f*z+1.3f*x+1.1f*n1)));lx+=1.0f*sh;V m=mul(MOON,.09f+.62f*s*(.8f+.5f*n3)),w=mul(SOD,sh*(.35f+.65f*(1-cl(s,0,1)))*(.8f+.3f*n2));c=add(m,w);PART(.7f);break;}
  case SIX:case FALL:{ // the only daylight: pins, toys. then the wave, the blood, the washing
    float g=0;static const float ctx[]={-1.5f,1.3f,.1f,2.1f},ctz[]={.7f,-.4f,.9f,1.1f};static const float ll[]={8,10,8,10};float tt=C==SIX?t:0;
    for(int k=0;k<4;k++){float dd=hypotf(x-ctx[k],z-ctz[k]),tau=tt/.3125f+(k%2?80:80)-dd*3.4f-k*1.0f,act[3]={1,1,1},sl;float en=C==SIX?ss(k*5.f+dd*.5f,k*5.f+dd*.5f+1,tt+(k==0)*3):0;g+=en*train(tau,ll[k],ONB,3,act,.45f,&sl)*ga(dd/1.5f);}
    y=.34f*g*(.6f+.8f*h->a);up=1.2f;lx=.16f*rx;lz=.16f*rz;L=.16f;o->w=0;c=v3(1.35f,1.15f,.80f);
    int toy=h->c<.20f;V tc=h->c<.066f?v3(.10f,.95f,1.25f):h->c<.133f?v3(.05f,.42f,1.7f):v3(1.6f,.55f,.18f);o->cap=.016f+(toy?.030f:.0f);o->cc=toy?tc:c;
    if(C==FALL){float fr=(t*5.2f-1.0f)-(x+3.4f+.25f*sinf(2.3f*z));float f=ss(0,.9f,fr),bounce=1-.10f*expf(-fmaxf(fr,0)*.7f)*sinf(fmaxf(fr,0)*4);f*=bounce;
      lx=mix(lx,2.6f+.5f*rx,f);lz=mix(lz,.55f+1.3f*rz,f);up=mix(up,.20f,f);o->cap*=1-.45f*f;o->cc=mixv(o->cc,c,f*.92f);x+=.10f*f;
      noise2(x,z,0,3.0f,4,&n1,&n2);float ad=fabsf(d)*(1+.35f*n1);float bl=ss(.02f,0,(ad-.95f*ss(6.5f,16,t)*(.55f+.45f*sinf(1.6f*x+1.0f)*sinf(1.6f*x+1.0f)))*.12f);bl*=ss(6.3f,7.2f,t-(x+2.5f)*.35f);
      float wf=(t-16.5f)*1.5f-(x+3.2f+.3f*sinf(2*z)),ws=ss(0,2.2f,wf),lift=ga((wf-.5f)/.7f);bl*=1-ws*(1-.80f*ga(d/.06f));lx+=1.3f*lift;y+=.10f*lift;
      V blood=v3(.12f,2.3f,2.1f);c=mixv(c,blood,bl);o->cc=mixv(o->cc,blood,bl);float sc=ga(d/.10f)*ss(16.5f,20,t);lz+=side*sc*1.6f;if(fabsf(d)<.03f*ss(7,17,t))o->off=1;o->cap*=1+.6f*bl;}
    break;}
  case DARK:{ // only the scar is lit, and only where the light touches it
    noise2(x,z,t,1.5f,2,&n1,&n2);lx=.65f+.2f*n1;lz=.25f*n2;up=.38f;float e=ss(1,9,t);float lxp=.15f+1.15f*sinf(2*PI*t/P*1-.9f);
    float near=ga(d/.17f),g=e*near*(.10f+1.15f*ga((x-lxp)/.55f)),wide=e*.09f*ga((x-lxp)/.9f)*ga(d/.6f);c=add(mul(mixv(MOON,ROSE,.75f*ga(d/.10f)),g+wide),mul(MOON,.010f));
    float sh=ss(10,13,t)*ss(19,15,t)+ss(40,43,t)*ss(54,47,t);c=add(c,mul(SOD,.42f*sh*ss(.3f,2.0f,x+.3f*z)*(.7f+.5f*n2)));lx+=.7f*sh*ss(.2f,1.6f,x);up+=.4f*near*e;PART(1.0f);break;}
  case BREATH:case DIVE:{ // the whole field rises
    float T=C==DIVE?14:t,r;noise2(x,z,C==DIVE?0:t,1.2f,1,&n1,&n2);r=ss(.5f,12.5f,T-.8f*n1);lx=mix(.95f+.2f*n1,.06f*n1+.12f*rx,r);lz=mix(.2f*n2,.06f*n2+.12f*rz,r);up=mix(.22f,1.35f,r);L*=mix(.95f,1.3f,r);
    float cu=mix(3.2f,1.05f,ss(6,13,T)),g=ga(hypotf(x*.75f,(z-.35f))/cu);c=mul(MOON,(.03f+.62f*r)*g);c=add(c,mul(ROSE,.35f*r*part*g));
    float jx=sinf(2*PI*(14+floorf(h->c*8))*t/P+h->a*6.28f);if(C==BREATH)lx+=.03f*jx*ss(11,14,t);PART(.8f);
    if(C==DIVE){float f=1.35f*expf(-t/1.25f)*ss(4.8f,3.2f,t);c=mul(v3(.62f,.30f,.62f),f*g*.9f);lz+=0;}break;}
  case UNDER:{ // too close to see; four depths come up one by one
    noise2(x,z,t,1.0f,6,&n1,&n2);float sw=sinf(2*PI*4*t/P-1.1f*z+.4f*n1),sw2=sinf(2*PI*2*t/P-1.4f*x);lx=.50f*sw+.25f*n1+.3f*rx;lz=.22f*sw2+.2f*rz;up=1.0f;L=1.05f*(.6f+.7f*h->a);y=-.1f;
    float dep=z+1.6f,g=.10f;static const float at[]={22,27,32,37},dz[]={.75f,1.35f,2.1f,3.1f};for(int i=0;i<4;i++)g+=(.75f+.12f*i)*ss(at[i],at[i]+5,t)*ga((dep-dz[i])/(.17f+.08f*i))*(1+.35f*sinf(2*PI*t/P*(i%2+1)+i*1.7f));
    float up2=ss(42,64,t);g*=.95f;V deep=v3(.20f,.52f,.62f);c=mul(mixv(deep,v3(.55f,.86f,.92f),.2f+.5f*up2),g*(.25f+.75f*(.5f+.5f*n2))*(1+.6f*up2));o->w=2.2f;break;}
  case AIR:{ // colour, for the first time; then the tips become stars
    noise2(x,z,t,.8f,0,&n1,&n2);float s=sinf(2*PI*2*t/P-1.5f*x-.7f*z+1.2f*n1),q=ss(15,29,t);lx=.55f*s+.3f*n1;lz=.35f*n2;up=1.0f;y=.10f*s;L*=mix(1.5f,.04f,q)*(.7f+.6f*h->a);lx*=1-q;lz*=1-q;
    V k=nacre(.32f*s+.22f*n2+.10f*h->c+.1f*x);k=mixv(k,SOD,.30f*ss(.2f,2.8f,x));float op=mix(.45f,1,ss(4,14,t))*ss(-1,4,t);c=mul(k,op*(.34f+.44f*(.5f+.5f*s))*(1-q));
    float star=powf(h->b,34)*6.5f*(.75f+.35f*sinf(2*PI*(1+floorf(h->c*5))*t/P+h->a*6.28f));c=add(c,mul(mixv(PEARL,MOON,h->a),q*(.007f+star*1.5f)));o->w=mix(1.15f,1+1.5f*powf(h->b,34),q);if(q<.9f)PART(.8f*(1-q));break;}
  case WAVES:case WATERS:{ // the same loops; this time they agree
    float T=C==WATERS?88+t:t,ag=ss(8,76,T);noise2(x,z,t,1.1f,1,&n1,&n2);float cal=C==WATERS?ss(2,40,t):0;lx=.22f+.16f*n1;lz=.16f*n2;up=.58f;V col=mul(MOON,mix(.04f,.028f,ag));float fin=0;
    for(int k=0;k<3;k++){float a0=k==0?78:k==1?-28:205-360,an=mix(a0,78,ss(20,74,T))*PI/180,cx=cosf(an),cz=sinf(an),u=x*cx+z*cz,v=-x*cz+z*cx;
      float off=(1-ag)*((k==0?strips(v,0,3.1f,5.6f,9.2f):k==1?strips(v,4,-2.2f,7,12):strips(v,-3,2,5.5f,10.5f))+k*2.7f+(k==2?.055f*T:k==1?-.035f*T:0)*2);
      float ph=(T-(u+2.4f)/.85f)/.5f+off;static const int oa[]={0,3,4,6,8,11,12,14},ob[]={0,2,5,8,10,13},oc[]={0,1,4,6,7,10};const int*on=k==0?oa:k==1?ob:oc;int n=k==0?8:6;float act[8],sl;for(int j=0;j<n;j++){int ord=(j*5+k)%n;if(ord==0&&0)ord=0;act[j]=j==0?1:1-ss(14+ord*7.5f,20+ord*7.5f,T);}
      float amp=mix(1,.52f,ag)*(1-.80f*cal),s=train(ph,16,on,n,act,mix(.36f,.95f,ss(50,84,T)),&sl);s*=amp;lx-=cx*1.15f*s;lz-=cz*1.15f*s;y+=.14f*s;up+=.35f*s;fin+=s;
      V hue=k==0?MOON:k==1?v3(1.0f,.52f,.42f):v3(.70f,.60f,1.0f);hue=mixv(hue,nacre(.12f*u+.25f+.1f*n2),.75f*ss(30,80,T));col=add(col,mul(hue,mix(.75f,2.9f,ag)*s));}
    col=add(col,mul(ROSE,part*(.05f+.30f*fin)));c=col;
    if(cal>0){lx=mix(lx,.85f+.15f*n1,cal*.8f);up=mix(up,.30f,cal*.8f);V two=mixv(MOON,SOD,ss(-.35f,.35f,-d+.12f*n1));float near=ga(d/.42f),g=.05f+.26f*near+.50f*ga(d/.08f)+.55f*fin;g*=ga((x-.05f)/1.9f)*(.10f+.90f*ga(d/.62f));c=mixv(c,mul(two,g*.95f),cal);}
    PART(.85f);break;}
  }
  o->r=v3(x,y,z);o->lx=lx+.22f*rx;o->lz=lz+.22f*rz;o->up=up;o->L=L;o->c=c;}

static V lightdir(){switch(C){case JUMP:return nrm(v3(-.3f,.9f,.5f));case SILENCE:return nrm(v3(.9f,.35f,.2f));case GETOUT:return nrm(v3(.5f,.35f,.9f));case DARK:return nrm(v3(-.3f,.5f,.8f));case NIGHT:return nrm(v3(.25f,.35f,.9f));}return nrm(v3(-.55f,.45f,.7f));}

static Hair*H;static int NH;
static void seed(){rs=99;for(int i=0;i<8;i++){float a=rnd()*6.2832f,m=.7f+rnd()*.8f;NS[i][0]=cosf(a)*m;NS[i][1]=sinf(a)*m;NS[i][2]=rnd()*6.28f;NS[i][3]=(i%3)+1;if(i&1)NS[i][3]*=-1;NS[i][4]=.95f-.12f*(i%4);NS[i][5]=rnd()*6;}
  rs=777+0;int max=700000;H=malloc(sizeof(Hair)*max);NH=0;
  if(C==SIX||C==FALL){for(int j=-50;j<=50;j++)for(int i=-60;i<=60;i++){float s=.118f;Hair h={(i+(j&1)*.5f)*s,j*s*.866f,.13f,rnd(),rnd(),rnd()};if(fabsf(h.x)<6&&h.z>-2.1f&&h.z<4.5f)H[NH++]=h;}return;}
  if(C==JUMP){for(int i=0;i<34000;i++){Hair h={0};h.x=(2*rnd()-1)*4.6f;h.z=-2.6f+6.4f*rnd();h.L=.19f*(.6f+.8f*rnd());h.a=rnd();h.b=rnd();h.c=rnd();H[NH++]=h;}return;}
  if(C==UNDER){for(int i=0;i<5200;i++){Hair h={0};h.z=-1.35f+4.6f*powf(rnd(),.8f);float w=.9f*(h.z+1.6f)+.6f;h.x=(2*rnd()-1)*w;h.L=1;h.a=rnd();h.b=rnd();h.c=rnd();H[NH++]=h;}return;}
  int N=C==SILENCE?42000:C==AIR?60000:C==DIVE?26000:C==NIGHT||C==DARK?30000:26000;float len=C==NIGHT?.20f:C==DARK?.17f:C==SILENCE?.12f:C==GETOUT?.23f:.19f;
  float end=A_[C]+P_[C];for(int i=0;i<N;i++){float tr=C==NIGHT||C==DARK||C==GETOUT?0:end*((i%8)/7.f)*((i%8)/7.f);Cam c=cam(tr);double g=1.32471795724475;float u=fmod(.5+(i+1)/g,1),v=fmod(.5+(i+1)/(g*g),1);u+=(rnd()-.5f)*.006f;v+=(rnd()-.5f)*.009f;
    float sx=(u*1.24f-.12f)*W,sy=(v*1.35f-.08f)*HH;V dr=add(add(mul(c.x,(sx-W/2)/c.f),mul(c.y,-(sy-HH/2)/c.f)),c.z);if(dr.y>-.02f)continue;float k=-c.p.y/dr.y;if(k>14)continue;Hair h={0};h.x=c.p.x+dr.x*k;h.z=c.p.z+dr.z*k;h.a=rnd();h.b=rnd();h.c=rnd();h.L=len*(.65f+.7f*rnd());if(NH<max)H[NH++]=h;}}

static float dens(const Cam*c,float x,float z,int hard){float X,Y,Z;if(!proj(c,v3(x,0,z),&X,&Y,&Z))return 0;float u=X/W,v=Y/HH;if(hard&&(u<-.12f||u>1.12f||v<-.08f||v>1.27f))return 0;return c->f*c->f*c->p.y/(Z*Z*Z)*1e-6f;}
static int moving(){return C==ONE||C==WAVES||C==WATERS||C==BREATH||C==AIR||C==SILENCE*0-1;}
static void weigh(){if(!moving())return;for(int i=0;i<NH;i++){float s=0;for(int k=0;k<8;k++){Cam c=cam((A_[C]+P_[C])*(k/7.f)*(k/7.f));s+=dens(&c,H[i].x,H[i].z,1);}H[i].sg=s/8+1e-9f;}}
static void blur3(float*b,int w,int h){static float*tmp;if(!tmp)tmp=malloc(4*3*W*HH);int s=3*w;for(int y=0;y<h;y++){float*p=b+y*s,*q=tmp+y*s;for(int i=0;i<3;i++){q[i]=p[i];q[s-3+i]=p[s-3+i];}for(int i=3;i<s-3;i++)q[i]=.25f*p[i-3]+.5f*p[i]+.25f*p[i+3];}
  for(int y=0;y<h;y++){float*a=tmp+(y?y-1:0)*s,*c=tmp+y*s,*d=tmp+(y<h-1?y+1:y)*s,*o=b+y*s;for(int i=0;i<s;i++)o[i]=.25f*a[i]+.5f*c[i]+.25f*d[i];}}
static void up2(const float*a,int aw,int ah,float*b,int bw,int bh,float k){ // add a, enlarged twice, to b
  static float*row;if(!row)row=malloc(4*3*(W+8)*2);
  for(int y=0;y<bh;y++){float fy=(y+.5f)/2-.5f;int y0=(int)floorf(fy);float f=fy-y0;int y1=y0+1;y0=y0<0?0:y0>=ah?ah-1:y0;y1=y1>=ah?ah-1:y1;const float*p=a+3*y0*aw,*q=a+3*y1*aw;for(int i=0;i<3*aw;i++)row[i]=(p[i]*(1-f)+q[i]*f)*k;
    float*restrict o=b+3*y*bw;const float*restrict r=row;
    for(int x=1;x<aw-1&&2*x+1<bw;x++)for(int i=0;i<3;i++){float m=.75f*r[3*x+i];o[6*x+i]+=m+.25f*r[3*x-3+i];o[6*x+3+i]+=m+.25f*r[3*x+3+i];}
    for(int x=0;x<bw;x++){if(x==2)x=2*(aw-1);if(x<2||x>=2*(aw-1)){int xa=x>>1,xb=(x&1)?xa+1:xa-1;if(xa>=aw)xa=aw-1;xb=xb<0?0:xb>=aw?aw-1:xb;if(x<bw)for(int i=0;i<3;i++)o[3*x+i]+=.75f*r[3*xa+i]+.25f*r[3*xb+i];}}}}
static uint8_t*img;static float*G;static uint8_t GL[4097];
static void frame(int fn){float t=(float)fn/FPS;for(int l=0;l<NL;l++)memset(B[l],0,4*3*BW[l]*BH[l]);
  Cam c=cam(t);V Ld=lightdir();int ink=C==SIX||C==FALL,mv=moving();
  for(int ii=0;ii<NH;ii++){int i=ink?NH-1-ii:ii;Out o;field(H+i,t,&o);if(o.off)continue;if(!ink&&C!=SILENCE&&C!=UNDER){float b=H[i].c*H[i].c;o.c=mul(o.c,(C==AIR?.45f:.55f)+(C==AIR?3.0f:4.6f)*b*b);}if(mv)o.c=mul(o.c,cl(dens(&c,H[i].x,H[i].z,0)/H[i].sg,0,6));if(!ink){o.c=mul(o.c,GAIN[C]);if(o.c.x+o.c.y+o.c.z<.004f)continue;}
    V tip=nrm(v3(o.lx,o.up,o.lz));V ro=nrm(v3(.75f*o.lx,o.up+.08f,.75f*o.lz));int S=C==UNDER?9:ink?3:5;V p=o.r;float x0,y0,z0,xp=0,yp=0;if(!proj(&c,p,&x0,&y0,&z0))continue;if(z0>16)continue;
    V view=nrm(sub(c.p,p)),hv=nrm(add(view,Ld));float coc=c.ap*fabsf(1/c.foc-1/z0)*c.f/100;coc=cl(coc,0,60);
    float w=o.w;if(ink)w=.011f*c.f/z0;if(C==UNDER)w=.0055f*c.f/z0;V c0=mul(o.c,ink?1:0);
    for(int s=1;s<=S;s++){float u=(float)s/S;V tg=nrm(mixv(ro,tip,u*u*(3-2*u)));p=add(p,mul(tg,o.L/S));float x1,y1,z1;if(!proj(&c,p,&x1,&y1,&z1))break;V c1;
      if(ink)c1=o.c;else{float a=dot(tg,hv),sp=1-a*a,k=sp*sp;k*=k;k*=k;k*=k;float dl=dot(tg,Ld),df=sqrtf(fmaxf(0,1-dl*dl));if(C==SILENCE||C==AIR||C==UNDER)k=k*.5f+.4f;float I=(.13f*df+1.75f*k)*u*u*u*1.5f;if(C==UNDER)I=(.12f+k)*sinf(PI*u)*.42f*ss(.35f,.9f,z0);c1=mul(o.c,I);}
      stroke(x0,y0,x1,y1,w,coc,c0,c1);xp=x0;yp=y0;x0=x1;y0=y1;c0=c1;}
    if(!ink&&C!=SILENCE&&C!=AIR&&C!=UNDER&&C!=DIVE){float r=cl(.0052f*c.f/z0,1.1f,5);V k=mul(c0,1.7f);stroke(x0-.4f*r,y0,x0+.4f*r,y0,r,coc,k,k);}
    if(ink){float r=o.cap*c.f/z0,ex=x0-xp,ey=y0-yp,el=1/sqrtf(ex*ex+ey*ey+1e-3f);x0+=ex*el*r*.93f;y0+=ey*el*r*.93f;head(x0,y0,r,o.cc);}
    if(C==SILENCE||C==AIR){float q=C==AIR?ss(15,29,t):1;if(q>0){float k=1.4f*q*(C==AIR?1.6f:1);stroke(x0-.6f,y0,x0+.6f,y0,1.3f*o.w,coc,mul(o.c,k),mul(o.c,k));}}}
  for(int l=NL-1;l>0;l--){blur3(B[l],BW[l],BH[l]);if(l>1)blur3(B[l],BW[l],BH[l]);up2(B[l],BW[l],BH[l],B[l-1],BW[l-1],BH[l-1],1);}
  // glow
  int gw=W/8,gh=HH/8;static float*g8,*g4,*g2;if(!g8){g8=malloc(12*gw*gh);g4=malloc(12*W*HH/16);g2=malloc(12*W*HH/4);}
  if(!ink){for(int y=0;y<gh;y++)for(int x=0;x<gw;x++){float a[3]={0};for(int j=0;j<8;j+=2)for(int i=0;i<8;i+=2){float*p=B[0]+3*((y*8+j)*W+x*8+i);for(int k=0;k<3;k++)a[k]+=fminf(p[k],3);}for(int k=0;k<3;k++)g8[3*(y*gw+x)+k]=a[k]/16;}
    for(int i=0;i<7;i++)blur3(g8,gw,gh);memset(g4,0,12*W*HH/16);memset(g2,0,12*W*HH/4);up2(g8,gw,gh,g4,W/4,HH/4,1);up2(g4,W/4,HH/4,g2,W/2,HH/2,1);up2(g2,W/2,HH/2,B[0],W,HH,.12f);}
  float dusk=C==FALL?ss(23,34,t):0;float pr=mix(.90f,.10f,dusk),pg=mix(.87f,.115f,dusk),pb=mix(.80f,.14f,dusk),in=C==SIX?1:1;(void)in;
  uint32_t of=(fn*7919u)%(1<<20);
  static float vx2[3*W],pc[3*W];for(int x=0;x<3*W;x++){float vx=(x/3-W/2.f)/(W/2.f);vx2[x]=vx*vx;pc[x]=x%3==0?pr:x%3==1?pg:pb;}
  for(int y=0;y<HH;y++){float vy=(y-HH/2.f)/(HH/2.f),v2=vy*vy;float*restrict p=B[0]+3*y*W;uint8_t*restrict q=img+3*y*W;float ln[3*W];const float*n=G+3*(((of+y*2027u+y*y*31u))%((1<<18)));
    if(ink)for(int x=0;x<3*W;x++)ln[x]=pc[x]*(1-.16f*(vx2[x]+v2))*expf(-p[x]);
    else for(int x=0;x<3*W;x++)ln[x]=1-expf(-1.35f*(1-.30f*(vx2[x]*.7f+v2*.5f))*p[x]);
    for(int x=0;x<3*W;x++){float a=sqrtf(fabsf(ln[x])),b=sqrtf(a),c3=sqrtf(b),e=255*fmaxf(.585122381f*a+.783140355f*b-.368262736f*c3,0)+n[x]+.5f;e=e<0?0:e>255?255:e;q[x]=(uint8_t)(int)e;}}
  fwrite(img,1,3*W*HH,stdout);}
int main(int c,char**v){if(c<2)return 1;for(C=0;C<NCLIP;C++)if(!strcmp(names[C],v[1]))break;if(C==NCLIP)return 1;P=P_[C];
  if(c==3&&!strcmp(v[2],"info")){printf("%g %g\n",A_[C],P_[C]);return 0;}
  for(int l=0;l<NL;l++){BW[l]=(W>>l)+(l>3);BH[l]=(HH>>l)+2;if(l==0)BH[0]=HH;B[l]=malloc(12*(BW[l]+2)*(BH[l]+2));}
  img=malloc(3*W*HH);G=malloc(4*3*((1<<18)+W));rs=5;for(int i=0;i<(1<<18)+W;i++)G[3*i]=G[3*i+1]=G[3*i+2]=(rnd()+rnd()-1)*1.6f;
  for(int i=0;i<=4096;i++){float s=i/4096.f,l=s*s;GL[i]=(uint8_t)(255*(l<=.0031308f?12.92f*l:1.055f*powf(l,1/2.4f)-.055f)+.5f);}
  seed();weigh();int nf=(int)((A_[C]+P_[C]+2)*FPS);
  if(c>2&&strcmp(v[2],"all")){for(int i=2;i<c;i++)frame((int)(atof(v[i])*FPS));}else for(int f=0;f<nf;f++)frame(f);return 0;}
