// Small layered marks. Each recipe uses no more than five drawing commands.
const white=[249,250,255],silver=[138,175,195],gold=[255,196,37],purple=[94,36,151],orange=[255,112,28],aqua=[46,220,172],ink=[10,23,38]
export function badge(g,i,y,rect,text){
 const box=(x,v,w,h,c)=>rect(x,y+v,w,h,c)
 const letter=(x,v,str,color=white,font='med')=>text(x,y+v,str,color,font)
 switch(g.lg+':'+g.t[i]){
  case 'NFL:PHI':
   box(3,2,9,2,silver);box(2,3,8,3,white);box(1,5,3,3,white);box(4,6,5,2,silver);box(3,4,2,1,ink);return
  case 'NFL:WAS':
   box(1,2,10,1,gold);letter(3,2,'W',gold);return
  case 'NFL:PIT':
   box(2,2,8,7,white);box(3,1,6,9,white);box(6,2,2,2,gold);box(8,4,2,2,[255,25,48]);box(6,6,2,2,[0,87,192]);return
  case 'NFL:JAX':
   box(1,2,9,4,gold);box(4,5,5,3,gold);box(2,2,2,2,ink);box(7,3,2,1,ink);box(7,6,4,2,aqua);return
  case 'CFB:MIA':
   box(1,2,3,6,orange);box(3,7,3,2,orange);box(6,7,3,2,aqua);box(8,2,3,6,aqua);return
  case 'CFB:TEX':
   box(0,2,12,2,orange);box(3,4,6,2,orange);box(5,5,2,5,orange);box(0,1,1,1,orange);box(11,1,1,1,orange);return
  case 'CFB:TUL':
   box(2,2,7,6,aqua);box(0,5,11,3,aqua);letter(3,2,'T');box(8,3,2,1,white);box(1,8,8,1,silver);return
  case 'NBA:LAL':
   box(2,2,9,7,gold);box(4,1,5,9,gold);box(0,4,4,1,gold);letter(3,3,'LA',purple,'small');return
  case 'NBA:BOS':
   box(4,1,4,8,aqua);box(1,4,10,3,aqua);box(6,7,1,3,white);return
  case 'MLB:LAD':
   letter(1,1,'L');letter(5,3,'A');return
  case 'MLB:SFG':
   letter(2,1,'S',orange);letter(5,3,'F',orange);return
 }
 const pixels=g.logos?.[i]
 if(pixels){
  for(const [x,v,w,h,c] of tiles(pixels))box(x,1+v,w,h,c)
  return
 }
 const tint=g.colors?.[i]?.[2]
 const c=tint?[1,3,5].map(k=>parseInt(tint.slice(k,k+2),16)):silver
 box(1,2,10,6,c);box(3,1,6,9,c);letter(3,2,g.t[i][0])
}
// Fit large coherent color regions first, then add highlights.
export function tiles(pixels){
 const pool=pixels.map(c=>c&&[1,3,5].map(k=>Math.max(28,parseInt(c.slice(k,k+2),16))))
 const out=[]
 for(let n=0;n<5;n++){
  let winner,best=0
  for(let start=0;start<117;start++){
   const c=pool[start];if(!c)continue
   const x=start%13,y=Math.floor(start/13)
   let w=13-x
   for(let h=1;h<=9-y;h++){
    for(let j=0;j<w;j++){
     const p=pool[start+(h-1)*13+j]
     if(!p||Math.abs(c[0]-p[0])+Math.abs(c[1]-p[1])+Math.abs(c[2]-p[2])>170){w=j;break}
    }
    if(!w)break
    const merit=w*h*(.45+Math.max(...c)/255)
    if(merit>best){best=merit;winner=[x,y,w,h,c]}
   }
  }
  if(!winner)break
  out.push(winner)
  const [x,y,w,h]=winner
  for(let r=y;r<y+h;r++)pool.fill(null,r*13+x,r*13+x+w)
 }
 return out
}
