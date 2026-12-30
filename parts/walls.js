// Dead Ages — wall & gate art for all four eras.
//   PART_WALLS.wall(S,era,mask)   1x1 tile, isoSprite(1,1,maxZ[era])
//   PART_WALLS.gate(S,era,alongV) 1x1 tile, isoSprite(1,1,maxZ[era]+8)
// mask bits: 1 = wall at -v, 2 = +u, 4 = +v, 8 = -u.
// Faces are rasterised pixel-exact (no anti-aliasing) with FACE-ALIGNED textures: courses and seams
// follow the iso slope of the wall and repeat every 12px along the wall, so neighbouring tiles join
// into one continuous wall with no visible seam.
var PART_WALLS=(function(){
  // ---------------------------------------------------------------- face rasteriser
  // face = O + p*E1 + q*E2 (p,q in [0,1)), all in (u,v,z). tex(p,q,X,Y) -> ink?  edges: 4 flags
  function rface(S,O,E1,E2,tex,edges){
    const x=S.x,P=S.P,o=P(O[0],O[1],O[2]);
    const a=P(O[0]+E1[0],O[1]+E1[1],O[2]+E1[2]),b=P(O[0]+E2[0],O[1]+E2[1],O[2]+E2[2]);
    const ax=a[0]-o[0],ay=a[1]-o[1],bx=b[0]-o[0],by=b[1]-o[1],det=ax*by-ay*bx;
    const C=[o,a,[a[0]+bx,a[1]+by],b];
    if(Math.abs(det)>1e-6){
      const X0=Math.floor(Math.min(...C.map(c=>c[0]))),X1=Math.ceil(Math.max(...C.map(c=>c[0])));
      const Y0=Math.floor(Math.min(...C.map(c=>c[1]))),Y1=Math.ceil(Math.max(...C.map(c=>c[1])));
      for(let Y=Y0;Y<=Y1;Y++)for(let X=X0;X<=X1;X++){
        const dx=X+0.5-o[0],dy=Y+0.5-o[1],p=(dx*by-dy*bx)/det,q=(ax*dy-ay*dx)/det;
        if(p<-1e-7||p>=1-1e-7||q<-1e-7||q>=1-1e-7)continue;
        const ink=tex(p,q,X,Y);if(ink===null)continue;      // null = leave transparent
        x.fillStyle=ink?'#fff':'#000';x.fillRect(X,Y,1,1);
      }
    }
    x.fillStyle='#fff';
    for(let i=0;i<4;i++){if(edges&&!edges[i])continue;const s=C[i],e=C[(i+1)%4];L(s[0],s[1],e[0],e[1],x)}
  }
  // textures. A texture spec is: 'paper' | 'ink' | a PATC name (screen aligned) | fn(s,t) where
  // s = position along the face in px (12 per tile) and t = height in px (or across, for tops)
  const PD={};
  const KEEP=f=>(f.keep=true,f);       // texture carries shape: never simplify it away
  function patBit(name,X,Y){let d=PD[name];if(!d){const c=PATC[name];d=PD[name]=c.getContext('2d').getImageData(0,0,c.width,c.height)}
    const w=d.width,i=(((Y%w)+w)%w)*w+(((X%w)+w)%w);return d.data[i*4]>127}
  function T(spec,s0,s1,t0,t1,k){
    if(spec==='paper'||!spec)return()=>false;
    if(spec==='ink')return()=>true;
    if(typeof spec==='string')return(p,q,X,Y)=>patBit(spec,X,Y);
    if(k<0.75&&!spec.keep){        // tiny icons: textures collapse to plain paper or plain ink
      let n=0;for(let i=0;i<12;i++)for(let j=0;j<12;j++)if(spec(i,j,1))n++;const ink=n>72;return()=>ink;
    }
    return(p,q)=>spec(s0+p*(s1-s0),t0+q*(t1-t0),k);
  }
  // map (along, cross, z) -> (u,v,z)
  const M=(ax,a,c,z)=>ax==='u'?[a,c,z]:[c,a,z];
  // box in mapped space. st = {top, lit, dark}. Draws top, front (+c) and end (+a) faces.
  // o.j0 / o.j1: wall continues past the a0 / a1 end -> no ink seam on top & front there
  function mbox(S,ax,a0,a1,c0,c1,z0,z1,st,o={}){
    const lit=ax==='u',fr=lit?st.lit:st.dark,en=lit?st.dark:st.lit,k=S.k;
    const d=(A,B)=>[B[0]-A[0],B[1]-A[1],B[2]-A[2]];
    const O=M(ax,a0,c0,z1);
    rface(S,O,d(O,M(ax,a1,c0,z1)),d(O,M(ax,a0,c1,z1)),T(st.top,a0*12,a1*12,c0*12,c1*12,k),[true,!o.j1,true,!o.j0]);
    const F=M(ax,a0,c1,z0);
    rface(S,F,d(F,M(ax,a1,c1,z0)),[0,0,z1-z0],T(fr,a0*12,a1*12,z0,z1,k),[true,!o.j1,true,!o.j0]);
    const E=M(ax,a1,c0,z0);
    rface(S,E,d(E,M(ax,a1,c1,z0)),[0,0,z1-z0],T(en,c0*12,c1*12,z0,z1,k),[true,true,true,true]);   // end cap: a neighbour covers it when the wall continues
  }
  // plain box (both axes treated as 'u': left face lit, right face dark)
  const sbox=(S,u0,v0,u1,v1,z0,z1,st)=>mbox(S,'u',u0,u1,v0,v1,z0,z1,st);
  // box for gates in mapped space, outlined all round
  const gbox=(S,ax,a0,a1,c0,c1,z0,z1,st)=>mbox(S,ax,a0,a1,c0,c1,z0,z1,st);
  // flat rectangle on the front plane c (for doorways)
  function gface(S,ax,a0,a1,c,z0,z1,spec,edges){
    const O=M(ax,a0,c,z0),A=M(ax,a1,c,z0);
    rface(S,O,[A[0]-O[0],A[1]-O[1],0],[0,0,z1-z0],T(spec,a0*12,a1*12,z0,z1,S.k),edges);
  }
  // centre block of a continuous wall: seams suppressed toward every arm
  function centre(S,t0,t1,z0,z1,st,mask){
    const m=b=>!(mask&b),k=S.k;
    rface(S,[t0,t0,z1],[t1-t0,0,0],[0,t1-t0,0],T(st.top,t0*12,t1*12,t0*12,t1*12,k),[m(1),m(2),m(4),m(8)]);
    rface(S,[t0,t1,z0],[t1-t0,0,0],[0,0,z1-z0],T(st.lit,t0*12,t1*12,z0,z1,k),[true,m(2),true,m(8)]);
    rface(S,[t1,t0,z0],[0,t1-t0,0],[0,0,z1-z0],T(st.dark,t0*12,t1*12,z0,z1,k),[true,m(4),true,m(1)]);
  }
  // body of a straight/cornered wall: back arms, centre, front arms
  function body(S,mask,t0,t1,z0,z1,st){
    if(mask&8)mbox(S,'u',0,t0,t0,t1,z0,z1,st,{j0:1,j1:1});
    if(mask&1)mbox(S,'v',0,t0,t0,t1,z0,z1,st,{j0:1,j1:1});
    centre(S,t0,t1,z0,z1,st,mask);
    if(mask&2)mbox(S,'u',t1,1,t0,t1,z0,z1,st,{j0:1,j1:1});
    if(mask&4)mbox(S,'v',t1,1,t0,t1,z0,z1,st,{j0:1,j1:1});
  }
  const px=(S,X,Y,w=1,h=1,ink=true)=>{S.x.fillStyle=ink?'#fff':'#000';S.x.fillRect(Math.round(X),Math.round(Y),w,h)};
  const fine=S=>S.k>=0.9;
  const flo=Math.floor,mod=(a,n)=>((a%n)+n)%n;

  // ---------------------------------------------------------------- face textures (s along px, t height px)
  // stone: paper face with short course dashes (a hint of big ashlar blocks, not a grid)
  const stoneL=(s,t)=>{const tt=flo(t),r=flo(t/4);return tt%4===3&&mod(flo(s)+r*5,12)<6};
  // shadowed stone: ink, with short paper dashes marking the courses
  const stoneD=(s,t)=>{const tt=flo(t),r=flo(t/4);return !(tt%4===3&&mod(flo(s)+r*5,12)<4)};
  // brick: 3px courses shown as staggered dashes
  const brickL=(s,t)=>{const tt=flo(t),r=flo(t/3);return tt%3===2&&mod(flo(s)+(r&1)*3,6)<3};
  const brickD=(s,t)=>{const tt=flo(t),r=flo(t/3);return !(tt%3===2&&mod(flo(s)+(r&1)*3,6)===1)};
  // concrete panels: vertical joint every 6px, lifting holes
  const concL=(s,t)=>{const ss=mod(flo(s),6),tt=flo(t);return ss===0||(ss===3&&tt===10)};
  const concD=(s,t)=>mod(flo(s),6)!==0;

  // ================================================================= ERA 0: palisade of sharpened logs
  // each log is a billboard: 'lit' (paper body, ink right edge), 'dark' (ink with a rim line), 'post'
  function log(S,u,v,h,style,wd=4){
    const x=S.x,k=S.k,p=S.P(u,v,0),t=S.P(u,v,h);
    const w=Math.max(3,Math.round(wd*k)),X0=Math.round(p[0]-w/2),Yb=Math.round(p[1]),Yt=Math.round(t[1]);
    const tip=Math.max(1,Math.round(3*k));
    x.fillStyle='#fff';x.fillRect(X0,Yt,w,Yb-Yt+1);
    for(let r=1;r<=tip;r++){const ins=Math.min(Math.floor((w-1)/2),Math.round(r*w/(2*tip+1)));x.fillRect(X0+ins,Yt-r,Math.max(1,w-2*ins),1)}
    if(w<3)return;
    x.fillStyle='#000';
    if(style==='lit')x.fillRect(X0+1,Yt,w-2,Yb-Yt);
    else if(style==='dark')x.fillRect(X0+1,Yt+1,1,Yb-Yt-1);
    else x.fillRect(X0+1,Yt,Math.max(1,w-3),Yb-Yt);
    // a lashing notch near the top
    if(fine(S)&&style!=='dark'){x.fillStyle='#fff';x.fillRect(X0+1,Yt+3,w-2,1)}
  }
  const LOGH={0:12,0.25:11,0.5:13,0.75:12,1:12};
  function wall0(S,mask){
    const Ls=[];
    const add=(ax,a,st)=>{const p=M(ax,a,0.5,0);Ls.push([p[0],p[1],LOGH[a],st,4])};
    const uL=mask&10,vL=mask&5;
    if(mask&8)add('u',0.25,'lit');
    if(mask&1)add('v',0.25,'dark');
    if(mask===0){add('u',0.25,'lit');add('u',0.75,'lit');Ls.push([0.5,0.5,14,'post',5])}
    else Ls.push([0.5,0.5,uL&&vL?14:LOGH[0.5],uL&&vL?'post':vL?'dark':'lit',uL&&vL?5:4]);
    if(mask&2){add('u',0.75,'lit');add('u',1,'lit')}
    if(mask&4){add('v',0.75,'dark');add('v',1,'dark')}
    Ls.sort((p,q)=>(p[0]+p[1])-(q[0]+q[1]));
    for(const l of Ls)log(S,l[0],l[1],l[2],l[3],l[4]);
  }

  // ================================================================= ERA 1: stone curtain wall, crenellated
  const E1={t0:0.34,t1:0.66,H:10,st:{top:'paper',lit:stoneL,dark:stoneD},mer:{top:'paper',lit:'paper',dark:'ink'}};
  function merlons(S,ax,a0,a1,c1,z,h){
    // thin parapet merlons on the front edge, period 0.5 tile
    for(const m of[0.125,0.625]){const lo=Math.max(a0,m),hi=Math.min(a1,m+0.25);if(hi-lo<0.05)continue;
      mbox(S,ax,lo,hi,c1-0.1,c1,z,z+h,E1.mer)}
  }
  function slit(S,ax,a,c,z0,z1){
    if(!fine(S))return;const p=S.P(...M(ax,a,c,z1)),q=S.P(...M(ax,a,c,z0));px(S,p[0],p[1],1,Math.round(q[1]-p[1]),ax==='u')}
  function wall1(S,mask){
    const {t0,t1,H,st,mer}=E1,straight=mask===10||mask===5;
    if(straight){
      body(S,mask,t0,t1,0,H,st);
      const ax=mask===10?'u':'v';merlons(S,ax,0,1,t1,H,4);
      return;
    }
    // corner / end / junction: squat round-shouldered tower, arms run into it
    const a=t0-0.07,b=t1+0.07,TH=H+4;
    if(mask&8){mbox(S,'u',0,a,t0,t1,0,H,st,{j0:1});merlons(S,'u',0,a,t1,H,4)}
    if(mask&1){mbox(S,'v',0,a,t0,t1,0,H,st,{j0:1});merlons(S,'v',0,a,t1,H,4)}
    sbox(S,a,a,b,b,0,TH,st);
    slit(S,'u',0.5,b,6,10);
    if(fine(S))S.lineF([b,a+0.18,7],[b,a+0.18,10],false);
    const s=0.12;
    for(const[u,v]of[[a,a],[b-s,a],[a,b-s],[b-s,b-s]])sbox(S,u,v,u+s,v+s,TH,TH+3,mer);
    if(mask&2){mbox(S,'u',b,1,t0,t1,0,H,st,{j1:1});merlons(S,'u',b,1,t1,H,4)}
    if(mask&4){mbox(S,'v',b,1,t0,t1,0,H,st,{j1:1});merlons(S,'v',b,1,t1,H,4)}
  }

  // ================================================================= ERA 2: brick wall, piers with stone caps
  const E2={t0:0.37,t1:0.63,H:11,st:{top:'paper',lit:brickL,dark:brickD},cap:{top:'paper',lit:'paper',dark:'ink'}};
  function coping(S,ax,a0,a1,o){const {t0,t1,H,cap}=E2;mbox(S,ax,a0,a1,t0-0.04,t1+0.04,H,H+2,cap,o)}
  function pier(S,p0,p1,h){
    const {H,st,cap}=E2,T=H+h;
    sbox(S,p0,p0,p1,p1,0,T,st);
    sbox(S,p0-0.04,p0-0.04,p1+0.04,p1+0.04,T,T+2,cap);
    finial(S,(p0+p1)/2,(p0+p1)/2,T+2);
  }
  // stone ball finial sitting on a cap
  function finial(S,u,v,z){
    const c=S.P(u,v,z),X=Math.round(c[0]),Y=Math.round(c[1]);
    if(S.k>=0.6){px(S,X-2,Y-4,5,4,true);px(S,X-1,Y-4,2,3,false);px(S,X-1,Y-5,3,1,true)}else px(S,X-1,Y-2,2,2,true);
  }
  function wall2(S,mask){
    const {t0,t1,H,st}=E2,straight=mask===10||mask===5;
    if(straight){
      const ax=mask===10?'u':'v';
      // run of brick with a slim pilaster pier in the middle of the tile
      mbox(S,ax,0,0.4,t0,t1,0,H,st,{j0:1,j1:1});coping(S,ax,0,0.4,{j0:1,j1:1});
      const pp=[0.39,0.61],pc=[t0-0.08,t1+0.08];
      const [u0,v0]=M(ax,pp[0],pc[0],0),[u1,v1]=M(ax,pp[1],pc[1],0);
      sbox(S,u0,v0,u1,v1,0,H+3,st);sbox(S,u0-0.03,v0-0.03,u1+0.03,v1+0.03,H+3,H+5,E2.cap);
      finial(S,0.5,0.5,H+5);
      mbox(S,ax,0.6,1,t0,t1,0,H,st,{j0:1,j1:1});coping(S,ax,0.6,1,{j0:1,j1:1});
      return;
    }
    const p0=0.3,p1=0.7;
    if(mask&8){mbox(S,'u',0,p0,t0,t1,0,H,st,{j0:1});coping(S,'u',0,p0,{j0:1})}
    if(mask&1){mbox(S,'v',0,p0,t0,t1,0,H,st,{j0:1});coping(S,'v',0,p0,{j0:1})}
    pier(S,mask===0?0.32:p0,mask===0?0.68:p1,4);
    if(mask&2){mbox(S,'u',p1,1,t0,t1,0,H,st,{j1:1});coping(S,'u',p1,1,{j1:1})}
    if(mask&4){mbox(S,'v',p1,1,t0,t1,0,H,st,{j1:1});coping(S,'v',p1,1,{j1:1})}
  }

  // ================================================================= ERA 3: concrete T-wall with razor wire
  const E3={t0:0.4,t1:0.6,f0:0.3,f1:0.7,H:14,st:{top:'paper',lit:concL,dark:concD},foot:{top:'paper',lit:'hazard',dark:'ink'}};
  // concertina razor wire: a run of overlapping 5px rings along the top of the slab
  const RING=[[-1,-2],[0,-2],[1,-2],[-2,-1],[2,-1],[-2,0],[2,0],[-2,1],[2,1],[-1,2],[1,2]];
  function coil(S,ax,a0,a1){
    if(a1-a0<0.05)return;
    const x=S.x,n=Math.max(1,Math.round((a1-a0)/0.25));x.fillStyle='#fff';
    for(let i=0;i<n;i++){const a=a0+(i+0.5)*(a1-a0)/n,c=S.P(...M(ax,a,0.5,E3.H+2.5)),X=Math.round(c[0]),Y=Math.round(c[1]);
      for(const[dx,dy]of RING)x.fillRect(X+dx,Y+dy,1,1)}
  }
  function wall3(S,mask){
    const {t0,t1,f0,f1,H,st,foot}=E3;
    if(mask===0){mbox(S,'u',0.12,0.88,f0,f1,0,2,foot);mbox(S,'u',0.15,0.85,t0,t1,2,H,st);if(fine(S))coil(S,'u',0.15,0.85);return}
    // foot and slab, back to front
    if(mask&8){mbox(S,'u',0,f0,f0,f1,0,2,foot,{j0:1,j1:1});mbox(S,'u',0,t0,t0,t1,2,H,st,{j0:1,j1:1})}
    if(mask&1){mbox(S,'v',0,f0,f0,f1,0,2,foot,{j0:1,j1:1});mbox(S,'v',0,t0,t0,t1,2,H,st,{j0:1,j1:1})}
    centre(S,f0,f1,0,2,foot,mask);
    centre(S,t0,t1,2,H,st,mask);
    if(mask&2){mbox(S,'u',f1,1,f0,f1,0,2,foot,{j0:1,j1:1});mbox(S,'u',t1,1,t0,t1,2,H,st,{j0:1,j1:1})}
    if(mask&4){mbox(S,'v',f1,1,f0,f1,0,2,foot,{j0:1,j1:1});mbox(S,'v',t1,1,t0,t1,2,H,st,{j0:1,j1:1})}
    // razor wire on Y-posts
    if(fine(S)){
      if(mask&8)coil(S,'u',0,0.5);if(mask&1)coil(S,'v',0,0.5);
      S.post(0.5,0.5,H,H+4);
      if(mask&2)coil(S,'u',0.5,1);if(mask&4)coil(S,'v',0.5,1);
    }else S.post(0.5,0.5,H,H+3);
  }

  // ================================================================= gates
  // a door leaf hinged at (ah,c), swung by ang (positive = out toward +c, negative = inward); dir +1 opens toward +a
  function leaf(S,ax,ah,c,len,ang,dir,z0,z1,spec){
    const ea=ah+dir*Math.cos(ang)*len,ec=c+Math.sin(ang)*len,O=M(ax,ah,c,z0),E=M(ax,ea,ec,z0);
    rface(S,O,[E[0]-O[0],E[1]-O[1],0],[0,0,z1-z0],T(spec,0,len*12,z0,z1,S.k));
    return [ea,ec];
  }
  const sortD=arr=>arr.sort((p,q)=>(p[0]+p[1])-(q[0]+q[1]));

  function gate0(S,ax){
    const c=0.6;
    const logs=pts=>sortD(pts.map(([a,cc,h,w])=>{const p=M(ax,a,cc,0);return[p[0],p[1],h,w]})).forEach(([u,v,h,w])=>log(S,u,v,h,'post',w));
    // back gate post (pair of tall logs)
    logs([[0.02,0.42,16,4],[0.06,0.6,18,5]]);
    // dark passage under the lintel
    gface(S,ax,0.13,0.87,c,0,12,'ink',[false,false,false,false]);
    // one plank leaf swung inward, seen through the opening; the other closed-to against the far post
    const [ea,ec]=leaf(S,ax,0.13,c,0.36,-1.0,1,0,11,KEEP((s,t)=>flo(t)===1||flo(t)===9||mod(flo(s),3)===2));
    if(fine(S))S.lineF(M(ax,0.13,c,2),M(ax,ea,ec,9));
    // lintel beam with sharpened stake crest
    gbox(S,ax,0.02,0.98,0.52,0.66,12,14,{top:'paper',lit:'paper',dark:'ink'});
    if(fine(S))for(const a of[0.25,0.5,0.75]){const p=S.P(...M(ax,a,0.59,14));px(S,p[0]-1,p[1]-2,3,2);px(S,p[0],p[1]-3,1,1)}
    // front gate post
    logs([[0.94,0.6,18,5],[0.98,0.42,16,4]]);
  }

  function gate1(S,ax){
    const {st,mer}=E1,H=15,c0=0.26,c1=0.74,lit=ax==='u';
    // pennant pole at the back
    {const f=S.P(...M(ax,0.5,c0+0.05,H+3)),X=Math.round(f[0]),Y=Math.round(f[1]),h=Math.round(8*S.k);
      S.x.fillStyle='#fff';S.x.fillRect(X,Y-h,1,h);S.x.fillRect(X+1,Y-h,Math.max(2,Math.round(5*S.k)),2);S.x.fillRect(X+1,Y-h+2,Math.max(1,Math.round(3*S.k)),1)}
    // gatehouse block: taller and thicker than the curtain wall
    gbox(S,ax,0,1,c0,c1,0,H,st);
    // front face redrawn with a round-arched gateway and a raised portcullis
    const a0=0.27,a1=0.73,am=0.5,R=0.23,zs=5,zr=4.5;
    const arch=a=>{const d=(a-am)/R;return Math.abs(d)>1?-1:zs+Math.sqrt(1-d*d)*zr};
    const wallT=lit?stoneL:(s,t)=>!(flo(t)===3&&mod(flo(s),12)<5);
    const O=M(ax,0,c1,0),U=M(ax,1,c1,0);
    rface(S,O,[U[0]-O[0],U[1]-O[1],0],[0,0,H],T(KEEP((s,t)=>{
      const a=s/12,at=arch(a),inA=a>=a0&&a<a1&&t<at;
      if(inA){ // dark passage; portcullis teeth hanging in the top of the arch
        const bar=mod(flo(s),2)===0&&t>6.5,rail=flo(t)===8&&t<at-0.5;
        return !(fine(S)&&(bar||rail));}
      // arch ring: 1px band around the opening, the rest plain near the arch
      const ring=a>=a0-0.09&&a<a1+0.09&&t<arch(Math.min(Math.max(a,am-R+0.001),am+R-0.001))+1.4;
      if(ring)return false;          // paper margin outlines the arch on either face
      return fine(S)?wallT(s,t):!lit;
    }),0,12,0,H,S.k),[true,true,true,true]);
    // front parapet merlons
    for(const m of[0.06,0.4,0.74])gbox(S,ax,m,m+0.2,c1-0.1,c1,H,H+3,mer);
  }

  function gate2(S,ax){
    const {st,cap}=E2,H=19,c0=0.36,c1=0.66,lit=ax==='u';
    const pst={top:'paper',lit:(s,t)=>flo(t)%4===3,dark:(s,t)=>flo(t)%4!==3};   // rusticated stone piers
    const pillar=(a0,a1)=>{gbox(S,ax,a0,a1,c0-0.02,c1+0.02,0,H,pst);
      gbox(S,ax,a0-0.03,a1+0.03,c0-0.05,c1+0.05,H,H+2,cap);
      finial(S,...M(ax,(a0+a1)/2,(c0+c1)/2,H+2))};
    pillar(0,0.18);
    // brick arch band over the gateway with a stone coping
    gbox(S,ax,0.18,0.82,c0,c1,0,13,st);
    gbox(S,ax,0.16,0.84,c0-0.03,c1+0.03,13,14.5,cap);
    // gateway: dark passage seen through a wrought-iron gate (paper bars on the dark)
    const a0=0.2,a1=0.8,am=0.5,top=a=>9+2*Math.cos((a-am)/(a1-a0)*Math.PI);
    const O=M(ax,a0,c1,0),U=M(ax,a1,c1,0);
    rface(S,O,[U[0]-O[0],U[1]-O[1],0],[0,0,12.5],T(KEEP((s,t)=>{
      const a=s/12,tp=top(a)+0.5,tt=flo(t);
      if(t>=tp)return t<tp+1?false:!fine(S)?!lit:(lit?brickL(s,t):brickD(s,t));   // paper rim of the arch, then wall
      if(!fine(S))return true;
      const bar=mod(flo(s)-flo(a0*12),3)===1,rail=tt===1||tt===6||(t>=tp-1.2);
      return !(bar||rail);
    }),a0*12,a1*12,0,12.5,S.k),[false,false,false,false]);
    pillar(0.82,1);
  }

  function gate3(S,ax){
    const H=18,{st}=E3,lit=ax==="u";
    const post=(a0,a1)=>{gbox(S,ax,a0,a1,0.36,0.68,0,H-3,st);
      gbox(S,ax,a0,a1,0.36,0.68,H-3,H,{top:'paper',lit:'hazard',dark:'hazard'})};
    post(0,0.18);
    // steel gantry beam with a floodlight
    gbox(S,ax,0,1,0.45,0.59,H,H+3,{top:'paper',lit:'paper',dark:'ink'});
    {const p=S.P(...M(ax,0.5,0.59,H));px(S,p[0]-2,p[1],5,3,true);if(fine(S))px(S,p[0]-1,p[1]+1,3,1,false)}
    // boom barrier: pivot box on the back post, striped arm across the road, rest fork at the front
    gbox(S,ax,0.1,0.24,0.68,0.84,0,6,{top:'paper',lit:'paper',dark:'ink'});
    const O=M(ax,0.2,0.76,4),U=M(ax,0.93,0.76,4);
    rface(S,O,[U[0]-O[0],U[1]-O[1],0],[0,0,4],T(KEEP((s,t)=>{const tt=flo(t);return tt===0||tt===3||mod(flo(s/3),2)===1}),0,8.8,0,4,S.k),[false,true,false,true]);
    post(0.82,1);
    S.post(...M(ax,0.92,0.76,0),5);
  }

  // ================================================================= public
  return {
    maxZ:[16,17,20,20],
    wall(S,era,mask){
      mask&=15;
      if(era===0)wall0(S,mask);else if(era===1)wall1(S,mask);else if(era===2)wall2(S,mask);else wall3(S,mask);
    },
    gate(S,era,alongV){
      const ax=alongV?'v':'u';
      if(era===0)gate0(S,ax);else if(era===1)gate1(S,ax);else if(era===2)gate2(S,ax);else gate3(S,ax);
    },
  };
})();
