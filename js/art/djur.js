// Kopierad oförändrad från Drömgården (D:\GamesProjects\dromgarden-app\src\djur.js, Drömgården-stilen): kon på klubbens äng.
/* djur.js – Drömgårdens djur i spelets egna grova pixlar (Café tycoon-känsla). Ritas med kod, inga bildfiler.
   Varje bildpunkt är 2×2 spelpixlar: djuren ritas i en liten buffert och förstoras ×2 med hela pixlar.
   window.DJUR.rita(g, typ, variant, anim, dir, fi, x, y)   fötternas mitt på (x,y), i spelpixlar
   window.DJUR.ANIM[typ][anim] = {frames, fps}
   Djuren ritas vända åt höger och speglas för vänster; kropparnas ljus räknas om så att det kommer uppifrån vänster. */
;(function(){
'use strict';
const KONTUR=0x2a1c1e;
const mul=(c,f)=>{const r=Math.min(255,((c>>16)&255)*f)|0,g=Math.min(255,((c>>8)&255)*f)|0,b=Math.min(255,(c&255)*f)|0;return(r<<16)|(g<<8)|b;};
const mix=(a,b,t)=>{const ar=(a>>16)&255,ag=(a>>8)&255,ab=a&255;return(((ar+(((b>>16)&255)-ar)*t)|0)<<16)|(((ag+(((b>>8)&255)-ag)*t)|0)<<8)|((ab+((b&255)-ab)*t)|0);};
let LX=-1;                          // ljusets x-riktning (vänds när bilden ska speglas)
// pixelbuffert i bildpunkter, med origo i fötternas mitt: y = -1 är raden närmast marken
function Buf(w,h,ox,oy){const d=new Int32Array(w*h).fill(-1),o=new Int32Array(w*h).fill(-1);
  const B={w:w,h:h,ox:ox,oy:oy,d:d,o:o,
    p(x,y,c){x=Math.round(x)+ox;y=Math.round(y)+oy;if(c==null||c<0||x<0||y<0||x>=w||y>=h)return;d[y*w+x]=c;},
    del(x,y){x=Math.round(x)+ox;y=Math.round(y)+oy;if(x<0||y<0||x>=w||y>=h)return;d[y*w+x]=-1;},
    ov(x,y,c){x=Math.round(x)+ox;y=Math.round(y)+oy;if(x<0||y<0||x>=w||y>=h)return;o[y*w+x]=c;},   // ritas ovanpå, utan kontur (vattenringar)
    r(x,y,rw,rh,c){for(let j=0;j<rh;j++)for(let i=0;i<rw;i++)B.p(x+i,y+j,c);},
    a(x,y,rows,pal){for(let j=0;j<rows.length;j++){const s=rows[j];for(let i=0;i<s.length;i++){const c=pal[s[i]];if(c!==undefined)B.p(x+i,y+j,c);}}},
    // rund kropp med ljus uppifrån vänster: ramp = [ljus, mellan, skugga, mörk]
    blob(cx,cy,rx,ry,ramp){for(let y=Math.floor(cy-ry);y<=Math.ceil(cy+ry);y++)for(let x=Math.floor(cx-rx);x<=Math.ceil(cx+rx);x++){const nx=(x-cx)/rx,ny=(y-cy)/ry;if(nx*nx+ny*ny>1.02)continue;
      const s=ny*0.85-LX*nx*0.3;B.p(x,y,ramp[s<-0.45?0:s<0.25?1:s<0.72?2:3]);}}};
  return B;}
function kontur(B){const w=B.w,h=B.h,d=B.d,src=d.slice();
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(src[y*w+x]>=0)continue;let n=-1;
    if(y+1<h&&src[(y+1)*w+x]>=0)n=src[(y+1)*w+x];else if(y>0&&src[(y-1)*w+x]>=0)n=src[(y-1)*w+x];else if(x>0&&src[y*w+x-1]>=0)n=src[y*w+x-1];else if(x+1<w&&src[y*w+x+1]>=0)n=src[y*w+x+1];
    if(n>=0)d[y*w+x]=mix(mul(n,0.42),KONTUR,0.4);}}
// bufferten till en canvas: s = 2 för spelet (2×2 spelpixlar per bildpunkt), s = 1 för arken
function tillCanvas(B,m,s){const w=B.w,h=B.h,c=document.createElement('canvas');c.width=w*s;c.height=h*s;const g=c.getContext('2d'),im=g.createImageData(w*s,h*s),p=im.data;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+(m?w-1-x:x),v=B.o[i]>=0?B.o[i]:B.d[i];if(v<0)continue;
    for(let j=0;j<s;j++)for(let k=0;k<s;k++){const q=((y*s+j)*w*s+x*s+k)*4;p[q]=(v>>16)&255;p[q+1]=(v>>8)&255;p[q+2]=v&255;p[q+3]=255;}}
  g.putImageData(im,0,0);return c;}
const INK=0x2a1c1e,ROSA=0xff9ab0,HJ=[0xff6a8a,0xffb4c4];
function hjarta(B,x,y,k){const c=HJ[k>8?1:0];B.a(x-1,y,['H.H','HHH','.H.'],{H:c});}
// gång för fyrbenta: [dx, lyft] för ben i fas ph (0..1)
const ben=(ph,st)=>{ph=((ph%1)+1)%1;const c=Math.cos(ph*6.2832);return [Math.round(c*st),(ph>0.55&&ph<0.95)?1:0];};

/* =====================================================  HÖNA  ===================================================== */
const HONA_V=[
  {A:0xd89a5c,B:0xb87840,C:0x8c5630,W:0xe8b878,w:0xa46a3a,T:0x7c4a2a,t:0x56321e,N:0xfff0d0,n:0xe6cca0},
  {A:0xfff8ec,B:0xf0e4cc,C:0xd8c8ac,W:0xffffff,w:0xd8ccc0,T:0xf0e4cc,t:0xc8b8a8,N:0xfff8ec,n:0xe6d8c0}];
function honaPose(a,fi){const p={};
  if(a==='idle'){if(fi>=8&&fi<=13)p.tilt=1;if(fi===3||fi===18)p.blink=1;if(fi===20||fi===22)p.tail=1;if(fi===15||fi===16)p.hy=1;p.br=fi%12>=6?1:0;}
  else if(a==='walk'){const s=fi>>1;p.legs=[[[-1,0],[1,0]],[[0,1],[0,0]],[[1,0],[-1,0]],[[0,0],[0,1]]][s];p.bob=s&1;p.hx=(s&1)?0:1;p.tail=s===0?1:0;}
  else if(a==='peck'){p.pk=[0,1,2,2,1,2,2,1][fi];p.tail=p.pk===2?1:0;}
  else if(a==='sit'){p.sit=1;if(fi===6)p.blink=1;if(fi>=10&&fi<=12)p.tilt=1;if(fi===14)p.tail=1;p.br=fi%8>=4?1:0;}
  else if(a==='flap'){p.wing=(fi&1)?2:1;p.hop=[0,1,2,2,2,1,0,0][fi];p.open=1;p.tail=1;}
  else if(a==='sleep'){p.sit=1;p.tuck=1;p.br=fi%8>=4?1:0;}
  return p;}
function ritaHona(B,vi,p){const V=HONA_V[vi],pal=Object.assign({R:0xe8604c,r:0xc23e3a,O:0xf6d050,o:0xd8a030,K:INK,e:0x8a6a50},V);
  const sit=p.sit?1:0,hop=p.hop||0,dy=(sit?2:0)-(p.bob||0)-hop,pk=p.pk||0;
  if(!sit){const L=p.legs||[[0,0],[0,0]],leg=(x,l,c,c2)=>{const y=-1-l[1]-hop;B.p(x+l[0],y-1,c);B.p(x+l[0],y,c);B.p(x+l[0]+1,y,c2);};
    leg(-2,L[0],0xc8821f,0xa86a1a);leg(1,L[1],0xf0a830,0xc8821f);}
  // stjärt
  if(p.tail||pk===2){B.p(-6,-9+dy,V.T);B.p(-7,-9+dy,V.t);B.p(-6,-8+dy,V.T);B.p(-5,-8+dy,V.T);B.p(-5,-7+dy,V.T);B.p(-4,-7+dy,V.T);B.p(-6,-7+dy,V.t);}
  else{B.p(-6,-8+dy,V.T);B.p(-6,-7+dy,V.T);B.p(-5,-7+dy,V.T);B.p(-4,-7+dy,V.T);B.p(-7,-7+dy,V.t);B.p(-6,-6+dy,V.t);}
  B.a(-5,-7+dy,['..AAAAA..','BAAAAAAA.','BAWWWWAAB','.BwwwBBBB','..CCCCCC.'],pal);
  if(p.br)B.p(-3,-7+dy,V.W);
  if(sit){B.r(-4,-3+dy,8,1,V.C);B.p(-5,-3+dy,V.B);B.p(4,-3+dy,V.C);}
  B.p(2,-6+dy,V.N);B.p(1,-7+dy,V.N);B.p(3,-5+dy,V.n);
  // vinge i luften
  if(p.wing===1){B.a(-6,-11+dy,['Ww...','WWW..','wWWW.','.wWWW'],pal);}
  else if(p.wing===2){B.a(-7,-5+dy,['wWWWW','WWWw.','Ww...'],pal);}
  // huvud
  if(p.tuck){B.a(0,-9+dy,['.RR.','NNN.','NeNO','nNn.'],pal);}
  else if(pk===2){B.p(2,-6+dy,V.N);B.p(3,-6+dy,V.N);B.a(3,-5+dy,['R...','RNN.','.NKN','.rNO','...o'],pal);}
  else if(pk===1){B.p(2,-7+dy,V.N);B.a(2,-10+dy,['RR..','.NNN','.NKNO','.nNr'],pal);B.p(6,-7+dy,0xd8a030);}
  else{const hx=1+(p.hx||0)-(p.tilt?1:0),hy=-11+dy+(p.hy||0);
    B.a(hx,hy,p.tilt?['RR..','NNN.','NKNO','nNr.']:['.RR.','NNN.','NKNO','nNr.'],pal);
    if(p.blink)B.p(hx+1,hy+2,pal.e);
    if(p.open){B.p(hx+3,hy+3,0xd8a030);B.p(hx+2,hy+3,0xc23e3a);}}
}

/* ===================================================  KYCKLING  =================================================== */
function kycklingPose(a,fi){const p={};
  if(a==='idle'){if(fi===5)p.blink=1;if(fi===10||fi===11)p.open=1;if(fi===13||fi===14)p.wing=1;if(fi===2||fi===3)p.bob=1;}
  else if(a==='walk'){p.l=fi;p.bob=fi&1;}
  else if(a==='peck'){p.pk=[0,1,1,0,1,0][fi];}
  else if(a==='sleep'){p.sit=1;p.br=fi%6>=3?1:0;}
  return p;}
function ritaKyckling(B,vi,p){const pal={H:0xfff4b0,A:0xf8d858,B:0xdca838,O:0xf08a28,o:0xc8621f,K:INK,e:0xb88828,Y:0xf08a28};
  if(p.sit){B.a(-3,-4,['..HAA..','.HAAeAO','AAABBA.','.BBBBB.'],pal);if(p.br){B.p(-1,-5,pal.H);B.p(0,-5,pal.A);B.p(-2,-4,pal.H);}return;}
  const dy=p.bob?-1:0,l=p.l===undefined?0:p.l;
  if(l===0||l===2){B.p(-1,-1,pal.Y);B.p(1,-1,pal.Y);if(dy){B.p(-1,-2,pal.Y);B.p(1,-2,pal.Y);}}else if(l===1){B.p(0,-1,pal.Y);B.p(0,-2,pal.Y);B.p(-2,-2,pal.o);}else{B.p(0,-1,pal.Y);B.p(0,-2,pal.Y);B.p(2,-2,pal.o);}
  if(p.pk){B.a(-3,-5,['..HA...','.HAAA..','AABBAKA','.BBBAAO'],pal);B.p(3,-1,pal.o);return;}
  B.a(-3,-6+dy,['...HA..','..HAKAO','.HAAAA.','AAABBA.','.BBBB..'],pal);
  if(p.blink)B.p(1,-5+dy,pal.e);
  if(p.open)B.p(3,-4+dy,pal.o);
  if(p.wing){B.p(-3,-4+dy,pal.B);B.p(-4,-5+dy,pal.A);B.p(-3,-3+dy,pal.A);}
}

/* ======================================================  KO  ====================================================== */
const KO_V=[
  {R:[0xf0b070,0xd88e50,0xb86e3a,0x8e4e2a],S:[0xfff6e2,0xf4e4c8,0xdcc6a4,0xb89c7c],F:0xb86e3a,ear:0,
   spots:[[-9,-13,3.2,2.2],[-1,-9,3,2],[1,-15,2.4,1.6],[-13,-9,1.6,2]],blaze:1},
  {R:[0xffffff,0xf4eee4,0xd8d0cc,0xb0a8b0],S:[0x5a546a,0x443e56,0x2e2a40,0x1e1a2c],F:0x2e2a40,ear:1,
   spots:[[-9,-13,4,2.6],[0,-9,2.8,2.4],[2,-15,2.2,1.6],[-13,-8,1.8,2.2],[-4,-7,1.4,1]],blaze:0}];
function koPose(a,fi){const p={};
  if(a==='idle'){if(fi===4||fi===5)p.eR=1;if(fi===15||fi===16)p.eL=1;if(fi>=8&&fi<=13)p.sw=[1,1,0,-1,-1,0][fi-8];if(fi===10||fi===21)p.blink=1;if(fi>=14)p.chew=fi%4<2?0:1;if(fi===18||fi===19)p.hy=1;p.br=fi%12>=6?1:0;}
  else if(a==='walk'){const ph=fi/8;p.legs=[ben(ph,2),ben(ph+0.5,2),ben(ph+0.5,2),ben(ph,2)];p.by=(fi%4===1)?1:0;p.sw=[0,1,1,0,0,-1,-1,0][fi];if(fi===5)p.eR=1;}
  else if(a==='eat'){p.hd=[0.4,0.8,1,1,1,1,1,1,1,1,1,0.7,0.3,0,0,0][fi];p.chew=fi&1;if(fi>=3&&fi<=11)p.grass=1+(fi&1);if(fi>=12)p.grass=3;p.sw=[0,0,0,1,1,0,0,0,0,-1,-1,0,0,0,0,0][fi];if(fi===6)p.eL=1;if(fi===14)p.blink=1;}
  else if(a==='lie'){p.lie=1;p.chew=fi%4<2?0:1;if(fi===5||fi===6)p.eR=1;if(fi===12)p.eL=1;if(fi===9||fi===10)p.sw=1;if(fi===3)p.blink=1;p.br=fi%8>=4?1:0;}
  else if(a==='sleep'){p.lie=1;p.sleep=1;p.br=fi%8>=4?1:0;if(fi===11)p.eR=1;}
  else if(a==='happy'){p.hop=[0,1,2,1,0,0,0,1,2,1,0,0][fi];p.happy=1;p.sw=(fi&1)?1:-1;p.tailUp=1;p.heart=fi;}
  else if(a==='butt'){p.hd=[0,0.3,0.5,0.5,0.5,0.5,0.3,0][fi];p.sw=(fi&1)?1:-1;p.tailUp=fi>=2&&fi<=5?1:0;if(fi>=2&&fi<=5){p.eL=1;p.eR=1;}}  // stånga
  return p;}
function koHuvud(B,V,hx,hy,p){const R=V.R,E=V.ear?V.S[1]:R[1],E2=V.ear?V.S[2]:R[2];
  const pal={h:0xfff0cc,i:0xd8b880,A:R[0],a:R[1],b:R[2],W:V.blaze?V.S[0]:R[0],F:V.F,M:0xffc8c0,m:0xf0a0a4,n:0xc46878,q:0xb05868,K:INK,k:0x4a3a48};
  // öron
  const ear=(x,d,s)=>{const y=hy+2+(d?1:0);B.p(x,y,E);B.p(x+s,y,E);B.p(x,y+1,E2);if(!d)B.p(x+s,y-0,E);B.p(x,y,0xf4a8a8);};
  ear(hx,p.eL,-1);ear(hx+9,p.eR,1);
  B.a(hx,hy,['.h......h.','.ih.FF.hi.','.AAAFFAAA.','.AAAWWAAA.','.AKAWWAKA.','.akaWWaka.','.aMMMMMMa.','.MnMMMMnM.','.MMMMMMMM.','..mmmmmm..'],pal);
  if(!V.blaze){B.r(hx+1,hy+2,2,3,V.S[1]);B.p(hx+1,hy+5,V.S[1]);B.r(hx+7,hy+2,2,2,V.S[1]);}
  const eye=(x)=>{if(p.sleep){B.p(x,hy+4,V.blaze||x>hx+4?pal.A:V.S[1]);B.p(x,hy+5,pal.K);}
    else if(p.happy){B.p(x,hy+4,pal.K);B.p(x,hy+5,x<hx+4&&!V.blaze?V.S[1]:pal.a);B.p(x+(x<hx+4?-1:1),hy+5,pal.K);}
    else if(p.blink){B.p(x,hy+4,x<hx+4&&!V.blaze?V.S[1]:pal.A);B.p(x,hy+5,pal.K);}
    else{B.p(x,hy+4,pal.K);B.p(x,hy+5,pal.k);}};
  eye(hx+2);eye(hx+7);
  if(p.happy||p.sleep){B.p(hx+1,hy+6,ROSA);B.p(hx+8,hy+6,ROSA);}
  if(p.chew){B.r(hx+2,hy+9,6,1,pal.M);B.r(hx+3,hy+10,4,1,pal.m);}
  if(p.happy){B.r(hx+3,hy+9,4,1,pal.q);}
  if(p.grass===1||p.grass===2){const d=p.grass-1;B.p(hx+1-d,hy+10,0x67a63e);B.p(hx+8+d,hy+10,0x86c04a);B.p(hx+9,hy+9+d,0x67a63e);B.p(hx,hy+9,0x86c04a);}
  if(p.grass===3){B.p(hx+8,hy+10,0x67a63e);B.p(hx+9,hy+9,0x86c04a);}
}
function ritaKo(B,vi,p){const V=KO_V[vi],R=V.R,lie=p.lie,hop=p.hop||0,by=(p.by||0)-hop+(lie?5:0),HO=0x4a3430,HO2=0x6a4a40;
  const L=p.legs||[[0,0],[0,0],[0,0],[0,0]];
  const leg=(x,l,far)=>{const bot=-1-l[1]-hop,c=far?R[3]:R[1],c2=far?R[3]:R[2];for(let y=-7+by;y<bot;y++){B.p(x+l[0],y,c);B.p(x+l[0]+1,y,c2);}B.p(x+l[0],bot,far?HO:HO2);B.p(x+l[0]+1,bot,HO);};
  const tail=()=>{const sw=p.sw||0,c=V.ear?R[2]:R[2],tf=V.F;
    if(lie){B.p(-15,-5,c);B.p(-16,-4,c);B.p(-16-sw,-3,c);B.r(-17-sw,-2,2,1,tf);B.p(-17-sw,-1,tf);return;}
    if(p.tailUp){B.p(-15,-15+by,c);B.p(-16,-16+by,c);B.p(-16,-17+by,c);B.p(-16+sw,-18+by,c);B.r(-17+sw,-20+by,2,2,tf);return;}
    B.p(-15,-15+by,c);B.p(-16,-14+by,c);B.p(-16,-13+by,c);B.p(-16,-12+by,c);B.p(-16+(sw>0?1:sw<0?-1:0),-11+by,c);B.p(-16+sw,-10+by,c);B.r(-16+sw,-9+by,2,2,tf);B.p(-16+sw,-7+by,tf);};
  if(!lie){leg(-9,L[1],1);leg(4,L[3],1);}
  tail();
  // kropp
  const W=[16,20,22,22,22,22,22,22,22,20,16];
  for(let j=0;j<11;j++){const w=W[j],x0=-14+((22-w)>>1),y=-17+by+j;for(let i=0;i<w;i++){const x=x0+i,nx=(i/(w-1))*2-1,s=(j/10)*2-1-LX*nx*0.3;B.p(x,y,R[s<-0.62?0:s<0.3?1:s<0.78?2:3]);}}
  if(p.br)for(let x=-10;x<=3;x++)B.p(x,-18+by,R[0]);
  // fläckar (bara där kroppen finns)
  V.spots.forEach(q=>{for(let y=Math.floor(q[1]-q[3]);y<=Math.ceil(q[1]+q[3]);y++)for(let x=Math.floor(q[0]-q[2]);x<=Math.ceil(q[0]+q[2]);x++){const nx=(x-q[0])/q[2],ny=(y-q[1])/q[3];if(nx*nx+ny*ny>1.05)continue;
    const yy=y+by,j=yy-(-17+by);if(j<0||j>10)continue;const w=W[j],x0=-14+((22-w)>>1);if(x<x0||x>=x0+w)continue;B.p(x,yy,V.S[j<2?0:j<7?1:j<10?2:3]);}});
  if(lie){
    // vikta ben
    B.r(-12,-3,6,2,R[1]);B.r(-12,-2,6,1,R[2]);B.r(-7,-3,2,2,HO2);B.p(-6,-2,HO);
    B.r(0,-3,7,2,R[1]);B.r(0,-2,7,1,R[2]);B.r(6,-3,2,2,HO2);B.p(7,-2,HO);
    if(p.sleep)koHuvud(B,V,5,-13,p);else{B.r(5,-11,2,2,0xf6d050);B.p(6,-10,0xd8a030);koHuvud(B,V,4,-21+5-1+(p.hy||0),p);}
    return;}
  // juver
  B.r(-9,-7+by,3,2,0xffc8c0);B.p(-9,-5+by,0xf0a0a4);B.p(-7,-5+by,0xf0a0a4);B.p(-7,-6+by,0xf0a0a4);
  leg(-13,L[0],0);leg(1,L[2],0);
  const hd=p.hd||0,hx=3+Math.round(hd*2),hy=-21+by+Math.round(hd*9)+(p.hy||0);
  if(hd>0.3){B.r(4,-15+by,5,7,R[1]);B.r(8,-13+by,2,6,R[2]);}
  else{B.r(6,-11+by,2,2,0xf6d050);B.p(7,-10+by,0xd8a030);B.p(6,-11+by,0xfff0a0);}
  koHuvud(B,V,hx,hy,p);
  if(p.heart!==undefined&&p.heart<11)hjarta(B,hx+5+((p.heart>>2)&1),hy-4-(p.heart>>1),p.heart);
}

/* =====================================================  KATT  ===================================================== */
const KATT_V=[
  {A:0xf8a848,B:0xdc8430,C:0xb4601e,S:0xc8681e,W:0xfff4e0,P:0xfff4e0,p:0xe0cfb4,K:0x3a2218,N:0xf08a9a,T:0xfff4e0,e:0x8e3e16},
  {A:0x5c566e,B:0x443e58,C:0x2e2a42,S:0x443e58,W:0x77708a,P:0x77708a,p:0x5c566e,K:0xffd84a,N:0xd87a90,T:0x5c566e,e:0x16142a}];
function kattPose(a,fi){const p={a:a};
  if(a==='idle'){p.sw=[0,1,1,1,0,0,-1,-1,-1,0,0,0,0,0,0,0][fi];if(fi===6)p.blink=1;if(fi===12||fi===13)p.ear=1;}
  else if(a==='walk'){const ph=fi/8;p.legs=[ben(ph,1),ben(ph+0.5,1),ben(ph+0.5,1),ben(ph,1)];p.by=(fi%4===1)?1:0;p.sw=[0,1,1,0,0,-1,-1,0][fi];}
  else if(a==='sit'){p.sw=[0,0,1,1,1,1,0,0,0,0,0,0,1,1,0,0][fi];if(fi===9)p.blink=1;if(fi===4||fi===5)p.ear=1;if(fi===13)p.hy=1;}
  else if(a==='lie'){p.sw=[0,0,1,1,1,1,0,0,0,0,1,0][fi];if(fi===7)p.blink=1;if(fi===3)p.ear=1;p.br=fi%6>=3?1:0;}
  else if(a==='sleep'){p.br=fi%8>=4?1:0;if(fi===12)p.ear=1;p.sw=(fi===6||fi===7)?1:0;}
  else if(a==='box'){p.br=fi%8>=4?1:0;if(fi===5||fi===14)p.ear=1;if(fi===10||fi===11)p.tw=1;}
  else if(a==='groom'){if(fi<8){p.wash=1+(fi&1);}else if(fi===8||fi===9){p.tongue=1;}else if(fi===10)p.ear=1;else p.wash=1;p.sw=fi>=8?1:0;}
  return p;}
function kattHuvud(B,C,x,y,p,slut){
  B.a(x,y,['A.....A','AAASAAA',slut?'AeAAAeA':'AKAAAKA','AAWNWAA','.BWWWB.'],C);
  B.p(x,y,C.A);B.p(x+6,y,C.B);
  if(p.ear)B.del(x+6,y);
  if(p.blink&&!slut){B.p(x+1,y+2,C.e);B.p(x+5,y+2,C.e);}
  if(p.tongue)B.p(x+3,y+4,0xff6a8a);}
function kattLada(B,tom){const K={L:0xe8b878,M:0xc98e52,m:0xa46a3a,D:0x7c4a2a,d:0x56321e};
  if(tom){B.r(-7,-7,14,1,K.d);B.p(-8,-7,K.M);B.p(7,-7,K.m);}
  B.a(-8,-6,['LLLLLLLLLLLLLLLL','DMMMMMMmMMMMMMMD','DMMMMMMMMMMmMMMD','DddddddddddddddD','DMMMmMMMMMMMMMMD','DmmmmmmmmmmmmmmD'],K);
  B.p(-7,-5,K.L);B.p(6,-5,K.L);B.p(-7,-2,K.L);B.p(6,-2,K.L);}
function ritaKatt(B,vi,p){if(vi===2){kattLada(B,1);return;}
  const C=KATT_V[vi],a=p.a,sw=p.sw||0;
  if(a==='box'){
    B.r(-7,-7,14,1,0x56321e);
    B.a(-7,-9-(p.br?1:0),p.br?['..AASAASA','.AAAAAAAAA','AAAAAAAAAA','AAAAAAAAAA']:['..AASAASA','.AAAAAAAAA','AAAAAAAAAA'],C);
    kattHuvud(B,C,0,-11,p,1);
    kattLada(B,0);
    B.r(1,-6,2,1,C.P);B.r(5,-6,2,1,C.P);B.p(2,-5,C.p);B.p(6,-5,C.p);
    const t=p.tw?1:0;B.p(-7,-6,C.B);B.p(-7-t,-5,C.B);B.p(-7-t,-4,C.T);
    return;}
  if(a==='sit'){
    B.p(-5,-1,C.B);B.p(-6,-1,C.B);B.p(-7,-2,C.B);B.p(-7-(sw?1:0),-3-(sw?0:0),C.T);if(sw)B.p(-8,-4,C.T);
    B.a(-4,-7,['..AAAA.','.AAAAAW','.AASAWW','AAAAAWW','AASAABA','BAAABBA','BBBBPPP'],C);
    B.p(3,-1,C.P);B.p(0,-1,C.p);
    kattHuvud(B,C,-1,-12+(p.hy||0),p,0);
    return;}
  if(a==='lie'||a==='sleep'||a==='groom'){const sl=a==='sleep';
    if(sl){B.p(-9,-2,C.B);B.p(-9,-1,C.B);B.r(-8,-1,3,1,C.B);if(sw)B.p(-10,-2,C.T);else B.p(-9,-3,C.T);}
    else{B.p(-9,-2,C.B);B.p(-10,-2,C.B);B.p(-11,-2-sw,C.B);B.p(-12,-2-sw*2,C.T);}
    if(p.br)B.a(-6,-6,['.AASAASA.'],C);
    B.a(-8,-5,['..AASAASA...','.AAAAAAAAAA.','AAAAAAAAAAA.','BBBBBBBBBBB.','.BBBBBBBBBB.'],C);
    B.r(2,-1,2,1,C.P);B.r(5,-1,2,1,C.P);
    if(sl){kattHuvud(B,C,1,-7,p,1);}
    else if(a==='groom'&&p.wash){const d=p.wash-1;kattHuvud(B,C,1,-8+d,p,1);B.r(6,-4+d,2,2,C.P);B.p(7,-2,C.A);B.p(5,-4+d,0xff6a8a);}
    else kattHuvud(B,C,1,-9,p,0);
    return;}
  // står och går
  const by=p.by||0,L=p.legs||[[0,0],[0,0],[0,0],[0,0]];
  const leg=(x,l,far,w)=>{const bot=-1-l[1];for(let y=-4+by;y<=bot;y++)for(let i=0;i<w;i++)B.p(x+l[0]+i,y,far?C.C:(y===bot?C.P:C.A));if(!far&&w>1)B.p(x+l[0]+1,bot,C.p);};
  B.p(-9,-8+by,C.B);B.p(-9,-9+by,C.B);B.p(-10,-10+by,C.B);B.p(-10+sw,-11+by,C.B);B.p(-10+sw,-12+by,C.T);
  leg(-4,L[1],1,1);leg(4,L[3],1,1);
  B.a(-8,-8+by,['.AASAASAA...','AAAAAAAAAAA.','AAAAAAAAAAA.','BBBBBBBBBBB.','.BBBBBBBBB..'],C);
  leg(-7,L[0],0,2);leg(1,L[2],0,2);
  kattHuvud(B,C,1,-11+by,p,0);
}

/* =====================================================  HUND  ===================================================== */
// husdjuret (1.2, husdjur.js): ca 18 × 13 bildpunkter, vänd åt höger. Två utseenden: brun (gyllene) och svartvit (vallhund).
const HUND_V=[
  {A:0xe8b070,B:0xc8884a,C:0x9c6232,D:0x7c4a2a,W:0xfff0d8,w:0xe6d0b0,E:0x8c5030,e:0x6a3a22,P:0xc8884a,K:0x2a1c1e,N:0x3a2420,R:0xe8604c,r:0xc23e3a,G:0xf6d050,Y:0},
  {A:0x6a6480,B:0x4e4864,C:0x36324a,D:0x2a2638,W:0xfff8ec,w:0xe6dccc,E:0x36324a,e:0x2a2638,P:0xfff8ec,K:0x16142a,N:0x16142a,R:0x5a90dc,r:0x3d6cb8,G:0xf6d050,Y:0xd8945c}];
function hundPose(a,fi){const p={a:a};
  if(a==='idle'){p.sw=[0,1,0,-1][fi&3];if(fi===6)p.blink=1;if(fi===11||fi===12)p.ear=1;if(fi===9||fi===10)p.pant=1;p.br=fi%8>=4?1:0;}
  else if(a==='walk'||a==='bar'){const ph=fi/8;p.legs=[ben(ph,1),ben(ph+0.5,1),ben(ph+0.5,1),ben(ph,1)];p.by=(fi%4===1)?1:0;p.sw=[0,1,1,0,0,-1,-1,0][fi];if(a==='bar')p.ben=1;else p.pant=(fi>>1)&1;}
  else if(a==='tugga'){p.k=[0,1,0,1,1,0,1,0][fi];p.sw=[0,1,0,-1][fi&3];if(fi===5)p.blink=1;}   // ligger och tuggar på ett ben mellan framtassarna
  else if(a==='sit'){p.sw=[1,0,-1,0][fi&3];if(fi===5)p.blink=1;if(fi>=8&&fi<=11)p.pant=1;if(fi===13)p.ear=1;if(fi===14||fi===15)p.tilt=1;}
  else if(a==='lie'){p.sw=(fi===4||fi===5)?1:0;if(fi===8)p.blink=1;if(fi===2)p.ear=1;p.br=fi%6>=3?1:0;}
  else if(a==='sleep'){p.br=fi%8>=4?1:0;if(fi===12)p.ear=1;}
  else if(a==='bark'){p.bark=[0,1,1,0,1,1,0,0][fi];p.ear=p.bark;p.sw=(fi&1)?1:-1;}
  else if(a==='happy'){p.hop=[0,1,2,2,1,0,0,1,2,1,0,0][fi];p.happy=1;p.pant=1;p.sw=(fi&1)?1:-1;}
  else if(a==='dig'){p.k=[0,1,2,1][fi&3];p.sw=(fi&1)?1:-1;p.dig=1;}   // gräver: framdelen nere, tassarna krafsar, jord flyger bakåt
  return p;}
// huvudet vänt åt höger, (x,y) = övre vänstra hörnet (10 × 7): skalle, nos med nos-tipp, hängande öra vid bakkanten
function hundHuvud(B,C,x,y,p,slut){
  B.a(x,y,['..AAAA....','.AAAAAA...','.AAAAAAA..','.AAAAAAWWN','.AAAAAWWWW','..BAAWWWw.','...BBWW...'],C);
  if(C.Y){B.p(x+6,y+1,C.W);B.p(x+6,y+2,C.W);B.p(x+7,y+2,C.W);B.p(x+5,y+2,C.Y);}   // vallhunden: vit bläs, brun prick över ögat
  const ex=x+5,ey=y+3;
  if(slut||p.blink){B.p(ex,ey,C.e);B.p(ex-1,ey,C.e);}
  else if(p.happy){B.p(ex-1,ey,C.K);B.p(ex,ey-1,C.K);B.p(ex+1,ey,C.K);B.p(x+4,y+4,0xff9ab0);}
  else B.p(ex,ey,C.K);
  // örat hänger vid bakkanten och lyfts när hunden skäller eller lystrar
  if(p.ear){B.p(x+2,y-1,C.E);B.p(x+3,y-1,C.E);B.p(x+1,y,C.E);B.p(x+2,y,C.E);B.p(x+1,y+1,C.e);}
  else{B.p(x+1,y+1,C.E);B.p(x+1,y+2,C.E);B.p(x+2,y+2,C.E);B.p(x+1,y+3,C.E);B.p(x+2,y+3,C.E);B.p(x+1,y+4,C.E);B.p(x+2,y+4,C.e);B.p(x+1,y+5,C.e);}
  if(p.bark){B.p(x+8,y+5,C.K);B.p(x+9,y+5,C.K);B.p(x+7,y+6,C.W);B.p(x+8,y+6,C.w);}
  else if(p.pant){B.p(x+7,y+6,0xff6a8a);B.p(x+7,y+7,0xe8506a);}}
function hundSvans(B,C,x,y,sw,ner){
  if(ner){B.p(x,y,C.B);B.p(x-1,y+1,C.B);B.p(x-2,y+1+(sw>0?1:0),C.A);return;}
  B.p(x,y,C.B);B.p(x-1,y-1,C.B);B.p(x-1+(sw<0?-1:0),y-2,C.A);B.p(x-1+sw,y-3,C.Y?C.W:C.A);}
function ritaHund(B,vi,p){const C=HUND_V[vi],a=p.a,sw=p.sw||0,col=(x,y)=>{B.p(x,y,C.R);B.p(x+1,y,C.R);B.p(x+2,y,C.r);B.p(x+1,y+1,C.G);};
  if(a==='sit'){
    hundSvans(B,C,-5,-2,sw,1);
    B.a(-5,-9,['...AAA..','..AAAAWW','.AAAAAWW','AAAAAAWW','AAAAABWW','BAAAABBW','BBBBB.BW','CPPC..PP'],C);
    hundHuvud(B,C,-2,-16+(p.tilt?1:0),p,0);
    col(0,-9);
    return;}
  if(a==='lie'||a==='sleep'){const sl=a==='sleep';
    hundSvans(B,C,-8,-3,sw,1);
    if(p.br)B.a(-5,-6,['AAAAAA'],C);
    B.a(-7,-5,['.AAAAAAAAA..','AAAAAAAAAAA.','BBBBBBBBBBW.','.CBBBBBBBBW.'],C);
    B.r(4,-1,3,1,C.P);B.r(7,-1,3,1,C.P);
    if(sl){hundHuvud(B,C,2,-9,{},1);B.del(11,-3);}
    else{hundHuvud(B,C,1,-11,p,0);col(2,-5);}
    return;}
  if(a==='dig'){hundGraver(B,C,p);return;}
  if(a==='tugga'){const k=p.k||0;   // ligger, benet på framtassarna, huvudet nere och käken går
    hundSvans(B,C,-8,-3,sw,1);
    B.a(-7,-5,['.AAAAAAAAA..','AAAAAAAAAAA.','BBBBBBBBBBW.','.CBBBBBBBBW.'],C);
    B.r(4,-1,3,1,C.P);B.r(8,-1,3,1,C.P);
    hundBen(B,6,-3);
    hundHuvud(B,C,0,-10+k,Object.assign({},p,{pant:0}),0);
    if(k){B.p(12,-5,0xfff4dc);B.p(11,-7,0xeedcb4);}
    return;}
  // står, går, skäller och hoppar
  const hop=p.hop||0,by=(p.by||0)-hop,L=p.legs||[[0,0],[0,0],[0,0],[0,0]];
  const leg=(x,l,far,w)=>{const bot=-1-l[1]-hop;for(let y=-3+by;y<=bot;y++)for(let i=0;i<w;i++)B.p(x+l[0]+i,y,far?C.C:(y===bot?C.P:(i?C.B:C.A)));};
  hundSvans(B,C,-8,-8+by,sw,0);
  leg(-4,L[1],1,1);leg(3,L[3],1,1);
  B.a(-7,-9+by,['..AAAAAAA...','.AAAAAAAAAA.','AAAAAAAAAAAW','BAAAAAAAAAWW','BBBBBBBBBBWW','.CCBBBBBBBW.'],C);
  if(p.br)B.r(-5,-10+by,6,1,C.A);
  leg(-6,L[0],0,2);leg(1,L[2],0,2);
  hundHuvud(B,C,1+(p.dig?1:0),-15+by-(p.bark?1:0)+(p.dig?3:0),p,0);
  col(3,-9+by);
  if(p.ben)hundBen(B,6,-8+by);   // bär ett ben i munnen
}
// ett hundben, 7 × 3 bildpunkter, (x,y) = övre vänstra hörnet
const BENP={a:0xfff4dc,b:0xeedcb4,c:0xcdb088};
function hundBen(B,x,y){B.a(x,y,['ab...ab','abbbbbc','bc...cc'],BENP);}

// grävande hund: bakdelen upp och svansen viftar, bröstet nere, framtassarna krafsar växelvis (k 0 fram, 1 uppe, 2 bak)
// och jordklumpar flyger bakåt mellan bakbenen. En liten jordhög bakom tassarna och ett mörkt hål framför.
function hundGraver(B,C,p){const k=p.k||0,sw=p.sw||0,JO=[0xb98450,0x8f5c40,0x5a3829],off=x=>Math.round((x+7)/11*3)-1;
  const rows=['..AAAAAAA...','.AAAAAAAAAA.','AAAAAAAAAAAW','BAAAAAAAAAWW','BBBBBBBBBBWW','.CCBBBBBBBW.'];
  const ben=(x,top,far,w,dx,dy)=>{const bot=-1-(dy||0);for(let y=top;y<=bot;y++)for(let i=0;i<w;i++)B.p(x+i+(y>=bot-1?dx:0),y,far?C.C:(y===bot?C.P:(i?C.B:C.A)));};
  B.r(3,0,5,1,JO[2]);B.p(4,-1,JO[2]);B.p(5,-1,JO[2]);                                       // hålet
  hundSvans(B,C,-8,-11,sw,0);
  const fr=[[2,0],[1,1],[-1,0]],fa=fr[(k+1)%3];
  ben(-4,-5,1,1,0,0);ben(3,-3,1,1,fa[0],fa[1]);                                             // benen på andra sidan
  rows.forEach((r,j)=>{for(let i=0;i<r.length;i++){const ch=r[i];if(ch!=='.')B.p(-7+i,-9+j+off(-7+i),C[ch]);}});
  ben(-6,-5,0,2,0,0);const n=fr[k];ben(1,-3,0,2,n[0],n[1]);                                  // bakben raka, framtassen krafsar
  hundHuvud(B,C,3,-8,p,0);
  B.r(-2,-1,3,1,JO[1]);B.p(-1,-2,JO[0]);                                                     // jordhögen bakom tassarna
  const KL=[0x74482c,0x52301e];[[[-9,-3],[-6,-6],[-3,-2]],[[-10,-8],[-8,-4],[-5,-3]],[[-11,-12],[-10,-6],[-7,-2]]][k].forEach(([x,y],i)=>{B.p(x,y,KL[0]);B.p(x+1,y,KL[1]);B.p(x,y+1,KL[1]);if(i===0)B.p(x+1,y+1,KL[0]);});
}

/* ===================================================  KATTUNGE  =================================================== */
const UNGE_V=[
  {A:0xc4c8d8,B:0x9a9eb4,S:0x6a6e86,W:0xf4f6fa,P:0xf4f6fa,K:0x2a3a5a,N:0xf08a9a,T:0xc4c8d8,E:0xc4c8d8,e:0x6a6e86},
  {A:0xfff8ec,B:0xe6d8c4,S:0xf0943a,W:0xffffff,P:0xffffff,K:0x3a2218,N:0xf08a9a,T:0xf0943a,E:0xf0943a,e:0xb09880},
  {A:0x544e68,B:0x3a3650,S:0x544e68,W:0x6c6680,P:0xffffff,K:0xffd84a,N:0xd87a90,T:0xffffff,E:0x544e68,e:0x16142a}];
function kattungePose(a,fi){const p={pose:0};
  if(a==='idle'){if(fi===5)p.cl=1;if(fi>=9&&fi<=12)p.tw=(fi&1)?1:0;if(fi===14)p.hy=1;if(fi===2)p.ear=1;}
  else if(a==='walk'){p.pose=1+(fi&1);p.dy=(fi===1||fi===3)?0:0;p.tw=fi>>1;}
  else if(a==='pounce'){p.pose=[3,3,3,4,4,4,4,4,1,0][fi];p.dy=[0,0,0,2,4,4,2,0,0,0][fi];p.wig=fi<3?(fi&1):0;}
  else if(a==='play'){p.pose=5;p.alt=fi&1;if(fi>=6){p.pose=4;p.dy=fi===7?1:0;}}
  else if(a==='sleep'){p.pose=6;p.cl=1;p.br=fi%6>=3?1:0;if(fi===8)p.ear=1;}
  return p;}
function ritaKattunge(B,k,p){const C=UNGE_V[k],dy=-(p.dy||0),tw=p.tw?1:0;
  const head=(x,y,cl)=>{B.a(x,y,['E...A','ASAAA',cl?'AeAeA':'AKAKA','AWNWA'],C);if(p.ear)B.del(x+4,y);};
  const P=p.pose;
  if(P===0){B.p(-4,-3,C.B);B.p(-4-tw,-4,C.B);B.p(-4-tw,-5,C.T);
    B.a(-3,-4,['.AAA...','AASAAA.','ABBAPA.','BBBBPP.'],C);head(-1,-7+(p.hy||0),p.cl);}
  else if(P===1||P===2){B.p(-5,-5+dy,C.B);B.p(-5-tw,-6+dy,C.T);
    B.a(-5,-4+dy,['.AASAA...','AAAAAAA..','.BBBBBB..'],C);
    if(P===1){B.p(-4,-1,C.P);B.p(-2,-1,C.B);B.p(0,-1,C.P);B.p(2,-1,C.B);}else{B.p(-3,-1,C.B);B.p(-1,-1,C.P);B.p(1,-1,C.B);B.p(3,-1,C.P);}
    head(0,-6+dy,p.cl);}
  else if(P===3){const w=p.wig?1:0;B.p(-4+w,-6,C.B);B.p(-4+w,-7,C.T);
    B.a(-5,-5,['.AAA.....','AASAAA...','AAAAAAA..','BBBBBBB..','P.....PP.'].map((s,i)=>i===0&&w?'..AAA....':s),C);head(1,-4,0);}
  else if(P===4){B.p(-6,-5+dy,C.B);B.p(-7,-6+dy,C.T);
    B.a(-5,-4+dy,['AASAAAA..','AAAAAAA..','P.BBBB.PP'],C);head(1,-6+dy,0);}
  else if(P===5){const al=p.alt?1:0;
    B.p(-5,-1,C.T);B.p(-4,-1,C.B);
    B.a(-4,-3,['AWWWWA...','BAAAAAA..','.BBBBB...'],C);
    B.p(-3,-4-al,C.P);B.p(-3,-4,C.A);B.p(-1,-5+al,C.P);B.p(-1,-4,C.A);B.p(1,-4-al,C.P);if(al)B.p(1,-4,C.A);
    head(1,-5,p.cl);}
  else{if(p.br)B.a(-3,-4,['AASAA'],C);
    B.a(-5,-3,['.AASAAA..','AAAAAAA..','BBBBBBB..'],C);B.p(-5,-1,C.T);head(0,-4,1);}
}

/* =====================================================  ANKA  ===================================================== */
function ankaPose(a,fi){const p={pose:0};
  if(a==='idle'){p.land=1;if(fi===4)p.blink=1;if(fi>=8&&fi<=11)p.tail=(fi&1)?1:0;if(fi===13||fi===14)p.hd=1;}
  else if(a==='walk'){p.land=1;p.l=fi;p.bob=fi&1;p.tail=fi===1?1:0;}
  else if(a==='swim'){p.rip=fi&1;p.bob=(fi%4>=2)?1:0;if(fi===5||fi===7)p.tail=1;if(fi===2)p.blink=1;}
  else if(a==='dip'){p.pose=[0,1,2,2,2,2,1,0,0,0][fi];p.alt=fi&1;p.rip=fi&1;if(fi===7||fi===8)p.drops=fi-6;if(fi===8)p.tail=1;}
  else if(a==='preen'){p.land=1;p.preen=[1,1,2,2,1,2,2,1,1,0,0,0][fi];if(fi===10)p.blink=1;if(fi>=9)p.tail=fi&1;}   // putsar fjädrarna
  else if(a==='flap'){p.land=1;p.flap=(fi&1)?2:1;p.hop=[0,1,2,2,1,0,0,0][fi];p.tail=1;}                          // glad: flaxar och hoppar
  return p;}
function ritaAnka(B,vi,p){const pal={W:0xfffcf4,S:0xe4d8c8,s:0xcfc2b4,T:0xfffcf4,K:INK,O:0xf6a830,o:0xd07a20,e:0xb0a090},Y=0xf08a28,Y2=0xc8621f,RP=[0xbce0f4,0xe4f4ff];
  const hop=p.hop||0,land=p.land,dy=land?-(p.bob||0)-hop:2+(p.bob||0),rip=p.rip?1:0;
  const vatten=()=>{for(let x=-7;x<=6;x++)if((x+rip)&1)B.ov(x,-1,RP[(x+rip)&2?0:1]);B.ov(-8-rip,-1,RP[1]);B.ov(7+rip,-1,RP[1]);for(let x=-9;x<=9;x++){B.del(x,0);B.del(x,1);B.del(x,2);}};
  if(p.pose===2){ // stjärten i vädret
    const al=p.alt?1:0;B.p(-4,-3-al,Y);B.p(-5,-4-al,Y);B.p(3,-3-(1-al),Y);B.p(4,-4-(1-al),Y2);
    B.a(-3,-7,['...W...','..WWW..','.WWWWW.','.WWSSW.','WWSSSSW','WSSSSSS'],pal);
    for(let x=-9;x<=9;x++){B.del(x,0);B.del(x,1);}
    for(let x=-5;x<=5;x++)if((x+al)%3)B.ov(x,-1,RP[x&1]);B.ov(-6-al,-2,RP[1]);B.ov(6+al,-2,RP[1]);
    return;}
  if(land){const l=p.l===undefined?-1:p.l,a1=l===1?1:0,a2=l===3?1:0,d1=l===0?1:l===2?-1:0;
    B.p(-2+d1,-2-hop,Y);B.p(-2+d1,-1-a1-hop,Y);B.p(-1+d1,-1-a1-hop,Y);B.p(1-d1,-2-hop,Y2);B.p(1-d1,-1-a2-hop,Y);B.p(2-d1,-1-a2-hop,Y2);}
  const tu=p.tail?1:0;
  if(p.pose===1){B.a(-6,-7+dy,['T...........','TWWWWWWW....','WWWWWWWWWWW.','.WsssWWWWeWO','..SSSSSSSWW.'],pal);B.p(-6,-8+dy,tu?pal.T:undefined);}
  else if(p.preen){ // huvudet vänt bakåt, näbben i vingen
    B.a(-6,-7+dy,['T...........','TWWWWWWWW...','WWWWWWWWWW..','.WsssWWWSW..','..SSSSSSS...'],pal);
    if(tu){B.p(-6,-8+dy,pal.T);B.p(-7,-8+dy,pal.S);}
    B.r(0,-8+dy,2,1,pal.W);B.p(1,-9+dy,pal.W);
    const py=p.preen===2?-9:-10;B.a(-2,py+dy,['..WW.','.WWWW','OOWKW','..WWW'],pal);B.p(-2,py+3+dy,pal.o);
    if(p.preen===2){B.del(-2,py+2+dy);B.p(-1,py+3+dy,pal.o);B.p(-4,-6+dy,pal.S);}
    if(p.blink)B.p(1,py+2+dy,pal.e);}
  else{const hd=p.hd?-1:0;
    B.a(-6,-7+dy,['T...........','TWWWWWWWW...','WWWWWWWWWW..','.WsssWWWSW..','..SSSSSSS...'],pal);
    if(tu){B.p(-6,-8+dy,pal.T);B.p(-7,-8+dy,pal.S);}
    B.r(0,-8+dy,2,1,pal.W);
    B.a(hd,-11+dy,['.WW..','WWWW.','WKWOO','WWW..'],pal);B.p(hd+4,-8+dy,pal.o);B.p(hd+3,-8+dy,pal.o);
    if(p.blink)B.p(hd+1,-9+dy,pal.e);
    if(p.flap){B.p(hd+3,-9+dy,pal.o);B.p(hd+4,-9+dy,pal.O);}}  // öppen näbb: kvack!
  if(p.flap===1)B.a(-5,-11+dy,['W....','WW...','SWW..','.SWWW'],pal);
  else if(p.flap===2)B.a(-7,-5+dy,['SWWWW','WWWS.','W....'],pal);
  if(p.drops){const d=p.drops;[[5,-12],[7,-10],[-1,-12]].forEach((q,i)=>B.ov(q[0]+(d>1?(i&1?1:-1):0),q[1]+dy+(d>1?2:0),RP[1]));}
  if(!land)vatten();
}

/* ======================================================  FÅR  ===================================================== */
const FAR_V=[
  {W:[0xffffff,0xf6eee0,0xe0d4c0,0xc4b4a0],F:[0x5a5266,0x403a4e,0x2a2638],rx:8.5,ry:5},
  {W:[0x8a849c,0x6c6680,0x524c66,0x3a3650],F:[0x3a3446,0x2a2436,0x1a1626],rx:8.5,ry:5},
  {W:[0xfff0e0,0xf4dcc6,0xe0c2a6,0xc4a084],F:[0x5a5266,0x403a4e,0x2a2638],rx:7.5,ry:4,klippt:1}];
function farPose(a,fi){const p={};
  if(a==='idle'){if(fi===4||fi===5)p.eR=1;if(fi===10||fi===21)p.blink=1;if(fi>=14)p.chew=fi%4<2?0:1;if(fi===17||fi===18)p.hy=1;p.br=fi%12>=6?1:0;}
  else if(a==='walk'){const ph=fi/8;p.legs=[ben(ph,1),ben(ph+0.5,1),ben(ph+0.5,1),ben(ph,1)];p.by=(fi%4===1)?1:0;}
  else if(a==='eat'){p.hd=[0.4,0.8,1,1,1,1,1,1,1,1,1,0.7,0.3,0,0,0][fi];p.chew=fi&1;if(fi>=3&&fi<=11)p.grass=1;if(fi===6)p.eR=1;if(fi===14)p.blink=1;}
  else if(a==='sleep'){p.lie=1;p.sleep=1;p.br=fi%8>=4?1:0;if(fi===11)p.eR=1;}
  else if(a==='happy'){p.hop=[0,1,2,1,0,0,0,1,2,1,0,0][fi];p.happy=1;p.heart=fi;}
  else if(a==='shake'){p.sk=[1,-1,1,-1,1,-1,0,0][fi];p.blink=fi<6?1:0;p.tuss=fi>=1&&fi<=6?fi:0;}   // skakar ullen
  return p;}
function ritaFar(B,vi,p){const V=FAR_V[vi],W=V.W,F=V.F,lie=p.lie,hop=p.hop||0,by=(p.by||0)-hop+(lie?3:0),L=p.legs||[[0,0],[0,0],[0,0],[0,0]],sk=p.sk||0;
  const leg=(x,l,far,w)=>{const bot=-1-l[1]-hop;for(let y=-5+by;y<=bot;y++)for(let i=0;i<w;i++)B.p(x+l[0]+i,y,y===bot?F[2]:far?F[2]:(i?F[1]:F[0]));};
  if(!lie){leg(-5,L[1],1,1);leg(5,L[3],1,1);}
  const cy=-9+by+(V.klippt?0.5:0);
  // svans
  B.p(-11+(V.klippt?1:0)+sk,cy,W[1]);B.p(-11+(V.klippt?1:0)+sk,cy+1,W[2]);
  B.blob(-2+sk,cy,V.rx,V.ry,W);
  if(!V.klippt){[-8,-5,-2,1,4].forEach((x,i)=>{B.r(x+sk,cy-V.ry-1+((i===0||i===4)?1:0),2,1,W[0]);});[-9,-6,-3,0,3].forEach((x,i)=>{B.r(x+1+sk,cy+V.ry+((i===0||i===4)?-1:0),2,1,W[3]);});
    if(p.br)B.r(-5,cy-V.ry-1,6,1,W[0]);
    [[-7,-1],[-3,1],[1,-2],[-5,-3],[3,1],[-1,-1],[-9,1]].forEach(q=>{B.p(q[0]+sk,cy+q[1],W[2]);B.p(q[0]+1+sk,cy+q[1]+1,W[2]);});}
  else{[[-6,0],[-2,-1],[2,1]].forEach(q=>B.p(q[0]+sk,cy+q[1],W[2]));}
  if(p.tuss){const k=p.tuss;[[-12,-5],[7,-6],[-6,-8],[-13,1]].forEach((q,i)=>{if(i>k-1||(V.klippt&&i>1))return;B.p(q[0]-(i&1?-1:1)*(k>>1),cy+q[1]-(k>>1),W[0]);B.p(q[0]+1-(i&1?-1:1)*(k>>1),cy+q[1]-(k>>1),W[1]);});}
  if(lie){B.r(-9,-2,4,1,F[1]);B.p(-6,-2,F[2]);B.r(1,-2,4,1,F[1]);B.p(4,-2,F[2]);}
  else{leg(-8,L[0],0,2);leg(2,L[2],0,2);}
  const hd=p.hd||0,hx=5+Math.round(hd)+sk,hy=-14+by+Math.round(hd*7)+(p.hy||0)+(p.sleep?4:0);
  const pal={W:W[0],w:W[1],F:F[0],f:F[1],g:F[2],K:0xfff8ec,N:ROSA,e:0xf0a0a4};
  if(hd>0.3)B.r(3,-11+by,4,5,W[1]);
  B.a(hx,hy,[V.klippt?'......':'.WWw..','.FFFF.','.FFFFf','.FFFFf','.fFFFN','..fff.'],pal);
  // öra och öga
  const ed=p.eR?1:0;B.p(hx,hy+1+ed,pal.f);B.p(hx-1,hy+1+ed,pal.f);B.p(hx-1,hy+2+ed,pal.e);
  if(p.sleep||p.blink){B.p(hx+3,hy+3,pal.g);}else if(p.happy){B.p(hx+3,hy+2,pal.g);B.p(hx+2,hy+3,pal.g);B.p(hx+4,hy+3,pal.g);}else{B.p(hx+3,hy+2,pal.K);B.p(hx+3,hy+3,INK);}
  if(p.chew)B.p(hx+3,hy+6,pal.f);
  if(p.grass){B.p(hx+5,hy+5,0x67a63e);B.p(hx+4,hy+6,0x86c04a);B.p(hx+1,hy+6,0x67a63e);}
  if(p.heart!==undefined&&p.heart<11)hjarta(B,hx+3+((p.heart>>2)&1),hy-4-(p.heart>>1),p.heart);
}

/* =====================================================  SPARV  ==================================================== */
function sparvPose(a,fi){const p={pose:0};
  if(a==='idle'){if(fi>=6&&fi<=9)p.hd=1;if(fi===3||fi===13)p.blink=1;if(fi===11||fi===12)p.tail=1;}
  else if(a==='hop'){p.dy=[0,1,2,1][fi];p.air=(fi===1||fi===2)?1:0;p.tail=fi===1?1:0;}
  else if(a==='fly'){p.wing=[1,2,3,2][fi];p.dy=[0,1,0,0][fi];p.air=1;}
  else if(a==='peck'){p.pk=[0,1,0,1,1,0][fi];if(fi===5)p.blink=1;p.tail=p.pk;}
  return p;}
function ritaSparv(B,vi,p){const pal={B:0x8e4c28,b:0x6a3a22,M:0xb87a48,W:0xf4ecdc,w:0xd4c8b8,T:0x553026,K:INK,o:0xf0a830,e:0x553026},dy=-(p.dy||0),tl=p.tail?-1:0;
  if(!p.air){B.p(0,-1,0xc8821f);B.p(2,-1,0xc8821f);}else if(!p.wing){B.p(1,-1+dy,0xa86a1a);}
  B.p(-4,-4+dy+tl,pal.T);B.p(-3,-4+dy+tl,pal.T);if(!tl)B.p(-4,-3+dy,pal.T);
  if(p.pk){B.a(-3,-5+dy,['.MMM...','.bMMBBB.','..bWKWB','...WWWBo'].map(s=>s.slice(0,8)),pal);B.p(4,-1,pal.o);}
  else{const hd=p.hd?1:0;
    B.a(-3,-4+dy,['.MMM....','.bMMWW..','..bWWW..'],pal);
    B.a(0,-6+dy,['BBB.','KWBo','WWM.'].map(s=>hd?s.replace('KWBo','BKWo'):s),pal);
    B.p(-1,-5+dy,pal.M);
    if(p.blink)B.p(hd?1:0,-5+dy,pal.e);}
  if(p.wing===1){B.a(-3,-8+dy,['b...','bb..','.bM.','.bMM'],pal);}
  else if(p.wing===2){B.a(-5,-5+dy,['bbbM'],pal);B.p(-5,-4+dy,pal.T);}
  else if(p.wing===3){B.a(-3,-3+dy,['bMM.','bb..','b...'],pal);}
}

/* =====================================================  GRODA  ==================================================== */
function grodaPose(a,fi){const p={};
  if(a==='idle'){p.th=(fi%8>=5)?1:0;if(fi===3)p.blink=1;}
  else if(a==='hop'){p.dy=[0,2,4,4,2,0][fi];p.sq=(fi===0||fi===5)?1:0;p.ext=(fi>=1&&fi<=4)?1:0;}
  else if(a==='swim'){p.swim=1;p.kick=[0,1,2,2,1,0,0,0][fi];p.rip=fi&1;if(fi===6)p.blink=1;}
  else if(a==='croak'){p.th=[1,2,3,3,2,3,3,1][fi];if(fi===0)p.blink=1;}
  return p;}
function ritaGroda(B,vi,p){const pal={H:0xc8ec78,G:0x86c04a,g:0x5a9a3a,d:0x386c2e,L:0x67a63e,W:0xf0f6c0,w:0xd4dc98,K:INK,m:0x386c2e,y:0xf6d050},RP=[0xbce0f4,0xe4f4ff];
  const ogon=(y)=>{if(p.blink){B.p(-3,y,pal.d);B.p(3,y,pal.d);}};
  if(p.swim){const k=p.kick,D=0x3a8a7a;
    if(k===1){B.p(-5,0,D);B.p(5,0,D);}else if(k===2){B.p(-5,0,D);B.p(-6,1,D);B.p(5,0,D);B.p(6,1,D);}
    B.a(-4,-5,['.HG...HG.','HKGHHHGKG','GGGGGGGGG','gmmmmmmmg'],pal);ogon(-4);
    const r=p.rip?1:0;for(let x=-5;x<=5;x++)if((x+r)&1)B.ov(x,-1,RP[(x&2)?0:1]);else B.del(x,-1);B.ov(-6-r,-1,RP[1]);B.ov(6+r,-1,RP[1]);
    return;}
  const dy=-(p.dy||0),sq=p.sq?1:0,th=p.th||0;
  if(p.ext){B.a(-4,-8+dy,['.HG...HG.','HKGHHHGKG','GGGGGGGGG','gmmmmmmmg','.gWWWWWg.','.L.....L.','.L.....L.','LL.....LL'],pal);ogon(-7+dy);return;}
  if(sq){B.a(-5,-6,['..HG...HG..','.HKGHHHGKG.','LGGGGGGGGGL','LgmmmmmmmgL','LLgWWWWWgLL','LL.L...L.LL'],pal);return;}
  B.a(-4,-7,['.HG...HG.','HKGHHHGKG','GGGGGGGGG','gmmmmmmmg','LgWWWWWgL','LLgwwwgLL','L.L...L.L'],pal);
  ogon(-6);
  if(th===1){B.r(-2,-3,5,1,0xffffff);}
  else if(th===2){B.r(-3,-3,7,2,pal.W);B.r(-2,-3,3,1,0xffffff);B.r(-2,-1,5,1,pal.w);}
  else if(th===3){B.r(-4,-3,9,2,pal.W);B.r(-3,-4,7,1,pal.W);B.r(-3,-3,3,1,0xffffff);B.r(-3,-1,7,1,pal.w);B.p(-5,-2,pal.W);B.p(5,-2,pal.w);}
}

/* ====================================================  REGISTER  ================================================== */
// w, h, ox, oy i bildpunkter (bufferten); sk = skuggans halva bredd i spelpixlar
const TYP={
  hona:{w:20,h:18,ox:9,oy:15,v:['brunvit','vit'],pose:honaPose,rita:ritaHona,sk:10,
    anim:{idle:[24,8],walk:[8,10],peck:[8,10],sit:[16,6],flap:[8,12],sleep:[16,4]}},
  kyckling:{w:12,h:10,ox:5,oy:8,v:['gul'],pose:kycklingPose,rita:ritaKyckling,sk:6,
    anim:{idle:[16,8],walk:[4,10],peck:[6,10],sleep:[12,4]}},
  ko:{w:38,h:32,ox:20,oy:29,v:['brun','svartvit'],pose:koPose,rita:ritaKo,sk:26,
    anim:{idle:[24,8],walk:[8,8],eat:[16,8],lie:[16,6],sleep:[16,4],happy:[12,10],butt:[8,8]}},
  katt:{w:28,h:18,ox:14,oy:16,v:['ginger','svart'],pose:kattPose,rita:ritaKatt,sk:14,
    anim:{idle:[16,6],walk:[8,10],sit:[16,6],lie:[12,6],sleep:[16,4],box:[16,4],groom:[12,6]}},
  hund:{w:24,h:20,ox:11,oy:19,v:['brun','svartvit'],pose:hundPose,rita:ritaHund,sk:12,
    anim:{idle:[16,6],walk:[8,10],sit:[16,6],lie:[12,6],sleep:[16,4],bark:[8,10],happy:[12,10],dig:[8,12],bar:[8,10],tugga:[8,6]}},
  kattunge:{w:18,h:15,ox:9,oy:13,v:['gra','flackig','svart'],pose:kattungePose,rita:ritaKattunge,sk:8,
    anim:{idle:[16,6],walk:[4,8],pounce:[10,12],play:[8,8],sleep:[12,4]}},
  groda:{w:16,h:17,ox:7,oy:14,v:['gron'],pose:grodaPose,rita:ritaGroda,sk:8,
    anim:{idle:[16,6],hop:[6,10],swim:[8,6],croak:[8,8]}},
  anka:{w:22,h:18,ox:10,oy:15,v:['vit'],pose:ankaPose,rita:ritaAnka,sk:10,
    anim:{idle:[16,6],walk:[4,8],swim:[8,6],dip:[10,8],preen:[12,6],flap:[8,12]}},
  sparv:{w:14,h:14,ox:6,oy:12,v:['brun'],pose:sparvPose,rita:ritaSparv,sk:6,
    anim:{idle:[16,6],hop:[4,10],fly:[4,12],peck:[6,10]}},
  far:{w:28,h:26,ox:14,oy:23,v:['vit','svart','klippt'],pose:farPose,rita:ritaFar,sk:16,
    anim:{idle:[24,8],walk:[8,8],eat:[16,8],sleep:[16,4],happy:[12,10],shake:[8,12]}}
};
const ALIAS={'grå':'gra','grå tigrerad':'gra','vit med fläckar':'flackig','fläckig':'flackig','svart vita tassar':'svart','grön':'gron','brun-vit':'brunvit','svart-vit':'svartvit','orange':'ginger','röd':'ginger'};
// ungefärlig storlek i spelpixlar
const ANIM={},VARIANTER={},MATT={hona:{w:24,h:22},kyckling:{w:14,h:12},ko:{w:58,h:42},katt:{w:34,h:24},hund:{w:40,h:32},kattunge:{w:20,h:14},groda:{w:18,h:14},anka:{w:24,h:22},sparv:{w:16,h:12},far:{w:42,h:30}};
Object.keys(TYP).forEach(k=>{ANIM[k]={};Object.keys(TYP[k].anim).forEach(a=>{ANIM[k][a]={frames:TYP[k].anim[a][0],fps:TYP[k].anim[a][1]};});VARIANTER[k]=TYP[k].v.slice();});
function varIdx(T,v){if(typeof v==='number')return (v>=0&&v<T.v.length)?(v|0):-1;if(v==null||v==='')return 0;let s=String(v).toLowerCase();if(ALIAS[s])s=ALIAS[s];return T.v.indexOf(s);}
const FRAMES={},BILD={};
function bild(typ,vi,a,fi,m,s){
  const k=typ+'|'+vi+'|'+a+'|'+fi+'|'+m+'|'+s;let f=FRAMES[k];if(f)return f;
  const T=TYP[typ],p=(typ==='katt'&&vi===2)?{a:'box',tom:1}:T.pose(a,fi);p.a=a;const pk=typ+'|'+vi+'|'+m+'|'+s+'|'+JSON.stringify(p);f=BILD[pk];
  if(!f){const B=Buf(T.w,T.h,T.ox,T.oy);LX=m?1:-1;
    try{T.rita(B,vi,p);}finally{LX=-1;}
    kontur(B);const ox=m?T.w-1-T.ox:T.ox;f=BILD[pk]={c:tillCanvas(B,m,s),ax:s===2?ox*2+1:ox,ay:T.oy*s};}
  return FRAMES[k]=f;}
function hitta(typ,variant,anim,dir,fi,s){const T=TYP[typ];if(!T||!T.anim[anim])return null;const m=(dir===2||dir===1)?1:0;s=s===1?1:2;
  if(typ==='katt'&&variant==='tom')return anim==='box'?bild(typ,2,anim,0,m,s):null;   // bara den tomma lådan
  const vi=varIdx(T,variant);if(vi<0)return null;const n=T.anim[anim][0];fi=(((fi|0)%n)+n)%n;return bild(typ,vi,anim,fi,m,s);}
/* fötternas mitt på (x,y). dir: 3 = höger, 2 = vänster, 0 (ner) ritas som höger, 1 (upp) som vänster.
   swim/dip: (x,y) är vattenlinjen. fly: (x,y) är punkten under fågeln. Hopp (hop, pounce, flap, happy) lyfter själva i bilden.
   Returnerar false om typ, variant eller animation saknas (då ritas inget). katt + variant 'tom' + anim 'box' = bara den tomma lådan. */
function rita(g,typ,variant,anim,dir,fi,x,y){const f=hitta(typ,variant,anim,dir,fi,2);if(!f)return false;g.drawImage(f.c,Math.round(x)-f.ax,Math.round(y)-f.ay);return true;}
// mjuk markskugga i samma grova pixlar (rita den före djuret). Ingen skugga i vatten.
function skugga(g,typ,anim,x,y){const T=TYP[typ];if(!T||anim==='swim'||anim==='dip')return;let rx=T.sk;if(typ==='katt'&&(anim==='lie'||anim==='sleep'||anim==='groom'||anim==='box'))rx=18;if(typ==='ko'&&(anim==='lie'||anim==='sleep'))rx=30;if(typ==='far'&&anim==='sleep')rx=20;if(typ==='hund'&&(anim==='lie'||anim==='sleep'||anim==='tugga'))rx=16;
  x=Math.round(x);y=Math.round(y);g.fillStyle='rgba(30,26,20,.26)';g.fillRect(x-rx+2,y-4,rx*2-4,2);g.fillRect(x-rx,y-2,rx*2,2);g.fillRect(x-rx+2,y,rx*2-4,2);}
// rita alla bildrutor i förväg (t.ex. på laddskärmen) så att inget hackar första gången ett djur visas
function varm(typ){(typ?[typ]:Object.keys(TYP)).forEach(t=>{const T=TYP[t];if(!T)return;T.v.forEach((v,vi)=>Object.keys(T.anim).forEach(a=>{for(let fi=0;fi<T.anim[a][0];fi++){bild(t,vi,a,fi,0,2);bild(t,vi,a,fi,1,2);}}));});}
// bild: en färdig bildruta som canvas (till ikoner i menyer): {c, ax, ay} i spelpixlar.
// liten: samma bildruta i bildpunkter (1 bildpunkt = 1 pixel), till arken i src/ark/djurark.js.
window.DJUR={ANIM:ANIM,VARIANTER:VARIANTER,MATT:MATT,TYPER:Object.keys(TYP),rita:rita,skugga:skugga,varm:varm,
  bild:(typ,variant,anim,dir,fi)=>hitta(typ,variant,anim,dir,fi,2),liten:(typ,variant,anim,dir,fi)=>hitta(typ,variant,anim,dir,fi,1)};
})();
