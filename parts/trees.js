// PART_TREES: procedural 1-bit resource sprites (trees, stumps, berry bushes, stone, gold).
// Drawn directly at scale k so every ink line is 1 canvas pixel thick at any k.
// Canvas colours are inverted: '#fff' = INK, '#000' = PAPER.
var PART_TREES=(function(){
  function rng(seed){let s=(Math.imul(seed+1,2654435761)^0x9e3779b9)>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
  function hh(x,y,s){let h=(x*374761393+y*668265263+s*1442695041)|0;h=Math.imul(h^(h>>>13),1274126177);return (h^(h>>>16))>>>0}

  // ---- region rasteriser --------------------------------------------------------------
  // Regions are painted in order (later = in front). Each region: inside(x,y) in k=1 units,
  // shade(x,y,px,py) -> 1 ink / 0 paper. Silhouettes and region borders get 1px ink lines,
  // and the whole sprite gets a paper rim.
  function B(W,H,k){
    const w=Math.ceil(W*k),h=Math.ceil(H*k),id=new Int16Array(w*h).fill(-1),tone=new Uint8Array(w*h),regs=[],post=[];
    return {w,h,k,id,tone,regs,
      add(inside,shade,opt){opt=opt||{};const r=regs.length;regs.push({grp:opt.grp==null?r:opt.grp,edge:opt.edge!==false});
        const bb=opt.bb;let x0=0,y0=0,x1=w,y1=h;
        if(bb){x0=Math.max(0,Math.floor(bb[0]*k));y0=Math.max(0,Math.floor(bb[1]*k));x1=Math.min(w,Math.ceil(bb[2]*k));y1=Math.min(h,Math.ceil(bb[3]*k))}
        for(let py=y0;py<y1;py++)for(let px=x0;px<x1;px++){const x=(px+.5)/k,y=(py+.5)/k;if(inside(x,y)){const i=py*w+px;id[i]=r;tone[i]=shade?shade(x,y,px,py):1}}
        return r},
      pix(px,py,v){px=Math.round(px);py=Math.round(py);if(px<0||py<0||px>=w||py>=h)return;post.push([px,py,v])},
      out(ax,ay,rim){
        const c=cv(w,h),x=c.getContext('2d'),T=new Int8Array(w*h).fill(-1),g=(px,py)=>px<0||py<0||px>=w||py>=h?-1:id[py*w+px];
        for(let py=0;py<h;py++)for(let px=0;px<w;px++){const i=py*w+px,r=id[i];if(r<0)continue;let v=tone[i];
          const R=regs[r];
          for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const n=g(px+dx,py+dy);if(n<0){v=1;break}
            if(R.edge&&n<r&&regs[n].grp!==R.grp){v=1;break}}
          T[i]=v}
        for(const[px,py,v]of post){T[py*w+px]=v}
        // paper rim around everything
        const rr=rim==null?1:rim;
        const T2=T.slice();
        for(let py=0;py<h;py++)for(let px=0;px<w;px++){if(T[py*w+px]>=0)continue;
          let near=false;for(let dy=-rr;dy<=rr&&!near;dy++)for(let dx=-rr;dx<=rr;dx++){if(Math.abs(dx)+Math.abs(dy)>rr+(rr>1?1:0))continue;
            const qx=px+dx,qy=py+dy;if(qx>=0&&qy>=0&&qx<w&&qy<h&&T[qy*w+qx]>=0){near=true;break}}
          if(near)T2[py*w+px]=0}
        for(let i=0;i<w*h;i++){if(T2[i]<0)continue;x.fillStyle=T2[i]?'#fff':'#000';x.fillRect(i%w,(i/w)|0,1,1)}
        return {c,w,h,ax:Math.round(ax*k),ay:Math.round(ay*k)}}
    };
  }
  const inEll=(cx,cy,rx,ry)=>(x,y)=>((x-cx)/rx)**2+((y-cy)/ry)**2<1;
  function segD(x,y,ax,ay,bx,by){const vx=bx-ax,vy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*vx+(y-ay)*vy)/(vx*vx+vy*vy)));return Math.hypot(x-ax-vx*t,y-ay-vy*t)}
  function inTri(x,y,a,b,c){const s=(p,q,r)=>(p[0]-r[0])*(q[1]-r[1])-(q[0]-r[0])*(p[1]-r[1]);const d1=s([x,y],a,b),d2=s([x,y],b,c),d3=s([x,y],c,a);
    return !((d1<0||d2<0||d3<0)&&(d1>0||d2>0||d3>0))}

  // ---- leaf clumps (shared by trees and bushes) -------------------------------------------
  // clump: {x,y,r,ph,thr}. Scalloped outline, paper highlight crescent on the upper-left.
  function clumpIn(c){return(x,y)=>{const dx=x-c.x,dy=y-c.y,d=Math.hypot(dx,dy);if(d>c.r*1.25)return false;
    const a=Math.atan2(dy,dx);return d<c.r*(1+0.13*Math.sin(a*c.n+c.ph))}}
  // Clean moon-shaped highlight: paper where the point lies outside a copy of the clump shifted
  // toward the lower-right (away from the light). c.lt (0..1) = how much light this clump gets.
  function crescent(c){const s=c.r*(0.2+0.6*c.lt),ox=c.x+s*0.62,oy=c.y+s*0.78;
    return(x,y)=>{if(c.lt<=0.05)return 1;const dx=x-ox,dy=y-oy,a=Math.atan2(dy,dx);
      return Math.hypot(dx,dy)<c.r*(1.02+0.1*Math.sin(a*c.n+c.ph+1.3))?1:0}}

  // ---- deciduous trees ------------------------------------------------------------------
  function decid(k,v){
    const R=rng(100+v*17);
    const P=[ // cx,cy canopy centre, rx,ry, trunk top, lobes
      {W:30,H:44,cx:15,cy:17.5,rx:11,ry:10.5,lobes:[[0,0,1,1]],forkY:29,clr:4.4},              // round oak
      {W:28,H:46,cx:14,cy:18,rx:9.2,ry:12.5,lobes:[[0,0,1,1]],forkY:31,clr:4.0},             // tall oval
      {W:32,H:42,cx:16,cy:17.5,rx:13,ry:8.5,lobes:[[-5.5,1,0.62,0.9],[5,0,0.62,1],[0,-3,0.6,0.75]],forkY:26,clr:4.4}, // broad spreading
      {W:30,H:45,cx:15,cy:18,rx:11,ry:11,lobes:[[-3,-4,0.6,0.62],[4,-1.5,0.58,0.7],[-2.5,4,0.62,0.55],[4.5,5,0.45,0.45]],forkY:29,clr:4.2}, // lumpy
    ][v];
    const s=B(P.W,P.H+1,k),base=P.H-2.2,cx=P.cx,lean=v===3?0.8:0;
    const env=(x,y)=>P.lobes.some(([ox,oy,sx,sy])=>(((x-cx-ox)/(P.rx*sx))**2+((y-P.cy-oy)/(P.ry*sy))**2)<1);
    // ground shadow (to the lower right)
    s.add(inEll(cx+2.5,base+0.2,6.5,1.7),()=>1,{edge:false,bb:[cx-6,base-2,cx+10,base+2]});
    // trunk + branches
    const tx=y=>cx+lean*(base-y)/10;
    const hw=y=>{const t=(y-P.forkY)/(base-P.forkY);return 1.5+0.7*t+1.7*Math.pow(Math.max(0,t-0.75)/0.25,3)};
    const br=[[tx(P.forkY+1),P.forkY+1,cx-5.5,P.forkY-5,0.95],[tx(P.forkY+2),P.forkY+2,cx+5,P.forkY-4,0.9],[tx(P.forkY),P.forkY,cx+0.5,P.forkY-9,1.1]];
    if(v===2){br.push([cx-5.5,P.forkY-5,cx-10,P.forkY-6,0.7],[cx+5,P.forkY-4,cx+10,P.forkY-6,0.7])}
    const trunkIn=(x,y)=>(y>P.forkY-1&&y<base+0.6&&Math.abs(x-tx(y))<hw(y))||br.some(b=>segD(x,y,b[0],b[1],b[2],b[3])<b[4]);
    s.add(trunkIn,(x,y,px,py)=>{const rel=(x-tx(y))/hw(y);if(rel<-0.3&&y>P.forkY)return (k>1&&hh(0,py,7)%4===0)?1:0;if(k>1&&rel>0.1&&rel<0.5&&hh(1,py,7)%5===0)return 0;return 1},{grp:'trunk'});
    // clumps on a jittered grid inside the envelope
    const cl=[];const sp=P.clr*1.12;
    for(let gy=P.cy-P.ry-2;gy<P.cy+P.ry+2;gy+=sp*0.8)for(let gx=cx-P.rx-3;gx<cx+P.rx+3;gx+=sp){
      const x=gx+(R()-.5)*sp*0.8+((Math.round(gy/sp)%2)?sp/2:0),y=gy+(R()-.5)*sp*0.6;if(!env(x,y))continue;
      if(Math.abs(x-cx)<3.2&&y>P.cy+P.ry*0.55)continue; // leave the fork visible under the canopy
      cl.push({x,y,r:P.clr*(0.78+R()*0.42),n:5+Math.floor(R()*3),ph:R()*6.28})}
    cl.sort((a,b)=>(a.y+a.x*0.12)-(b.y+b.x*0.12));
    const top=P.cy-P.ry,ht=2*P.ry;
    for(const c of cl){const gy=(c.y-top)/ht,gx=(c.x-cx)/P.rx;
      c.lt=Math.max(0,Math.min(1,1.25-1.25*gy-0.45*gx-(k<2?0.35:0)));
      s.add(clumpIn(c),crescent(c),{bb:[c.x-c.r*1.3,c.y-c.r*1.3,c.x+c.r*1.3,c.y+c.r*1.3]})}
    // a couple of small paper leaf glints along the lower canopy shadow (only when detailed)
    return s.out(tx(base),base,1)
  }

  // ---- pines ------------------------------------------------------------------------------
  function pine(k,v){
    const R=rng(300+v*13);
    const P=[{W:22,H:50,n:5,hw0:3.2,hw1:8.8,top:2,bot:42,lean:0},
             {W:20,H:51,n:6,hw0:2.8,hw1:8.2,top:2,bot:43.5,lean:0},
             {W:24,H:49,n:4,hw0:4,hw1:9.8,top:2.5,bot:41,lean:1.4}][v];
    const s=B(P.W,P.H+1,k),cx=P.W/2,base=P.H-2.2;
    const lx=y=>cx+P.lean*(1-y/base)*(v===2?1:0);
    s.add(inEll(cx+2,base+0.2,4.8,1.4),()=>1,{edge:false});
    s.add((x,y)=>y>P.bot-3&&y<base+0.6&&Math.abs(x-lx(y))<1.1+(y>base-1.5?0.7:0),(x,y)=>x<lx(y)-0.3?0:1,{grp:'t'});
    const tiers=[];let prevB=P.top;
    for(let i=0;i<P.n;i++){const yb=P.top+(P.bot-P.top)*Math.pow((i+1)/P.n,0.92);
      const yt=i===0?P.top:prevB-(yb-prevB)*0.62;
      tiers.push({yt,yb,pb:prevB,hw:P.hw0+(P.hw1-P.hw0)*Math.pow((i+1)/P.n,0.85)*(v===2?(0.82+R()*0.32):1),ph:R()*6,asym:v===2?(R()-.5)*2.4:0});prevB=yb}
    for(let i=P.n-1;i>=0;i--){const T=tiers[i];const H=T.yb-T.yt;
      const half=y=>{const t=Math.max(0,(y-T.yt)/H);return T.hw*(i===0?Math.pow(t,0.9):0.1+0.9*Math.pow(t,1.5))+0.45*Math.abs(Math.sin(y*2.6+T.ph))};
      const inside=(x,y)=>{if(y<T.yt)return false;const c=lx(y),hwy=half(Math.min(y,T.yb));const dx=x-c-(x>c?T.asym*(y-T.yt)/H:0);
        if(Math.abs(dx)>hwy)return false;
        const per=2.3,f=((dx+20*per+T.ph)/per)%1,tooth=(1.5+0.35*Math.abs(dx)/T.hw)*(1-Math.abs(f*2-1));return y<T.yb+tooth-0.4};
      s.add(inside,(x,y,px,py)=>{const c=lx(y),hwy=half(Math.min(y,T.yb)),rel=(x-(c-hwy))/(2*hwy);
        if(i>0&&y<T.pb+2.0)return 1;                   // shadow under the tier above
        if(k<2?(rel<0.24&&y>T.pb+2.6):rel<0.34+0.1*Math.sin(y*2.2+T.ph)){        // lit left flank (simpler at k=1)
          if(k>1&&(px+py)%4===0&&hh(px>>2,py>>2,v+i)%5===0)return 1; // sparse needle ticks
          return 0}
        if(k>1&&rel<0.5&&(px+py)%4===0&&hh(px>>1,py>>1,v)%4===0)return 0;
        return 1},{bb:[0,T.yt-1,P.W,T.yb+3]})}
    return s.out(cx,base,1)
  }

  // ---- stumps + logs (woodLow) --------------------------------------------------------------
  function stump(k,v){
    const W=22,H=14,s=B(W,H,k),base=H-3,cx=v?6.5:6,sr=3.1,sh=v?4.6:3.6,topY=base-sh;
    // ground shadow under the whole pile (lower right)
    s.add(inEll(12.5,base+0.6,8,1.7),()=>1,{edge:false});
    // roots
    s.add((x,y)=>segD(x,y,cx-sr+0.3,base-0.8,cx-sr-1.6,base+0.7)<0.75||segD(x,y,cx+sr-0.3,base-0.6,cx+sr+1.4,base+0.9)<0.75,
      (x,y)=>x<cx-sr+0.2&&y<base?0:1,{grp:'st'});
    // stump side: lit left third (paper with one bark line), dark right
    s.add((x,y)=>Math.abs(x-cx)<sr&&y>topY&&y<base+1.2*Math.sqrt(Math.max(0,1-((x-cx)/sr)**2)),
      (x,y,px)=>{const r=(x-cx)/sr;if(r<-0.3)return (k>1&&Math.abs(r+0.68)<0.5/(sr*k))?1:0;return 1},{grp:'st'});
    // cut top: paper ellipse, growth ring + heart (k=2); the 2nd stump has a broken, splintered top
    const jag=v?(x=>-1.1*Math.max(0,Math.sin((x-cx)*2.4+0.6))):()=>0;
    s.add((x,y)=>((x-cx)/sr)**2+((y-topY)/1.45)**2<1||(v&&Math.abs(x-cx)<sr-0.2&&y>=topY+jag(x)&&y<topY),
      (x,y)=>{if(y<topY-0.15)return x>cx+0.5?1:0;const d=Math.hypot((x-cx)/sr,(y-topY)/1.45);return d<0.2||(k>1&&Math.abs(d-0.62)<0.11)?1:0});
    // logs along the iso u-axis (up-right), lit on top, end faces toward the viewer (lower-left)
    const L=6.2,ux=0.894,uy=-0.447,r=1.75;
    const logs=v?[[9.4,base-1.2],[12.4,base+0.3]]:[[8.7,base-1.2],[11.7,base+0.3],[10.2,base-3.5]];
    for(const[a,b]of logs){const c=a+ux*L,d=b+uy*L,nx=-uy,ny=ux; // n points down-right
      s.add((x,y)=>segD(x,y,a,b,c,d)<r,(x,y)=>{const o=(x-a)*nx+(y-b)*ny;
        const t=(x-a)*ux+(y-b)*uy;if(o<0.35){return (k>1&&Math.abs(o+0.45)<0.25&&t>2.2&&t<L-1&&Math.sin(t*1.9+a*3)>0.2)?1:0} // lit top + broken grain line
        return 1},{bb:[a-r-1,d-r-1,c+r+1,b+r+1]});
      s.add((x,y)=>((x-a)/(r*0.86))**2+((y-b)/(r*1.02))**2<1,(x,y)=>{const q=Math.hypot((x-a)/0.8,y-b);return k>1&&q<0.3?1:0},
        {bb:[a-r,b-r-1,a+r,b+r+1]})}
    // wood chips
    for(const[x,y]of[[cx-4.2,base+1.3],[cx-2.4,base+2.1],[cx+2.2,base+1.9]])s.add(inEll(x,y,0.75,0.5),()=>0);
    return s.out(11,base,1)
  }

  // ---- berry bushes (food) ------------------------------------------------------------------
  function bush(k,v,low){
    const R=rng(500+v*7+(low?50:0)),W=20,H=17,s=B(W,H,k),cx=10,base=H-2.5;
    const ry=low?3.4:5.0,cy=base-ry-0.4,rx=low?5.6:7.4;
    s.add(inEll(cx+2.5,base+0.3,low?4.5:6,1.2),()=>1,{edge:false});
    if(low){ // bare picked-over twigs poking out above the leaves
      const tw=v?[[-4.5,-7.5,1],[0.8,-9.5,-1],[4.8,-6.5,1]]:[[-3.8,-8.5,-1],[1.5,-9,1],[5.2,-5.5,-1]],tk=k>1?0.32:0.5;
      for(const[dx,dy,sd]of tw){const mx=cx+dx*0.62,my=base-1+(dy+1)*0.62;
        s.add((x,y)=>segD(x,y,cx+dx*0.1,base-1,cx+dx,base+dy)<tk||segD(x,y,mx,my,mx+sd*1.8,my-1.9)<tk,()=>1,{grp:'tw'})}
    }
    const cl=[];const sp=low?3.6:4.2;
    for(let gy=cy-ry;gy<=cy+ry;gy+=sp*0.8)for(let gx=cx-rx;gx<=cx+rx;gx+=sp){
      const x=gx+(R()-.5)*1.4+((Math.round(gy)%2)?sp*0.4:0),y=gy+(R()-.5)*1.1;if(((x-cx)/rx)**2+((y-cy)/ry)**2>0.92)continue;if(low&&(R()<0.3||y<cy-ry*0.5))continue;
      cl.push({x,y,r:(low?2.3:3.1)+R()*0.6,n:5+Math.floor(R()*3),ph:R()*6.28})}
    cl.sort((a,b)=>(a.y+a.x*0.1)-(b.y+b.x*0.1));
    for(const c of cl){c.lt=Math.max(0,Math.min(1,0.8-1.3*(c.y-(cy-ry))/(2*ry)-0.6*(c.x-cx)/rx-(k<2?0.5:0)));
      s.add(clumpIn(c),crescent(c),{bb:[c.x-c.r*1.4,c.y-c.r*1.4,c.x+c.r*1.4,c.y+c.r*1.4]})}
    // berries: distinct round paper beads in small clusters on the shaded part of the bush
    const spots=low?(v?[[2.2,0.6,1]]:[[-1.5,1.0,1],[3,0.2,1]]):(v?[[-5.0,-0.4,3],[0.6,2.0,3],[4.6,-2.2,2]]:[[-5.2,0.4,3],[1.0,1.8,3],[4.2,-2.6,2]]);
    const tri=[[0,0],[2.6,0.7],[0.7,2.5]];
    for(const[sx,sy,n]of spots)for(const[tx,ty]of tri.slice(0,n)){const ox=cx+sx+tx,oy=cy+sy+ty;
      if(k>1)s.add(inEll(ox,oy,1.1,1.1),()=>0,{edge:false,bb:[ox-2,oy-2,ox+2,oy+2]});
      else{const px=Math.floor(ox),py=Math.floor(oy);s.pix(px,py,0);s.pix(px+1,py,0);s.pix(px,py+1,0);s.pix(px+1,py+1,0)}}
    return s.out(cx,base,1)
  }

  // ---- faceted rocks (stone / gold) -------------------------------------------------------------
  // rock: polygon around (x,y) with a ridge point offset up-left; facets shaded by facing.
  function rock(s,R,x,y,rx,ry,base,opt){const k=s.k,pale=opt&&opt.pale;
    const n=8,V=[];for(let i=0;i<n;i++){const a=-Math.PI/2+i*2*Math.PI/n+(R()-.5)*0.45,rr=0.86+R()*0.22;
      V.push([x+Math.cos(a)*rx*rr,Math.min(base,y+Math.sin(a)*ry*rr)])}
    const C=[x-rx*0.18+(R()-.5)*rx*0.15,y-ry*0.38],sc=0.42+R()*0.12,I=V.map(p=>[C[0]+(p[0]-C[0])*sc,C[1]+(p[1]-C[1])*sc*0.8]);
    // top facet
    const G=pale?{grp:'gold'+x.toFixed(1)}:{}; // gold rock: one smooth pale mass, no facet mesh
    s.add((px,py)=>{for(let i=0;i<n;i++)if(inTri(px,py,C,I[i],I[(i+1)%n]))return true;return false},()=>0,G);
    for(let i=0;i<n;i++){const j=(i+1)%n,a=V[i],b=V[j],mx=(a[0]+b[0])/2-C[0],my=(a[1]+b[1])/2-C[1],m=Math.hypot(mx,my)||1;
      const L=-(mx*0.62+my*0.78)/m;
      const tone=L>0.15?0:(L>(pale?-0.7:-0.42)?2:1);
      s.add((px,py)=>inTri(px,py,I[i],a,b)||inTri(px,py,I[i],b,I[j]),(xx,yy,px,py)=>{
        if(tone===0)return 0;
        if(tone===1)return (k>1&&hh(px,py,9)%23===0)?0:1;
        // half-lit facet: paper with one or two broken strokes parallel to its outer edge
        if(pale)return 0;
        const ex=b[0]-a[0],ey=b[1]-a[1],el=Math.hypot(ex,ey)||1,d=Math.abs((xx-a[0])*ey-(yy-a[1])*ex)/el*k;
        const on=Math.round(d)===Math.round(1.2*k)||(!pale&&k>1&&Math.round(d)===Math.round(2.6*k));
        return on&&hh(px>>1,py>>1,i+7)%5!==0?1:0},G)}
    return {V,C}
  }
  function stone(k,v,low){
    const R=rng(700+v*11+(low?40:0));
    if(low){const W=18,H=11,s=B(W,H,k),base=H-2.5,cx=9;
      s.add(inEll(cx+3,base+0.3,4.5,1.1),()=>1,{edge:false});
      const pcs=v?[[6,base-1.8,2.6,2.1],[11.5,base-1.6,2.5,2],[9,base-3.4,2.5,2.2]]:[[5.5,base-1.7,2.4,1.9],[9.5,base-2.8,3.1,2.7],[13,base-1.4,2.1,1.7],[8,base-0.8,1.7,1.2]];
      pcs.sort((a,b)=>a[1]-b[1]);for(const p of pcs)rock(s,R,p[0],p[1],p[2],p[3],base+0.3);
      return s.out(cx,base,1)}
    const W=24,H=19,s=B(W,H,k),base=H-2.5,cx=12;
    s.add(inEll(cx+5,base+0.3,6.5,1.4),()=>1,{edge:false});
    const pcs=v?[[12.5,base-6.4,8.6,6.8],[6,base-2.4,3.4,2.8],[18.6,base-1.8,2.8,2.2]]
               :[[10.5,base-6.2,7.8,6.6],[17,base-3.8,4.6,4.2],[5.6,base-1.8,2.6,2.1]];
    for(const p of pcs)rock(s,R,p[0],p[1],p[2],p[3],base+0.2);
    return s.out(cx,base,1)
  }
  function star(s,px,py,L){const k=s.k;// 4-point sparkle: paper halo, ink cross
    for(let d=-L-1;d<=L+1;d++)for(const o of[-1,0,1]){s.pix(px+d,py+o,0);s.pix(px+o,py+d,0)}
    for(let d=-L;d<=L;d++){s.pix(px+d,py,1);s.pix(px,py+d,1)}
    if(k>1){s.pix(px-1,py-1,1);s.pix(px+1,py+1,1);s.pix(px+1,py-1,1);s.pix(px-1,py+1,1)}}
  function gold(k,v,low){
    const R=rng(900+v*5+(low?60:0));
    const W=low?18:24,H=low?14:22,s=B(W,H,k),base=H-2.5,cx=W/2;
    s.add(inEll(cx+(low?3:5),base+0.3,low?4.5:6.5,1.3),()=>1,{edge:false});
    let nug=[];
    if(low){
      rock(s,R,v?9.5:8.5,base-2.4,5.2,3.4,base+0.2,{pale:true}); // small pale leftover rock the nuggets sit in
      for(const[x,y,r]of(v?[[6.6,base-1.6,1.5],[10.2,base-2.6,1.7],[12.6,base-1.0,1.3]]:[[6.2,base-1.4,1.6],[9.6,base-2.8,1.8],[12.4,base-1.1,1.2]]))nug.push([x,y,r]);
    }else{
      const pcs=v?[[12.5,base-6.2,8.5,6.4],[6,base-2.2,3.4,2.7]]:[[11,base-6,7.8,6.2],[17.2,base-3.6,4.4,3.8]];
      for(const p of pcs){const rk=rock(s,R,p[0],p[1],p[2],p[3],base+0.2,{pale:true});
        const m=p[2]>5?5:1;for(let i=0;i<m;i++){const a=i*1.3+R()*0.8,d=0.25+R()*0.4;nug.push([rk.C[0]+Math.cos(a)*p[2]*d,rk.C[1]+1+Math.sin(a)*p[3]*d*0.8,0.85+R()*0.55])}}
    }
    for(const[x,y,r]of nug){const ph=R()*6;
      s.add((xx,yy)=>{const a=Math.atan2(yy-y,xx-x);return Math.hypot(xx-x,(yy-y)*1.15)<r*(1+0.1*Math.sin(a*3+ph))},
        (xx,yy,px,py)=>{const L=-((xx-x)*0.62+(yy-y)*0.78)/r;return L>0.45&&Math.hypot(xx-x+r*0.35,yy-y+r*0.35)<Math.max(0.5,r*0.32)?0:1})}
    const K=k,Ls=K>1?3:2;
    if(low){star(s,(cx+3.5)*K,(base-6)*K,Ls)}
    else{const st=v?[[4,4],[18,3],[11,8.5]]:[[4.5,5],[19.5,6],[10,2.5]];for(const[x,y]of st)star(s,Math.round(x*K),Math.round(y*K),Ls)}
    return s.out(cx,base,1)
  }

  return {
    make(k){
      return {
        wood:[decid(k,0),decid(k,1),decid(k,2),decid(k,3),pine(k,0),pine(k,1),pine(k,2)],
        woodLow:[stump(k,0),stump(k,1)],
        food:[bush(k,0,false),bush(k,1,false)],
        foodLow:[bush(k,0,true),bush(k,1,true)],
        stone:[stone(k,0,false),stone(k,1,false)],
        stoneLow:[stone(k,0,true),stone(k,1,true)],
        gold:[gold(k,0,false),gold(k,1,false)],
        goldLow:[gold(k,0,true),gold(k,1,true)],
      }
    }
  };
})();
