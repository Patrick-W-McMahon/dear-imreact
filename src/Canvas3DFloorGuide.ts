/** Optional 3D world guides. Unlike the corner gizmo these are rendered in the scene. */
export interface Canvas3DFloorGuide {
  origin?: readonly [number, number, number];
  grid?: false | {size?: number; divisions?: number; centerColor?: string | number; lineColor?: string | number};
  axes?: false | {length?: number};
}
interface FloorGuideNode {
  visible: boolean;
  position: {set(x:number,y:number,z:number):unknown};
  dispose(): void;
}
interface FloorGuideView {grid:boolean;floorAxes?:boolean}
type GuideDefaults = {origin?:readonly [number,number,number];distance?:number};
/** Adapter for Three.js-compatible scenes, with no Three.js dependency in Dear IMReact. */
export function createCanvas3DFloorGuide<Node extends FloorGuideNode>(
  engine:{GridHelper:new(size:number,divisions:number,centerColor:string|number,lineColor:string|number)=>Node;
    AxesHelper:new(length:number)=>Node},
  scene:{add(node:Node):unknown;remove(node:Node):unknown},
) {
  let grid:Node|undefined,axes:Node|undefined,gridKey="",axesKey="";
  const positive=(n:number|undefined,fallback:number,max:number)=>typeof n==="number"&&Number.isFinite(n)&&n>0?Math.min(n,max):fallback;
  const drop=(n:Node|undefined)=>{if(n){scene.remove(n);n.dispose();}};
  const dispose=()=>{drop(grid);drop(axes);grid=undefined;axes=undefined;gridKey="";axesKey="";};
  return {
    update(view:FloorGuideView,config?:Canvas3DFloorGuide,defaults:GuideDefaults={}) {
      if(!config){dispose();return;}
      const at=config.origin??defaults.origin??[0,0,0];
      const origin=at.map(n=>Number.isFinite(n)?n:0) as [number,number,number];
      const distance=positive(defaults.distance,4,500);
      if(config.grid===false||config.grid===undefined){drop(grid);grid=undefined;gridKey="";}
      else {
        const size=positive(config.grid.size,Math.max(2,Math.ceil(distance*2)),1000);
        const divisions=Math.max(1,Math.round(positive(config.grid.divisions,Math.min(size*4,512),512)));
        const colors=[config.grid.centerColor??0x5aa0d0,config.grid.lineColor??0x34404c] as const;
        const key=JSON.stringify([size,divisions,...colors]);
        if(view.grid&&gridKey!==key){drop(grid);grid=new engine.GridHelper(size,divisions,...colors);gridKey=key;scene.add(grid);}
        if(grid){grid.visible=view.grid;grid.position.set(...origin);}
      }
      if(config.axes===false||config.axes===undefined){drop(axes);axes=undefined;axesKey="";}
      else {
        const length=positive(config.axes.length,Math.max(.5,distance*.25),1000),key=String(length);
        if(view.floorAxes&&axesKey!==key){drop(axes);axes=new engine.AxesHelper(length);axesKey=key;scene.add(axes);}
        if(axes){axes.visible=!!view.floorAxes;axes.position.set(...origin);}
      }
    },
    dispose,
  };
}
