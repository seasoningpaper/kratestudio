export const project=(s,x,y)=>{const c=s.cameras.main;return{x:Math.round((x-c.worldView.x)*c.zoom),y:Math.round((y-c.worldView.y)*c.zoom)};};
