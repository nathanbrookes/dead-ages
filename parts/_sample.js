var PART_RECIPES=Object.assign(window.PART_RECIPES||{},{
  house_0:{w:2,h:2,maxZ:28,draw:RECIPES.house[3],smoke:[[1.21,0.53,24]],top:21},
  cyl_test:{w:2,h:2,maxZ:40,draw:S=>{S.box(0.2,0.2,1.8,1.8,0,10,{left:'b0',right:'brickN'});S.cyl(1,1,0.5,10,34,{bands:[16,26]});S.dome(1,1,0.5,34)},smoke:[],top:40},
});
var PART_WALLS={maxZ:[15,14,15,17],
  wall(S,era,mask){const a=0.32,b=0.68;const p={top:'b2',left:'b0',right:'brickN'};if(mask&8)S.box(0,a,a,b,0,10,p);if(mask&1)S.box(a,0,b,a,0,10,p);S.box(a,a,b,b,0,11,p);if(mask&2)S.box(b,a,1,b,0,10,p);if(mask&4)S.box(a,b,b,1,0,10,p)},
  gate(S,era,av){S.box(0.1,0.3,0.3,0.7,0,14,{});S.box(0.7,0.3,0.9,0.7,0,14,{})}};
