/* 15H.2.2: walkable surface of the Adventure abyss. One definition for the fall test, the drawing and the diagnostics.
   The logical path keeps its 32px cells; each side that faces a pit loses `inset` px. */
(function(root){
    'use strict';
    const Z=32,WIDTHS=Object.freeze([32,28,24,20]);
    // Between Lyra's feet: her sprite is drawn from pc.y-24 to pc.y+6 (renderOffset.y + 30), in every frame and direction.
    const reference=Object.freeze({x:0,y:6});
    // The pit art (cenario.png) is floor for 4-9px before its ragged rock edge. Centring that edge on the surface
    // keeps the original stone outline: rock may bite BITE px into the surface and floor may show BITE px past it.
    const EDGE=6,BITE=2,ROUND=7; // ROUND: radius of the corner arcs (bends the contour about 2px)
    const REACH=16;   // px of rim art around the surface (the whole rock face); beyond it the pit is plain black
    const WALL_SKIP=5,WALL_REACH=12; // the rim along room walls keeps its own framing: no floor ledge, art's round corner

    function create({rect,matrix,width,goal=null,debug=false}){
        if(!WIDTHS.includes(width))throw Error('Largura de abismo inválida: '+width);
        const inset=(Z-width)/2;
        const covers=(x,y)=>x>=rect.x&&y>=rect.y&&x<rect.x+rect.w&&y<rect.y+rect.h;
        const pit=(x,y)=>covers(x,y)&&matrix[y][x]===6;
        const floor=(x,y)=>covers(x,y)?matrix[y][x]!==6:[0,2].includes(matrix[y]?.[x]);
        // The pit cell that makes a world point unsafe, or null. Points outside the room zone are not judged here.
        function pitAt(px,py){
            const x=Math.floor(px/Z),y=Math.floor(py/Z);
            if(!covers(x,y))return null;
            if(pit(x,y))return {x,y};
            if(!inset)return null;
            const lx=px-x*Z,ly=py-y*Z;
            for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
                if(!dx&&!dy||!pit(x+dx,y+dy))continue;
                if((dx<0?lx<inset:dx>0?lx>=Z-inset:true)&&(dy<0?ly<inset:dy>0?ly>=Z-inset:true))return {x:x+dx,y:y+dy};
            }
            return null;
        }
        const unsafe=(px,py)=>!!pitAt(px,py);
        const wall=(px,py)=>{const x=Math.floor(px/Z),y=Math.floor(py/Z);return !covers(x,y)&&!floor(x,y);};
        // Where to put the feet back: the last safe point, pulled sideways onto the centre line of its own cell.
        // It never leaves that cell, so it cannot skip a turn or a segment.
        function restore(point){
            const x=Math.floor(point.x/Z),y=Math.floor(point.y/Z);
            if(!covers(x,y)||pit(x,y)||(goal&&goal.x===x&&goal.y===y))return {...point}; // the goal cell holds the chest
            const cx=(x+.5)*Z,cy=(y+.5)*Z;let best={x:cx,y:cy},distance=Math.hypot(cx-point.x,cy-point.y);
            for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
                if(!floor(x+dx,y+dy))continue;
                const along=Math.max(0,Math.min(Z/2,(point.x-cx)*dx+(point.y-cy)*dy)),q={x:cx+dx*along,y:cy+dy*along};
                const d=Math.hypot(q.x-point.x,q.y-point.y);
                if(d<=distance){best=q;distance=d;}
            }
            // Lyra's 12x12 body (centred above the feet) must not end inside a wall.
            const clear=q=>!unsafe(q.x,q.y)&&[-6,5.9].every(dx=>[-12,-.1].every(dy=>!wall(q.x+dx,q.y+dy)));
            return clear(best)?best:{...point};
        }

        // ---- drawing: built once per room, then blitted cell by cell ----
        let layer=null,overlay=null;
        const canvas=(doc,w,h)=>{const c=doc.createElement('canvas');c.width=w;c.height=h;return c;};
        // 1 = solid (walkable surface, wall or outside floor), 0 = void: unsafe() as a bitmap, padded by one cell.
        function mask(grow=inset){
            const W=(rect.w+2)*Z,H=(rect.h+2)*Z,solid=new Uint8Array(W*H).fill(1);
            for(let cx=rect.x;cx<rect.x+rect.w;cx++)for(let cy=rect.y;cy<rect.y+rect.h;cy++){
                if(!pit(cx,cy))continue;
                const x=(cx-rect.x+1)*Z,y=(cy-rect.y+1)*Z;
                for(let v=Math.max(Z,y-grow);v<Math.min(H-Z,y+Z+grow);v++)solid.fill(0,v*W+Math.max(Z,x-grow),v*W+Math.min(W-Z,x+Z+grow));
            }
            return {solid,W,H};
        }
        // Pixels from each void pixel to the nearest solid one going by `step`, capped past REACH.
        function distances(solid,step){
            const d=new Uint8Array(solid.length).fill(REACH+1);
            for(let k=0;k<solid.length;k++){const i=step>0?solid.length-1-k:k,j=i+step;if(j>=0&&j<solid.length)d[i]=solid[j]?0:Math.min(REACH+1,d[j]+1);}
            return d;
        }
        const CORNERS=[[-1,-1],[1,-1],[1,1],[-1,1]]; // diagonal directions
        function paint(ctx,img,art,ground){
            const doc=ctx.canvas?.ownerDocument||root.document,w=rect.w*Z,h=rect.h*Z,out=canvas(doc,w,h),c=out.getContext('2d');
            try{
                const {solid,W,H}=mask(inset+BITE),tiles=new Map(),scratch=canvas(doc,Z,Z).getContext('2d',{willReadFrequently:true});
                const read=(source,sx,sy,size)=>{scratch.clearRect(0,0,Z,Z);scratch.drawImage(source,sx,sy,size,size,0,0,Z,Z);return scratch.getImageData(0,0,Z,Z).data;};
                const floorPixels=read(img,96,288,48),roomFloor=ground&&read(ground.img,ground.x,ground.y,ground.size),image=c.createImageData(w,h),data=image.data;
                for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,j=((y%Z)*Z+x%Z)*4;for(let k=0;k<4;k++)data[i+k]=floorPixels[j+k];}
                // Pit tile whose listed neighbours (bits, dirs index: N E S W) are ground.
                const tile=ground=>{
                    let t=tiles.get(ground);
                    if(!t){const source=art(ctx,img,255&~ground);t=read(source,0,0,source.width);tiles.set(ground,t);}
                    return t;
                };
                const north=distances(solid,-W),south=distances(solid,W),west=distances(solid,-1),east=distances(solid,1);
                // Summed area of solid pixels: skips the corner search where there is no ground at all.
                const sum=new Int32Array((W+1)*(H+1));
                for(let y=0;y<H;y++)for(let x=0;x<W;x++)sum[(y+1)*(W+1)+x+1]=solid[y*W+x]+sum[y*(W+1)+x+1]+sum[(y+1)*(W+1)+x]-sum[y*(W+1)+x];
                const any=(x0,y0,x1,y1)=>sum[(y1+1)*(W+1)+x1+1]-sum[y0*(W+1)+x1+1]-sum[(y1+1)*(W+1)+x0]+sum[y0*(W+1)+x0]>0;
                const path=(x,y)=>covers(rect.x-1+Math.floor(x/Z),rect.y-1+Math.floor(y/Z)); // ground found there is the path, not a wall
                // Art over the floor already in the layer; where it lets the floor through, shade sets how lit it stays.
                const blend=(i,t,j,shade)=>{const cover=t[j+3]/255;for(let k=0;k<3;k++)data[i+k]=t[j+k]*cover+data[i+k]*shade*(1-cover);};
                for(let y=Z;y<H-Z;y++)for(let x=Z;x<W-Z;x++){
                    const p=y*W+x;if(solid[p])continue;
                    const vn=north[p]<=south[p],hw=west[p]<=east[p];let dv=vn?north[p]:south[p],dh=hw?west[p]:east[p];
                    const wx=(rect.x-1)*Z+x,wy=(rect.y-1)*Z+y;
                    const i=((y-Z)*w+(x-Z))*4,nearV=dv<=WALL_REACH,nearH=dh<=WALL_REACH;
                    const wallV=nearV&&!path(x,vn?y-dv-1:y+dv+1),wallH=nearH&&!path(hw?x-dh-1:x+dh+1,y);
                    if((nearV||nearH)&&(wallV||!nearV)&&(wallH||!nearH)){ // only room walls around
                        const deep=d=>Math.min(Z-1,d+WALL_SKIP);
                        let sides=0,u=wx%Z,v=wy%Z;
                        if(nearV){sides|=vn?1:4;v=vn?deep(dv):Z-1-deep(dv);}
                        if(nearH){sides|=hw?8:2;u=hw?deep(dh):Z-1-deep(dh);}
                        if(roomFloor)for(let k=0;k<3;k++)data[i+k]=roomFloor[(wy%Z*Z+wx%Z)*4+k]; // the walls stand on the floor of the phase
                        blend(i,tile(sides),(v*Z+u)*4,.4);continue;
                    }
                    // Walls did not move in by BITE as the path did: measure them from where they would have.
                    if(wallV)dv+=BITE;if(wallH)dh+=BITE;
                    // Which side of the ground this pixel hangs from, how far (e), and which way the ground is.
                    let vertical=false,toward=0,e=0,gx=x,gy=y;
                    if(dv<=REACH||dh<=REACH){
                        // The nearer side shades. Where two sides meet (inner corner) the contour follows a short arc.
                        vertical=dv<=dh;toward=(vertical?vn:hw)?-1:1;
                        if(vertical)gy=y+toward*(dv+1-(wallV?BITE:0));else gx=x+toward*(dh+1-(wallH?BITE:0));
                        const av=dv-BITE,ah=dh-BITE;
                        e=av<ROUND&&ah<ROUND?Math.round(ROUND-Math.hypot(ROUND-av,ROUND-ah))+BITE:vertical?dv:dh;
                    }else for(const [dx,dy] of CORNERS){ // the ground only touches diagonally (outer corner), also rounded
                        if(!any(Math.min(x+dx,x+dx*REACH),Math.min(y+dy,y+dy*REACH),Math.max(x+dx,x+dx*REACH),Math.max(y+dy,y+dy*REACH)))continue;
                        let found=null;
                        for(let r=1;r<=REACH&&!found;r++)for(let b=1;b<=r;b++){
                            if(solid[(y+dy*b)*W+x+dx*r]){found=[r-1,b-1];break;}
                            if(solid[(y+dy*r)*W+x+dx*b]){found=[b-1,r-1];break;}
                        }
                        if(!found)continue;
                        vertical=found[1]>=found[0];toward=vertical?dy:dx;gx=x+dx*(found[0]+1);gy=y+dy*(found[1]+1);
                        e=Math.round(Math.hypot(found[0]-BITE+ROUND,found[1]-BITE+ROUND)-ROUND)+BITE+Math.min(...found); // tapers face into side
                        break;
                    }
                    if(!toward){data[i]=data[i+1]=data[i+2]=0;continue;}
                    const deep=Math.max(0,Math.min(Z-1,e+EDGE-BITE)),at=toward<0?deep:Z-1-deep;
                    const t=tile(vertical?(toward<0?1:4):(toward<0?8:2)),j=(vertical?at*Z+wx%Z:wy%Z*Z+at)*4;
                    blend(i,t,j,e<2*BITE&&path(gx,gy)?1:.4); // floor shows lit only next to the path
                }
                c.putImageData(image,0,0);
            }catch(error){ // no pixel access (file://): plain black pit, still matching the surface
                for(let x=0;x<rect.w;x++)for(let y=0;y<rect.h;y++)c.drawImage(img,96,288,48,48,x*Z,y*Z,Z,Z);
                c.fillStyle='black';
                for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(unsafe(rect.x*Z+x+.5,rect.y*Z+y+.5))c.fillRect(x,y,1,1);
            }
            return out;
        }
        function paintOverlay(ctx){
            const doc=ctx.canvas?.ownerDocument||root.document,out=canvas(doc,rect.w*Z,rect.h*Z),c=out.getContext('2d'),{solid,W}=mask();
            for(let y=0;y<rect.h*Z;y++)for(let x=0;x<rect.w*Z;x++){
                const i=(y+Z)*W+x+Z;if(pit(rect.x+Math.floor(x/Z),rect.y+Math.floor(y/Z))||!solid[i])continue;
                const edge=!solid[i-1]||!solid[i+1]||!solid[i-W]||!solid[i+W];
                c.fillStyle=edge?'rgba(0,255,120,0.95)':'rgba(0,220,90,0.35)';c.fillRect(x,y,1,1);
            }
            return out;
        }
        // Draws one room cell at (dx,dy). art(ctx,img,mask) is the autotile's pit tile.
        function draw(ctx,img,art,x,y,dx,dy,size,ground){
            if(!covers(x,y))return false;
            layer??=paint(ctx,img,art,ground);
            const sx=(x-rect.x)*Z,sy=(y-rect.y)*Z;
            ctx.drawImage(layer,sx,sy,Z,Z,dx,dy,size,size);
            if(debug){overlay??=paintOverlay(ctx);ctx.drawImage(overlay,sx,sy,Z,Z,dx,dy,size,size);}
            return true;
        }
        return Object.freeze({rect,width,inset,reference,debug,covers,pitAt,unsafe,restore,draw});
    }
    root.BMAdventureAbyssSurface=Object.freeze({create,WIDTHS,reference});
    if(typeof module==='object'&&module.exports)module.exports=root.BMAdventureAbyssSurface;
})(globalThis);
