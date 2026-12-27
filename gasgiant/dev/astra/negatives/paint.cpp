// Offline planetary matte paintings. Run from this directory on macOS.
// clang++ -std=c++17 -O3 -ffast-math paint.cpp -o /tmp/paint && /tmp/paint
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <string>
#include <thread>
#include <vector>
using namespace std;
using F = float;
struct RGB {
  F r,g,b;
  RGB operator*(F k) const {return {r*k,g*k,b*k};}
  RGB operator+(RGB v) const {return {r+v.r,g+v.g,b+v.b};}
};
F sat(F x){return clamp(x,0.f,1.f);}
F mix(F a,F b,F k){return a+(b-a)*k;}
RGB mix(RGB a,RGB b,F k){return a*(1-k)+b*k;}
F fade(F a,F b,F x){F k=sat((x-a)/(b-a));return k*k*(3-2*k);}
F sq(F x){return x*x;}
F bell(F x){return exp(-x*x);}
F hash2(int x,int y){
  uint32_t h=uint32_t(x)*34835423u+uint32_t(y)*747796405u;
  h=(h^(h>>16))*2246822519u;h=(h^(h>>13))*3266489917u;
  return F(h^(h>>16))*(2.f/4294967296.f)-1;
}
F noise(F x,F y){
  int i=floor(x),j=floor(y);
  F u=fade(0,1,x-i),v=fade(0,1,y-j);
  return mix(mix(hash2(i,j),hash2(i+1,j),u),mix(hash2(i,j+1),hash2(i+1,j+1),u),v);
}
F fb(F x,F y,int n=6){
  F k=.58f,a=0;
  while(n--){a+=k*noise(x,y);k*=.54f;F xx=x*1.75f+y*1.06f;y=y*1.75f-x*1.06f+25;x=xx+3;}
  return a;
}
void spin(F& x,F& y,F t){
  F c=cos(t),s=sin(t),u=x*c-y*s;y=y*c+x*s;x=u;
}
void eddy(F& x,F& y,F a,F b,F w,F h,F angle){
  F u=(x-a)/w,v=(y-b)/h;
  spin(u,v,angle*exp(-u*u-v*v));
  x=a+w*u;y=b+h*v;
}
// Shear the high deck around the secondary pressure centres.
F relief(F x,F y){
  const F r=sqrt(x*x+y*y);
  spin(x,y,-3.2f*log(.14f+r)+.09f*fb(x*5,y*5,4));
  eddy(x,y,.38,-.1,.088,.078,4);
  eddy(x,y,-.16,.44,.15,.09,-3);
  eddy(x,y,-.31,-.21,.11,.075,5.8);
  eddy(x,y,.08,.19,.053,.035,3.7);
  eddy(x,y,.77,-.2,.2,.16,4);
  eddy(x,y,.03,-.57,.08,.15,4);
  F u=x+.083f*fb(8*x,8*y)+.025f*fb(26*x,26*y);
  F v=y+.074f*fb(7*x+9,7*y)+.016f*fb(30*x,30*y+4);
  F a=atan2(v,u),d=sqrt(u*u+v*v);
  F cloud=fb(17*u,17*v,7);
  F arch=.5f+.5f*cos(a*6+9*d+cloud*2);
  F belt=fb(u*46,v*46,5);
  F wall=bell((d-.144f)*17);
  F bands=sin(55*d-3*a+6*cloud);
  F h= .41f+.22f*arch+.12f*bands+.5f*cloud+.22f*belt+.2f*fb(x*157,y*157,4);
  h+=.11f*fb(u*390,v*390,3)+.48f*wall;
  return h;
}
RGB vortex(F x,F y,bool shut){
  F r=hypot(x,y),a=atan2(y,x);
  F h=relief(x,y),grad=h-relief(x-.0017f,y-.002f);
  F shadow=h-relief(x-.007f,y-.01f);
  F d=r+.004f*noise(x*67,y*67)+.005f*cos(6*a+2*noise(x*30,y*30))+.013f*fb(x*23,y*23,4);
  F mouth=shut ? 1 : fade(.055f,.139f,d);
  F light=sat(.48f+.21f*cos(a-1)+.28f*h+.82f*grad+.26f*shadow);
  F value=(h*.82f+.18f)*light;
  RGB low={9,15,33},mid={51,111,113},top={213,234,211};
  mid=mix(mid,{115,60,103},fade(.34,.09,d)*.87f);
  RGB col=mix(low,mid,fade(.02,.47,value));
  col=mix(col,top,fade(.3,1.08,value));
  col=col*(.66f+.51f*light)+RGB{25,20,18}*grad;
  if(shut)col=col*(.84f+.18f*fb(4*x,4*y));
  return mix({2,3,9},col,mouth);
}
// A single asymmetric belt storm gives the globe its orientation.
F clouds(F x,F y) {
  eddy(x,y,-.14,-.28,.19,.108,5.4);
  eddy(x,y,.36,.21,.124,.06,-4);
  eddy(x,y,-.55,.27,.085,.06,3.7);
  eddy(x,y,.19,-.21,.08,.045,4);
  for(int j=0;j<9;j++){
    F a=hash2(j,2)*1.4f,b=hash2(j,5)*.9f;
    eddy(x,y,a,b,.075,.059,3.8);
  }
  F t=fb(7*x+13,12*y,5);
  F v=y+.027f*t+.012f*fb(x*34,y*40)+.004f*fb(x*89,y*115,4);
  F b=fb(1.5f*x+8,26*v)+.56f*fb(5*x+17,65*v)+.22f*fb(27*x,144*v,4);
  F spot=hypot((x+.14f)/.19f,(y+.28f)/.108f);
  b=mix(b,-.65f+.38f*sin(spot*13+3*t),bell(spot*1.24f));
  return .54f+.48f*b+.22f*t+.18f*fb(x*51,y*57,5)+.11f*fb(180*x,180*y,4)+.06f*sin(103*v);
}
RGB globe(F x,F y,int phase,F& alpha){
  F r=hypot(x,y);
  F sz=.37f,cz=sqrt(1-sz*sz);
  F s[]={-.4f,.68f,-.85f,.02f,-.97f};
  F zSun=s[phase],xSun=-sqrt(1-zSun*zSun);
  F radius=hypot(x,y/sz);
  auto ring=[](F r) {
    F stria=.62f+.25f*noise(64*r,2)+.22f*noise(332*r,4)+.09f*noise(r*980,2);
    return sat(stria)*(fade(1.23,1.31,r)*fade(1.74,1.732,r)+.67f*fade(1.8,1.806,r)*fade(2.12,2.102,r)+.45f*bell((r-2.19f)*110)+.27f*bell((r-1.165f)*40))*(1-.85f*bell(120*(r-1.956f)));
  };
  F ice=ring(radius);
  RGB c={0,0,0}; alpha=0;
  if(r<1) {
    F z=sqrt(1-r*r);
    F latitude=y*cz-z*sz;
    F longitude=atan2(x,z*cz+y*sz)+.15f*phase-.2f;
    F body=clouds(longitude,latitude);
    F slope=body-clouds(longitude-.002f,latitude-.001f);
    F day=x*xSun+z*zSun-.125f*y;
    F k=pow(max(0.f,day),.42f);
    F shadow=0;
    if(latitude<0&&zSun<0){
      F t=latitude/(sz*zSun+.125f*cz);
      if(t>0)shadow=ring(hypot(x+t*xSun,(y-.125f*t)/sz))*.76f;
    }
    F lum=(.015f+.985f*k)*(1-shadow)*(.66f+.54f*body+.45f*slope);
    RGB clay=mix({53,38,67},{79,127,126},fade(.16,.52,body));
    clay=mix(clay,{219,235,213},fade(.47,.85,body));
    c=clay*lum+RGB{4,7,12}*(1-k);
    c=c+RGB{84,119,139}*(bell(z*4)*sat(day+.45f));
    alpha=1;
  }
  if(ice>0 && (r>=1||y>0)){
    F z=y*cz/sz, t=x*xSun+z*zSun;
    F lit=t<0 ? fade(.96,1.12,sqrt(max(0.f,sq(radius)-t*t))) : 1;
    RGB ic={190,179,153};
    c=mix(c,ic*(lit*.96f+.04f),ice);
    if(!alpha){alpha=ice;c=ic*(lit*.96f+.04f);}
  }
  return c;
}
RGB stellar(F x,F y) {
  F r=hypot(x,y),a=atan2(y,x);
  F z=sqrt(max(0.f,1-r*r));
  F u=x+.055f*fb(6*x,6*y+1),v=y+.046f*fb(6*x+2,6*y);
  F detail=fb(41*u,41*v)+.72f*fb(133*u,133*v,4);
  F flare=.68f+.46f*fb(6*u,6*v)+.28f*detail;
  F surface=(.62f+.41f*z)*(.95f+.27f*detail+.46f*fb(8*u,8*v));
  for(int i=0;i<7;i++){
    F d=hypot(u-hash2(i,45)*.87f,v-hash2(i,1)*.78f);
    surface-=.77f*bell(d*30);
  }
  F threads=fb(66*cos(a)+3*r,66*sin(a)-2*r,5)+.5f*fb(x*155,y*155,4);
  F prom=bell((r-1.04f-.05f*threads)*22)*sq(sat(fb(8*u,8*v)+.5f));
  F energy=r<1 ? surface : 0;
  energy+=.84f*bell((r-1)*94)*flare+prom+max(0.f,.31f+.24f*threads)*exp(-max(0.f,r-1)*6);
  return {270*energy,160*energy*energy,68*energy*energy*energy};
}
void plate(string name,int w,int h,F span,int type) {
  vector<unsigned char> p(w*h*4);
  vector<thread> jobs;
  for(int n=0;n<8;n++)jobs.emplace_back([&,n]{
    for(int j=n;j<h;j+=8)for(int i=0;i<w;i++){
      F x=(i-w*.5f)*span/w,y=(j-h*.5f)*span/w,alpha=1;
      RGB c=type==7 ? stellar(x,y) : type>=5 ? vortex(x,y,type==6) : globe(x,y,type,alpha);
      auto out=&p[4*(j*w+i)];
      out[0]=clamp(c.r,0.f,255.f);out[1]=clamp(c.g,0.f,255.f);out[2]=clamp(c.b,0.f,255.f);out[3]=alpha*255;
    }
  });
  for(auto &job:jobs)job.join();
  string cmd="magick -size "+to_string(w)+"x"+to_string(h)+" -depth 8 rgba:- -define webp:alpha-quality=75 -quality 85 "+name+".webp";
  auto pipe=popen(cmd.c_str(),"w");
  if(!pipe)exit(1);
  fwrite(p.data(),1,p.size(),pipe);
  if(pclose(pipe))exit(1);
}
int main(){
  plate("polar",2240,2240,1.74,5);
  plate("shut",960,960,.77,6);
  plate("primary",1344,1344,3.32,7);
  for(int i=0;i<5;i++)plate("orbit"+to_string(i),i==1?3584:2048,i==1?1664:952,4.46,i);
}
