/*
 * Local single-view product stage. Unit coordinates are relative to image width.
 * Depth is relative, never used to fabricate a reverse view.
 * Input in the working directory: RGBA + relative depth texture, optional RGB backplate.
 * Frame output is RGB24 on stdout (pipe directly to ffmpeg).
 */
#include <algorithm>
#include <cmath>
#include <cstdlib>
#include <cstdio>
#include <cstdint>
#include <vector>
#include <omp.h>
#ifdef _WIN32
#include <fcntl.h>
#include <io.h>
#endif
using namespace std;
struct Vec {
    float r,g,b;
    Vec(float x=0):r(x),g(x),b(x){}
    Vec(float x,float y,float z):r(x),g(y),b(z){}
    Vec operator+(Vec c)const{return {r+c.r,g+c.g,b+c.b};}
    Vec operator-(Vec c)const{return {r-c.r,g-c.g,b-c.b};}
    Vec operator*(float k)const{return {r*k,g*k,b*k};}
    Vec operator*(Vec c)const{return {r*c.r,g*c.g,b*c.b};}
};
struct Sample {unsigned char r,g,b,a,d;};
vector<Sample> tex;
vector<unsigned char> back;
int width,height,W,H,N,sky;
float foot,bottomWidth,centerX;
float sq(float a){return a*a;}
float unit(float a){return max(0.f,min(1.f,a));}
float smooth(float a,float b,float x){float q=unit((x-a)/(b-a));return q*q*(3-2*q);}
float fall(float r){float a=1/(1+.38f*r);return a*a*a;}
Vec mix(Vec a,Vec b,float t){return a+(b-a)*t;}
float mix(float a,float b,float t){return a+(b-a)*t;}
float hash01(uint32_t i){
    i^=i>>16;i*=0x7feb352d;i^=i>>15;i*=0x846ca68b;i^=i>>16;
    return (i&0xffff)*(1.f/65536.f);
}
Vec skycolor(float x,float y){
    x=unit(x)*(sky-1.01f);y=unit(y)*(sky-1.01f);
    int x0=x,y0=y,k=(x0+y0*sky)*3;
    auto c=[](int p){return Vec(back[p],back[p+1],back[p+2]);};
    return mix(mix(c(k),c(k+3),x-x0),mix(c(k+sky*3),c(k+sky*3+3),x-x0),y-y0);
}
// Perspective projection of a ball in front of the studio wall, Lambert + glossy reflection.
Vec ball(Vec under,float x,float y,float radius,float softness,Vec paint){
    x/=radius;y/=radius;
    float d=1-x*x-y*y;
    if(d<-softness)return under;
    float z=sqrtf(max(0.f,d));
    float diffuse=unit(-x*.58f-y*.73f+z*.36f);
    float spec=unit(-x*.37f-y*.48f+z*.795f);
    spec*=spec;spec*=spec;spec*=spec;spec*=spec;spec*=spec;
    float rim=sq(1-z);
    return mix(under,paint*(.64f+diffuse*.43f)+Vec(40,35,24)*spec+Vec(22,20,19)*rim,smooth(-softness,softness,d));
}
struct View {
    float t,cam,turn,scale,tx,ty,ax,ay,plinth,rad,aspect;
    int scene;
    bool movie;
    Vec tint,base,material;
};
View look(int scene,float t,bool movie){
    View v; v.t=t;v.movie=movie;v.scene=scene;
    float phase=smooth(-.25f,1.25f,t);
    v.cam=(phase-.5f)*.23f; v.turn=(phase-.5f)*.080f;
    // Angular changes shift the real depth relief by less than 2% of its width.
    v.aspect=float(height)/width;
    const float scale[]={.76f,1.68f,.69f,.67f,.74f,2.24f};
    const float y[]={.781f,.995f,.761f,.733f,.82f,1.135f};
    v.scale=scale[scene]/max(1.f,v.aspect);
    v.ax=(scene==2 ? .54f : .50f);
    v.ay=y[scene];
    if(movie){
        v.scale=(scene==1 ? 2.38f+.35f*phase : scene==4 ? .78f+.095f*phase :.86f-.144f*phase)/max(1.f,v.aspect);
        v.ax+=(phase-.5f)*(scene==1?.26f:.04f);
        v.ay=scene==1 ? 1.51f-phase*.07f : 1.34f;
    }
    v.tx=v.ax-v.scale*(centerX*.33f+.5f*.67f);
    v.ty=v.ay-v.scale*v.aspect;
    if(scene==1 || scene==5){
        v.tx=v.ax-v.scale*(centerX*.87f+.065f);
        v.ty=(movie?.96f:.525f)-v.scale*v.aspect*(movie?.32f:scene==5?.57f:.38f);
    }
    v.ax=v.tx+v.scale*foot;
    v.plinth=v.ay-.012f;
    v.rad=max(.328f,min(.525f,v.scale*.47f+.064f));
    if(scene==4) v.rad=movie?.72f:.64f;
    if(scene==0){v.tint={176,204,165};v.base={43,88,69};v.material={226,224,190};}
    if(scene==1){v.tint={70,109,109};v.base={10,34,52};v.material={37,60,72};}
    if(scene==2){v.tint={255,233,201};v.base={188,149,110};v.material={249,229,198};}
    if(scene==3){v.tint={255,194,148};v.base={218,104,71};v.material={249,153,105};}
    if(scene==4){v.tint={235,237,194};v.base={102,128,75};v.material={229,207,167};}
    if(scene==5){v.tint={250,222,143};v.base={209,145,55};v.material={255,229,143};}
    return v;
}
// Thin, defocused shadows like leaves in front of a studio softbox.
float shade(float x,float y,float t){
    float u=x+.51f*y+.04f*t, v=y-.43f*x;
    float s=fall(sq((v+.03f)/.29f))*.47f;
    float a=fabsf(u+.13f*sinf(v*2.1f+.7f));
    float f=fall(sq((a-.29f)/.054f))+fall(sq((a-.08f)/.074f))+.53f*fall(sq((a-.53f)/.12f));
    return unit(f*s+.55f*fall(sq((u-.73f)/.3f)+sq((v-.35f)/.14f)));
}
Vec set(const View &v,float x,float y,int px,int py,float grain) {
    const int scene=v.scene;
    float u=x+v.cam*.85f, wall=y-(v.movie?.87f:.5f);
    float falloff=fall(sq((u-.39f)*1.72f)+sq((wall-.06f)*1.65f));
    Vec color=mix(v.base,v.tint,falloff);
    if(scene==0 || scene==4){
        if(scene==4 && sky){
            Vec plate=skycolor(.5f+(u-.5f)*(v.movie?.59f:.79f),.56f+wall*(v.movie?.57f:.87f));
            color=mix(color,plate,.92f)+Vec(7,7,1);
        }else{
            color=color+Vec(37,31,3)*fall(sq(2.9f*u)+sq(2*wall));
        }
        // Parallax between the lens bloom and the foliage cast.
        color=color*(1-.27f*shade(u-.19f,wall+.32f,v.t));
        for(int k=0;k<5;++k){
            float cx=hash01(85+k),cy=hash01(137+k)-.78f;
            float s=hash01(923+k)*.084f+.055f;
            float d=(sq(u-cx+v.cam*.55f)+sq(wall-cy-v.cam*.24f))/sq(s);
            color=color+Vec(25,24,11)*smooth(1.9f,.35f,d);
        }
        color=color+Vec(54,55,34)*fall(sq((u-.13f)/.29f)+sq((wall+.40f)/.42f));
    }
    if(scene==2){
        float l=u+.765f*wall+v.t*.08f;
        float gap=smooth(.06f,.15f,l)*smooth(1.08f,.98f,l);
        float s=1-.29f*fall(sq((l-.49f)/.041f))-.19f*fall(sq((l-.72f)/.038f));
        color=color*(.75f+.32f*s*gap)+Vec(22,20,14)*gap;
    }
    if(scene==1||scene==5){
        float f=fall(sq((u-.64f)/.75f)+sq((wall+.25f)/.55f));
        color=color+Vec(25,24,18)*f;
    }
    if(scene==3){
        color=color+Vec(45,38,18)*fall(sq(u*3)+sq(wall*1.7f));
        color=ball(color,u-.924f,wall+.26f,.257f,.075f,Vec(255,215,165));
        color=ball(color,u-.14f,wall-.134f,.19f,.05f,Vec(200,77,49));
    }
    if(scene==1||scene==5)return color;
    float floorY=v.plinth-.116f;
    float ground=smooth(floorY-.006f,floorY+.006f,y);
    if(ground>0){
        float cast=fall(sq((x-.66f)/.51f)+sq((y-v.ay-.21f)/.16f));
        color=mix(color,mix(v.base,v.tint,.69f+.17f*unit((y-floorY)*3.f))*(.9f-.22f*cast),ground);
    }
    // Display riser with an elliptical lip, grazing light and contact shadows.
    float rad=v.rad, rx=(x-.50f+v.cam*.12f)/rad,dx=x-v.ax,dy=y-v.ay;
    float depth=rad*(v.movie?.263f:.235f);
    float edge=1-rx*rx;
    float cap=sqrtf(max(0.f,edge))*depth;
    if (scene!=2 && (edge<0||y<v.plinth-cap-.001f)) return color;
    float front=v.plinth+cap;
    float rounded=smooth(front-.004f,front+.005f,y);
    if(scene==2)rounded=0;
    Vec stone=v.material+Vec(grain*.68f);
    float window=(scene==2)? (1-.25f*fall(sq((x-.75f+(y-.62f)*2.f+v.cam*.2f)/.127f))) : 1;
    float l=1.f-.145f*unit((x-.36f)*1.6f);
    float side=.75f-.21f*rx+.20f*sqrtf(max(0.f,edge));
    float footSize=v.scale*bottomWidth;
    float ao=.66f*fall(sq(dx/(.42f*footSize+.02f))+sq((dy+.005f)/.023f));
    float soft=.32f*fall(sq((dx-.11f)/(v.scale*.36f))+sq((dy+.013f)/.045f));
    float longShadow=.19f*fall(sq((dx-.26f)/(v.scale*.26f))+sq((dy+.027f)/.067f));
    Vec top=stone*(l*window*(1-.72f*ao)*(1-soft)*(1-longShadow));
    Vec sideColor=stone*side;
    if(scene==3)sideColor=sideColor*(1-.08f*smooth(-.04f,.61f,sinf(132.f*asinf(max(-1.f,min(1.f,rx))))));
    Vec ledge=mix(top,sideColor,rounded);
    if(scene!=2)ledge=ledge+Vec(29,28,22)*fall(sq((y-front+.003f)/.0027f));
    return mix(color,ledge,scene==2?1:smooth(-.0008f,.0008f,y-v.plinth+cap));
}
Vec product(const View &v,float x,float y,Vec bg){
    float u=(x-v.tx)/v.scale,w=(y-v.ty)/(v.scale*v.aspect);
    if(u<0||w<0||u>=1||w>=1)return bg;
    float px=u*(width-1.01f),py=w*(height-1.01f);
    int i=int(px)+int(py)*width;
    float d=tex[i].d*(1.f/255);
    // The depth field is used for short-baseline parallax and depth-aware relighting.
    px=max(0.f,min(width-1.01f,px+width*v.turn*(d-.28f)));
    i=int(px)+int(py)*width;
    Sample a=tex[i],b=tex[i+1],c=tex[i+width],e=tex[i+width+1];
    float s=px-int(px),t=py-int(py);
    float alpha=mix(mix(a.a,b.a,s),mix(c.a,e.a,s),t)/255.f;
    if(alpha<=0)return bg;
    auto rgb=[](Sample p){return Vec(p.r,p.g,p.b);};
    Vec subject=mix(mix(rgb(a),rgb(b),s),mix(rgb(c),rgb(e),s),t);
    float rim=fall(sq((u-.13f)/.25f)+sq((w-.18f)/.34f));
    float sweep=fall(sq((u+.27f*w-(v.t*1.62f-.18f))/.18f));
    float light=.962f+.043f*d-.10f*sq(w)+.035f*(1-u)+.041f*rim;
    if(v.movie)light+=.06f*sweep;
    subject=subject*light+Vec(9,8,4)*rim;
    return mix(bg,subject,alpha);
}
void frame(int n,int scene,vector<unsigned char> &out){
    bool movie=N>1;
    float t=movie?n/(N-1.f):.5f;
    View v=look(scene,t,movie);
    #pragma omp parallel for schedule(dynamic,8)
    for(int py=0;py<H;py++){
        float y=(py+.5f)/W;
        for(int px=0;px<W;px++){
            float x=(px+.5f)/W;
            float grain=(hash01(py*W+px)-.5f)*5.5f;
            Vec c=set(v,x,y,px,py,grain);
            c=product(v,x,y,c);
            if(scene==3){
                c=ball(c,x+.006f-v.cam*.35f,y-v.ay-.15f,.146f,.038f,Vec(255,208,129));
                c=ball(c,x-.917f+v.cam*.59f,y-v.ay-.145f,.096f,.014f,Vec(211,78,48));
            }
            float vignette=1-.064f*sq((x-.5f)*2.f)-.028f*sq((y-H*.5f/W)*2.f*W/H);
            c=c*vignette+Vec(grain*.44f);
            int k=(py*W+px)*3;
            auto u8=[](float x){return (unsigned char)(min(255.f,max(0.f,x))+.0f);};
            out[k]=u8(c.r);out[k+1]=u8(c.g);out[k+2]=u8(c.b);
        }
    }
}
int main(int argc,char **argv){
    if(argc!=12)return 2;
#ifdef _WIN32
    _setmode(_fileno(stdout),_O_BINARY);
#endif
    W=atoi(argv[1]);H=atoi(argv[2]);N=atoi(argv[3]);int scene=atoi(argv[4]);
    width=atoi(argv[5]);height=atoi(argv[6]);foot=atof(argv[7]);bottomWidth=atof(argv[8]);centerX=atof(argv[9]);
    sky=atoi(argv[10]);omp_set_num_threads(max(1,min(64,atoi(argv[11]))));
    if(width<4||height<4||W<4||H<4||scene<0||scene>5||W>4096||H>4096||width>4096||height>4096||sky>2048)return 2;
    auto read=[](const char *name,void *buf,size_t sz){
        FILE *p=fopen(name,"rb"); if(!p)return false;
        const auto ok=fread(buf,1,sz,p)==sz; fclose(p); return ok;
    };
    tex.resize(width*height);
    if(!read("relief.raw",tex.data(),tex.size()*sizeof(Sample)))return 3;
    if(sky){
        back.resize(sky*sky*3);
        if(!read("plate.raw",back.data(),back.size()))return 4;
        // Depth-of-field blur keeps a locally generated distant landscape behind the product.
        auto tmp=back;
        int radius=max(1,sky/130);
        for(int pass=0;pass<2;pass++){
            for(int y=0;y<sky;y++)for(int x=0;x<sky;x++)for(int c=0;c<3;c++){
                int sum=0;
                for(int i=-radius;i<=radius;i++)for(int j=-radius;j<=radius;j++){
                    int u=max(0,min(sky-1,x+i)),v=max(0,min(sky-1,y+j));
                    sum+=back[(v*sky+u)*3+c];
                }
                tmp[(y*sky+x)*3+c]=sum/((2*radius+1)*(2*radius+1));
            }
            back.swap(tmp);
        }
    }
    vector<unsigned char> out(W*H*3);
    for(int n=0;n<N;n++){
        frame(n,scene,out);
        if(fwrite(out.data(),1,out.size(),stdout)!=out.size())return 5;
    }
    return 0;
}
