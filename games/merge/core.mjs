import{FRAMES}from'./sprites-r13.mjs';
export const WIDTH=480,HEIGHT=640,DANGER_Y=205,FLOOR=620;
export const CHARACTERS=Object.freeze([
 {name:'小芽',color:'#d5eee3',radius:18},{name:'桃桃',color:'#ffe0d9',radius:24},
 {name:'月見',color:'#e6ddf4',radius:31},{name:'晴音',color:'#cde8fc',radius:40},
 {name:'櫻奈',color:'#f8d7e7',radius:50},{name:'日和',color:'#fae9ba',radius:62},
 {name:'星羽',color:'#d4daf3',radius:76},{name:'雪鈴',color:'#e3dff4',radius:92},
 {name:'琉璃',color:'#c4eaf2',radius:110}
]);
export const SHAPES=FRAMES.map((f,level)=>{const r=CHARACTERS[level].radius,vertices=f.vertices.map(([x,y])=>({x:x*r,y:y*r}));return{vertices,offset:{x:f.offset[0]*r,y:f.offset[1]*r},minX:Math.min(...vertices.map(v=>v.x)),maxX:Math.max(...vertices.map(v=>v.x)),minY:Math.min(...vertices.map(v=>v.y)),maxY:Math.max(...vertices.map(v=>v.y))};});
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function createGame(M,{random=Math.random,onMerge=()=>{},onChange=()=>{}}={}){
 const {Engine,Bodies,Body,Composite,Events,Sleeping}=M;
 const engine=Engine.create({enableSleeping:false,positionIterations:8,velocityIterations:8});engine.gravity.y=1.15;
 const state={status:'ready',score:0,bestLevel:0,drops:0,time:0,cooldown:0,aim:240,current:0,next:0,overflow:0,combo:0,lastMerge:-9999,celebrated:false};
 let uid=0,pending=[],accumulator=0;
 const choose=()=>{const v=clamp(random(),0,.999999);return v<.4?0:v<.72?1:v<.92?2:3;};
 const balls=()=>Composite.allBodies(engine.world).filter(b=>b.plugin.merge);
 function makeBall(level,x,y){const shape=SHAPES[level];const b=Bodies.fromVertices(clamp(x,13-shape.minX,WIDTH-13-shape.maxX),clamp(y,4-shape.minY,FLOOR-shape.maxY),shape.vertices,{restitution:.14,friction:.16,frictionStatic:.45,frictionAir:.009,density:.0018,sleepThreshold:70});b.plugin.merge={level,born:state.time,uid:++uid,overflow:0};Composite.add(engine.world,b);return b;}
 function queue({pairs}){for(const {bodyA:a,bodyB:b} of pairs){const aa=a.plugin.merge,bb=b.plugin.merge;if(aa&&bb&&aa.level===bb.level&&aa.level<8)pending.push([a,b]);}}
 Events.on(engine,'collisionStart collisionActive',queue);
 function applyMerges(){const used=new Set(),present=new Set(balls());for(const[a,b]of pending){if(used.has(a)||used.has(b)||!present.has(a)||!present.has(b))continue;const level=a.plugin.merge.level+1;if(level>8||b.plugin.merge.level!==level-1)continue;used.add(a);used.add(b);const x=(a.position.x+b.position.x)/2,y=(a.position.y+b.position.y)/2,vx=(a.velocity.x+b.velocity.x)*.18,vy=(a.velocity.y+b.velocity.y)*.18;Composite.remove(engine.world,[a,b]);const ball=makeBall(level,x,y);Body.setVelocity(ball,{x:vx,y:vy});Body.setAngle(ball,(a.angle+b.angle)/2);Body.setAngularVelocity(ball,(a.angularVelocity+b.angularVelocity)*.35);state.combo=state.time-state.lastMerge<1000?state.combo+1:1;state.lastMerge=state.time;const points=(level+1)*(level+2)/2;state.score+=points;state.bestLevel=Math.max(level,state.bestLevel);onMerge({x:ball.position.x,y:ball.position.y,level,points,combo:state.combo});if(level===8&&!state.celebrated){state.celebrated=true;state.status='won';}onChange(state);}if(used.size){
 // Removing supports must wake any resting bodies before contact detection.
 // Sleeping is disabled for this small, constantly changing pile.
 for(const b of balls()){Sleeping.set(b,false);b.plugin.merge.overflow=0;}
 state.overflow=0;
 }pending=[];}
 function reset(){Composite.clear(engine.world,false);Engine.clear(engine);pending=[];accumulator=0;Object.assign(state,{status:'ready',score:0,bestLevel:0,drops:0,time:0,cooldown:0,aim:240,current:choose(),next:choose(),overflow:0,combo:0,lastMerge:-9999,celebrated:false});Composite.add(engine.world,[Bodies.rectangle(-12,420,48,480,{isStatic:true}),Bodies.rectangle(WIDTH+12,420,48,480,{isStatic:true}),Bodies.rectangle(WIDTH/2,645,WIDTH+48,50,{isStatic:true})]);onChange(state);}
 function aim(x){const shape=SHAPES[state.current];state.aim=clamp(Number.isFinite(x)?x:240,14-shape.minX,WIDTH-14-shape.maxX);}
 function drop(){if(state.status!=='playing'||state.cooldown>0)return false;makeBall(state.current,state.aim,130);state.current=state.next;state.next=choose();aim(state.aim);state.cooldown=650;state.drops++;onChange(state);return true;}
 function tick(dt){state.time+=dt;state.cooldown=Math.max(0,state.cooldown-dt);Engine.update(engine,dt);applyMerges();let overflow=0;for(const b of balls()){const meta=b.plugin.merge,above=b.bounds.min.y<DANGER_Y,settled=b.speed<.6,old=state.time-meta.born>1900;meta.overflow=above&&old&&settled?meta.overflow+dt:0;overflow=Math.max(overflow,meta.overflow);}state.overflow=overflow/1800;if(overflow>=1800&&state.status==='playing'){state.status='over';onChange(state);}}
 function step(ms){if(state.status!=='playing')return;accumulator+=clamp(Number(ms)||0,0,100);const dt=1000/120;while(accumulator>=dt&&state.status==='playing'){tick(dt);accumulator-=dt;}}
 function start(){if(state.status==='ready'){state.status='playing';onChange(state);}}
 function pause(){if(state.status==='playing'){state.status='paused';accumulator=0;onChange(state);}}
 function resume(){if(state.status==='paused'||state.status==='won'){state.status='playing';accumulator=0;onChange(state);}}
 function destroy(){Events.off(engine);Composite.clear(engine.world,false);Engine.clear(engine);}
 reset();return{state,engine,balls,aim,drop,step,start,pause,resume,reset,destroy};
}
