import {test} from "node:test";
import assert from "node:assert/strict";
import {createCanvas3DFloorGuide} from "../dist/Canvas3DFloorGuide.js";
class Guide {
  constructor(...args){this.args=args;this.position={set:(...at)=>this.at=at};this.removed=0;}
  dispose(){this.removed++;}
}
class Grid extends Guide {}
class Axes extends Guide {}
test("floor grid and XYZ axes toggle independently and dispose when removed",()=>{
  const children=new Set(), scene={add:n=>children.add(n),remove:n=>children.delete(n)};
  const guide=createCanvas3DFloorGuide({GridHelper:Grid,AxesHelper:Axes},scene);
  const options={grid:{},axes:{}}, defaults={origin:[1,2,3],distance:2.1};
  guide.update({grid:false,floorAxes:false},options,defaults);assert.equal(children.size,0);
  guide.update({grid:true,floorAxes:false},options,defaults);
  const [grid]=children; assert.ok(grid instanceof Grid);assert.deepEqual(grid.args,[5,20,0x5aa0d0,0x34404c]);assert.deepEqual(grid.at,[1,2,3]);
  guide.update({grid:false,floorAxes:true},options,defaults);
  const axes=[...children].find(n=>n instanceof Axes);assert.ok(axes.visible);assert.equal(grid.visible,false);assert.deepEqual(axes.at,grid.at);
  guide.update({grid:true,floorAxes:true},{grid:{divisions:100000},axes:false},defaults);
  assert.equal(grid.removed,1); assert.equal(axes.removed,1);
  const [next]=children;assert.equal(next.args[1],512);
  guide.dispose();guide.dispose();assert.equal(next.removed,1);assert.equal(children.size,0);
});
