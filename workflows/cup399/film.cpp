/*
  Morning Blue - standalone product renderer
  Build in a temp directory with g++ -std=c++17 -O3 -ffast-math -fopenmp film.cpp -o film
  Usage: film WIDTH HEIGHT FIRST_FRAME FRAME_COUNT SAMPLES_PER_PIXEL > rgb24.bin
  Timebase: 24 FPS; three five-second takes. No image inputs.
*/
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <vector>
#include <cstdint>
#include <omp.h>
#ifdef _WIN32
#include <fcntl.h>
#include <io.h>
#endif
using namespace std;

float clamp01(float a){return max(0.f,min(a,1.f));}
float sq(float a){return a*a;}
float len(float x,float y){return sqrtf(x*x+y*y);}
float s(float a,float b,float t){float x=clamp01((t-a)/(b-a));return x*x*(3-2*x);}

float mix(float a,float b,float t){return a+(b-a)*t;}
struct V{
  float x,y,z;
  V(float t=0):x(t),y(t),z(t){}
  V(float a,float b,float c):x(a),y(b),z(c){}
  V operator*(float a)const{return V(x*a,y*a,z*a);}
  V operator*(V p)const{return V(x*p.x,y*p.y,z*p.z);}
  V operator+(V p)const{return V(x+p.x,y+p.y,z+p.z);}
  V operator-(V p)const{return V(x-p.x,y-p.y,z-p.z);}
  V operator-()const{return V(-x,-y,-z);}
};
V mix(V a,V b,float t){return a+(b-a)*t;}
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
V norm(V a){return a*(1.f/sqrtf(dot(a,a)));}
V cross(V a,V b){return V(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
uint32_t hash32(uint32_t h){h^=h>>16;h*=0x7feb352du;h^=h>>15;h*=0x846ca68bu;return h^(h>>16);}
float h3(int x,int y,int z=0){return hash32(x*0x57a588b7u+y*0xf2ff7ebdu+z*0xa2ab12fdu)*(1.f/4294967296.f);}
float noise(V p){
  int i=floorf(p.x),j=floorf(p.y),k=floorf(p.z);
  float a=s(0,1,p.x-i),b=s(0,1,p.y-j),c=s(0,1,p.z-k);
  return mix(mix(mix(h3(i,j,k),h3(i+1,j,k),a),mix(h3(i,j+1,k),h3(i+1,j+1,k),a),b),
    mix(mix(h3(i,j,k+1),h3(i+1,j,k+1),a),mix(h3(i,j+1,k+1),h3(i+1,j+1,k+1),a),b),c);
}
float rounded(float x,float y){float a=max(x,0.f),b=max(y,0.f);return min(max(x,y),0.f)+sqrtf(a*a+b*b);}
float smoothmin(float a,float b,float k){return min(a,b)-sq(max(k-fabsf(a-b),0.f))*.25f/k;}
constexpr float TOP=1.79f,COF=1.55f;
float geom(V p){
  float r=len(p.x,p.z);
  float outer=rounded(r-.542f,.62f-p.y)-.458f+sq(p.y-1.24f)*.039f*s(.6f,1.3f,p.y);
  float inner=.915f-r;
  float body=rounded(max(outer,inner)+.042f,p.y-TOP+.042f)-.042f;
  if(p.y<.69f) {
    body=outer;
    float foot=rounded(r-.548f,fabsf(p.y-.104f)-.084f)-.02f;
    body=smoothmin(body,foot,.032f);
  }
  {
    float ring=len(len(p.x-1.289f,p.y-1.01f)-.414f,p.z)-.15f;
    body=smoothmin(body,ring,.058f);
  }
  return min(body,max(max(p.y-COF,.42f-p.y),r-.922f));
}
V normal(V p){
  constexpr float e=.0005f;
  V x(e,0,0),y(0,e,0),z(0,0,e);
  return norm(V(geom(p+x)-geom(p-x),geom(p+y)-geom(p-y),geom(p+z)-geom(p-z)));
}
struct Shot{
  int shot;float t,u,yaw,tilt,zoom;
  V target,eye,forward,right,up,sun;
  Shot(int frame){
    shot=frame/120;t=(frame%120)/119.f;u=t*.37f+s(0,1,t)*.63f;
    if(shot==0){
      target=V(.30f+.085f*u,1.01f-.12f*u,0);yaw=-.55f+.62f*u;tilt=.065f+.14f*u;zoom=3.78f-.66f*u;
    }else if(shot==1){
      target=V(.04f+1.06f*u,1.47f-.10f*u,.04f);yaw=.12f+.31f*u;tilt=.91f-.33f*u;zoom=1.53f+.22f*u;
    }else{
      target=V(.41f,.91f+.08f*u,0);yaw=.46f-.55f*u;tilt=.53f-.22f*u;zoom=3.12f+.56f*u;
    }
    float distance=zoom*3.55f;
    forward=V(-sinf(yaw)*cosf(tilt),-sinf(tilt),-cosf(yaw)*cosf(tilt));
    eye=target-forward*distance;
    right=norm(cross(forward,V(0,1,0)));up=cross(right,forward);
    sun=norm(V(-.76f,.88f,.33f));
  }
  float window(V p,float softness){
    float a=p.x* .82f+p.y*.54f+p.z*.32f+.44f*u;
    float b=p.x*-.45f+p.y*.8f-p.z*.65f+.24f*u;
    float pane1=s(.1f-softness,.14f+softness,abs(a+1.08f))*s(.09f-softness,.16f+softness,abs(a-2.85f));
    float pane2=s(.07f-softness,.13f+softness,abs(b-1.36f));
    return pane1*pane2*s(-3.f,-2.3f,a)*s(4.1f,3.3f,b);
  }
  V background(V d){
    // Studio cove and circular podium. Smooth diagonal window bars fall across both.
    float depth=-1.f;
    if(d.y<-.005f) depth=-eye.y/d.y;
    V p=eye+d*depth;
    V base=shot==2?V(252,219,173):V(255,164,98);
    float dist=len(p.x-.24f,p.z);
    float radius=shot==1?6.f:2.26f;
    if(depth>0&&dist<radius){
      float grain=(noise(p*133.f)-.5f)*10+(noise(p*539.f)-.5f)*9;
      float shadow=s(1.03f,.86f,len(max(0.f,max(-p.x,p.x-1.54f)),p.z+.2f*clamp01(p.x/1.54f)));
      float ao=s(1.91f,.52f,len(p.x,p.z));
      float contact=s(.82f,.555f,len(p.x,p.z));
      float light=window(p,.16f)*(1.f-.78f*shadow);
      V col=base*(.72f+.40f*light)*(1-.30f*ao-.32f*contact)+V(grain);
      return col*(1.f-.17f*s(radius-.034f,radius,dist));
    }
    V q=eye-V(.24f,0,0);
    float b=q.x*d.x+q.z*d.z, aa=d.x*d.x+d.z*d.z, cc=q.x*q.x+q.z*q.z-radius*radius;
    float discr=b*b-aa*cc;
    if(discr>0.f){
      V k=q+d*((-b-sqrtf(discr))/aa);
      if(k.y<=0.f){
        float grain=(noise(k*114.f)-.5f)*14;
        return base*(.66f+.28f*clamp01(dot(sun,norm(V(k.x,0,k.z))))*window(k,.2f)+.08f*s(-.04f,0,k.y))+grain;
      }
    }
    V wall=eye+d*((-3.8f-eye.z)/d.z);
    float lit=window(wall,.21f);
    float glow=clamp01(1.f-.026f*(sq(wall.x-.3f)+sq(wall.y-1.4f)));
    float grain=(noise(wall*4.f)-.5f)*3;
    return mix(shot==2?V(167,113,79):V(176,83,42),base,glow*.52f+lit*.56f)+grain;
  }
  V coffee(V p,V d){
    float r=len(p.x,p.z),a=atan2f(p.z,p.x);
    float wave=sinf(18.f*r-3.5f*t+a+noise(p*4.f)*2.1f);
    float broad=noise(p*2.3f+V(wave*.09f));
    float swirl=noise(p*8.f+V(wave*.36f));
    float bubbles=noise(p*130.f);
    float body=clamp01(.72f+.52f*(broad-.5f)+.29f*(swirl-.5f)+.19f*(bubbles-.5f)-.48f*s(.68f,.93f,r));
    float shade=s(.97f,.84f,len(p.x-.22f,p.z+.08f));
    V color=mix(V(94,31,6),V(255,169,62),body)*(.53f+.65f*shade);
    float lattice=22.f;
    V q=p*lattice;int i=floorf(q.x),j=floorf(q.z);
    float x=q.x-i-.5f+.28f*(h3(i,j,116)-.5f),z=q.z-j-.5f+.28f*(h3(i,j,70)-.5f);
    float size=.21f*sq(h3(i,j,1))+.022f;
    size*=.5f+s(.67f,.9f,r);
    float dst=len(x,z);
    if(dst<size)color=color*(.53f+.32f*sq(dst/size))+V(220,198,158)*s(.4f,.05f,len(x/size+.32f,z/size-.33f));
    float caustic=s(.875f,.911f,r)*s(-.3f,.7f,cosf(a-1.6f));
    return color+V(163,156,131)*caustic+(noise(p*390.f)-.5f)*13;
  }
  V glaze(V p,V d){
    V n=normal(p);
    float f=clamp01(-dot(n,d));
    V r=d+n*(2*f);
    float ndl=clamp01(dot(n,sun));
    float ao=.9f+.1f*s(.1f,.42f,p.y);
    if(len(p.x,p.z)<.926f&&p.y>1.4f)ao*=.55f+.45f*s(COF,TOP,p.y);
    float fleck=noise(p*126.f);
    float rough=noise(p*322.f);
    float stone=noise(p*9.f);
    float shade=ao*(.67f+.29f*ndl+.26f*n.y+.28f*stone);
    float gran=(rough-.5f)*.28f+(fleck-.5f)*.29f;
    V col=mix(V(12,11,35),V(15,34,124),clamp01(ndl*.9f+.19f*n.y+.12f+.74f*gran))*shade;
    col=col+V(82,56,41)*s(.865f,.996f,fleck)*(.56f+rough)+V(5,9,34)*gran;
    float fresnel=sq(sq(1-f));
    // HDR softboxes reflected in the glaze, plus hard window mullions.
    float ax=atan2f(r.x,r.z),ay=asinf(clamp(r.y,-1.f,1.f));
    float warp=.009f*(stone-.5f)+.003f*(fleck-.5f);
    float x=ax+.93f+warp+.19f*u,y=ay-.30f+warp+1.54f*(1.53f-p.y);
    float box=s(.40f,.371f,abs(x))*s(.315f,.289f,abs(y));
    float bars=s(.012f,.029f,abs(abs(x)-.12f))*s(.016f,.036f,abs(y-.088f));
    float panels=box*(.14f+.86f*bars)*s(-.65f,-.22f,n.y);
    float strip=s(.18f,.125f,abs(ax-1.26f))*s(.95f,.8f,abs(ay-.48f));
    float back=s(.64f,.52f,abs(abs(ax)-2.86f))*s(.26f,.215f,abs(ay-.76f));
    float gloss=panels*(.42f+.10f*rough)+.115f*strip+back*.45f;
    float flash=s(.982f,.999f,dot(r,sun));
    col=col+V(207,221,255)*(gloss+1.32f*sq(flash))*(.79f+.4f*fresnel);
    col=col+V(89,49,18)*s(.1f,-.88f,r.y)*(.6f+.29f*fresnel);
    col=col+V(142,156,224)*fresnel*(.43f+.57f*clamp01(n.y+.3f));
    col=col+V(162,176,216)*sq(s(.77f,.03f,abs(ax+1.12f)))*s(.44f,1.5f,p.y)*.22f;
    return col*(.78f+.22f*window(p,.2f));
  }
  V render(float x,float y){
    V d=norm(forward*3.55f+right*x+up*y);
    // Limit the SDF march to the bounding volume.
    V c=eye-V(.35f,.92f,0);float k=-dot(c,d),a=k*k+3.02f-dot(c,c);
    if(a>0.f){
      float t=k-sqrtf(a),end=k+sqrtf(a);
      for(int i=0;i<235 && t<end;i++){
        V p=eye+d*t;
        if(p.y<0.f)break;
        float z=geom(p);
        if(z<.00019f){
          if(abs(p.y-COF)<.00022f&&len(p.x,p.z)<.916f)return coffee(p,d);
          return glaze(p,d);
        }
        t+=z;
      }
    }
    return background(d);
  }
};
int main(int argc,char**argv){
  if(argc<6)return 1;
#if defined(_WIN32) && !defined(__CYGWIN__)
  _setmode(_fileno(stdout),_O_BINARY);
#endif
  int width=atoi(argv[1]),height=atoi(argv[2]),first=atoi(argv[3]),count=atoi(argv[4]),samples=atoi(argv[5]);
  vector<uint8_t> data(width*height*3);
  for(int i=first;i<first+count;i++){
    Shot scene(i);
    #pragma omp parallel for schedule(dynamic,8)
    for(int j=0;j<height;j++){
      for(int k=0;k<width;k++){
        V sum;
        for(int g=0;g<samples;g++){
          float ox=samples==4?(((g*3+1)%4)+.5f)/4.f:samples>1?(g+.5f)/samples:.5f;
          float oy=samples==4?((g^1)+.5f)/4.f:samples>1?((g*3)%samples+.5f)/samples:.5f;
          sum=sum+scene.render((k+ox-width*.5f)/width,(height*.5f-j-oy)/width);
        }
        float grain=(h3(k,j,178)-.5f)*2.9f;
        V a=sum*(1.f/samples)+V(grain);
        int off=(j*width+k)*3;
        data[off]=clamp(a.x,0.f,255.f);data[off+1]=clamp(a.y,0.f,255.f);data[off+2]=clamp(a.z,0.f,255.f);
      }
    }
    fwrite(data.data(),1,data.size(),stdout);
  }
}
