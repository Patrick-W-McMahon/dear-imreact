import test from "node:test";
import assert from "node:assert/strict";
import {validateNodeGraph,proposeNodeGraphConnection,nodeGraphAnchor,nodeGraphSize,placeNodeGraphNode,nodeGraphWire,nodeGraphRefKey,resizeNodeGraphNode,createNodeGraphValidator,nodeGraphGestureSnapshot} from "../dist/nodeGraphModel.js";
const source={id:"src",label:"Number source",x:16,y:32,inputs:[],outputs:[{id:"out",label:"value",type:"number"}],width:220,bodyHeight:48};
const other={id:"other",label:"Other source",x:16,y:224,inputs:[],outputs:[{id:"out",label:"value",type:"number",maxConnections:1}]};
const sink={id:"sink",label:"Number sink",x:400,y:32,inputs:[{id:"in",label:"value",type:"number"}],outputs:[],width:240};
const incompatible={id:"text",label:"Text sink",x:400,y:224,inputs:[{id:"in",label:"message",type:"text"}],outputs:[]};
const nodes=[source,sink,incompatible,other];
const ref=(nodeId,portId)=>({nodeId,portId});
const a=ref("src","out"),b=ref("sink","in"),c=ref("text","in"),z=ref("other","out");
const existing={id:"edge1",from:a,to:b};
test("controlled graph model validates without mutation",()=>{
 const copy=structuredClone(nodes);assert.deepEqual(validateNodeGraph(nodes,[]),[]);
 const result=proposeNodeGraphConnection(nodes,[],a,b);assert.equal(result.ok,true);
 assert.deepEqual(result.connection,{from:a,to:b});assert.deepEqual(nodes,copy);
});
test("invalid direction, incompatible, dangling, duplicate and full inputs are rejected",()=>{
 assert.equal(proposeNodeGraphConnection(nodes,[],b,a).ok,false);
 assert.equal(proposeNodeGraphConnection(nodes,[],a,c).ok,false);
 assert.equal(proposeNodeGraphConnection(nodes,[],a,ref("missing","in")).ok,false);
 assert.equal(proposeNodeGraphConnection(nodes,[existing],a,b,true).ok,false);
 assert.equal(proposeNodeGraphConnection(nodes,[existing],z,b).ok,false);
});
test("explicit single-input replacement is an atomic proposal only",()=>{
 const edges=[existing];const result=proposeNodeGraphConnection(nodes,edges,z,b,true);
 assert.equal(result.ok,true);assert.deepEqual(result.replaceEdgeIds,["edge1"]);assert.deepEqual(edges,[existing]);
});
test("invalid controlled model fails closed",()=>{
 assert.ok(validateNodeGraph([...nodes,{...source}],[]).length);
 assert.ok(validateNodeGraph([{...source,inputs:[{...source.outputs[0]}]},sink],[]).length);
 assert.ok(validateNodeGraph(nodes,[{...existing,to:ref("absent","in")}]).length);
 assert.ok(validateNodeGraph(nodes,[existing,{...existing,id:"edge2"}]).length);
 assert.ok(validateNodeGraph(nodes,[existing,{id:"edge2",from:z,to:b}]).length);
 assert.ok(validateNodeGraph(nodes,[{...existing,to:c}]).length);
 assert.equal(proposeNodeGraphConnection(nodes,[{...existing,to:c}],a,b).ok,false);
});
test("per-port limits, self links and typed direction",()=>{
 const one={...source,outputs:[{...source.outputs[0],maxConnections:1}]};
 const second={...sink,id:"second"};
 assert.equal(proposeNodeGraphConnection([one,sink,second],[existing],a,ref("second","in")).ok,false);
 const noInput={...sink,inputs:[{...sink.inputs[0],maxConnections:0}]};
 assert.equal(proposeNodeGraphConnection([source,noInput],[],a,b,true).ok,false);
 const self={...source,inputs:[{id:"in",label:"value",type:"number"}]};
 assert.equal(proposeNodeGraphConnection([self],[],a,ref("src","in")).ok,false);
 assert.notEqual(nodeGraphRefKey(ref("a:b","c")),nodeGraphRefKey(ref("a","b:c")));
});
test("independent rows, controlled width, body and exact socket anchors",()=>{
 const n={...source,inputs:[{id:"one",label:"One",type:"number"},{id:"two",label:"Two",type:"number"}]};
 assert.deepEqual(nodeGraphAnchor(n,"one","input"),{x:16,y:80});
 assert.deepEqual(nodeGraphAnchor(n,"two","input"),{x:16,y:108});
 assert.deepEqual(nodeGraphAnchor(n,"out","output"),{x:236,y:80});
 assert.equal(nodeGraphSize(n).rows,2);
 const modified={...n,x:48,y:64,width:300,bodyHeight:200};
 assert.deepEqual(nodeGraphAnchor(modified,"out","output"),{x:348,y:112});
 assert.deepEqual(nodeGraphAnchor({...modified,bodyHeight:0},"out","output"),{x:348,y:112});
 assert.equal(nodeGraphAnchor(n,"missing","input"),undefined);
 assert.match(nodeGraphWire({x:16,y:80},{x:348,y:112}),/^M 16 80 C/);
});
test("bounded layout, snap and real output capacity",()=>{
 const n=placeNodeGraphNode({...source,x:19,y:-48},600,400,16);
 assert.equal(n.x,16);assert.equal(n.y,0);
 const m=placeNodeGraphNode({...source,x:9000,y:9000},600,400);
 assert.equal(m.x,380);assert.equal(m.y,400-nodeGraphSize(source).height);
 const bad=placeNodeGraphNode({...source,x:NaN,y:Infinity},NaN,NaN);assert.equal(bad.x,0);assert.equal(bad.y,0);
 assert.equal(nodeGraphSize({...source,width:9999}).width,560);
});
test("four controlled corners fix their opposite corner and recompute sockets",()=>{
 const n={...source,x:100,y:100,width:220,height:180};
 assert.deepEqual(resizeNodeGraphNode(n,"se",{x:60,y:40},800,600),{x:100,y:100,width:280,height:220});
 assert.deepEqual(resizeNodeGraphNode(n,"nw",{x:-60,y:-40},800,600),{x:40,y:60,width:280,height:220});
 assert.deepEqual(resizeNodeGraphNode(n,"ne",{x:60,y:-40},800,600),{x:100,y:60,width:280,height:220});
 assert.deepEqual(resizeNodeGraphNode(n,"sw",{x:-60,y:40},800,600),{x:40,y:100,width:280,height:220});
 const resized={...n,...resizeNodeGraphNode(n,"se",{x:60,y:40},800,600)};
 assert.deepEqual(nodeGraphAnchor(resized,"out","output"),{x:380,y:148});
 const tiny=resizeNodeGraphNode(n,"nw",{x:999,y:999},800,600);
 assert.equal(tiny.width,180);assert.equal(tiny.x+tiny.width,320);assert.equal(tiny.y+tiny.height,280);
 assert.equal(tiny.height,nodeGraphSize(n).minHeight);
 const big=resizeNodeGraphNode(n,"se",{x:999,y:999},400,300);
 assert.equal(big.width,300);assert.equal(big.height,200);
});

test("malformed JS data fails closed rather than throwing",()=>{
 assert.ok(validateNodeGraph([null],[]).length);
 assert.ok(validateNodeGraph([{...source,outputs:[null]}],[]).length);
 assert.ok(validateNodeGraph(nodes,[null]).length);
 assert.equal(proposeNodeGraphConnection(nodes,[],null,b).ok,false);
});

test("semantic gesture snapshots reject same-ID topology changes and canvas changes",()=>{
 const expanded=[source,{...sink,inputs:[sink.inputs[0],{id:"other",label:"Other",type:"number"}]},incompatible,other];
 const snap=(ns=expanded,es=[],w=800,h=600,grid=16)=>nodeGraphGestureSnapshot(ns,es,w,h,grid);
 const before=snap();assert.equal(before,snap(structuredClone(expanded)));
 const changed=(input)=>[source,{...expanded[1],inputs:input},incompatible,other];
 assert.notEqual(before,snap(changed([...expanded[1].inputs].reverse())));
 assert.notEqual(before,snap(changed([{...sink.inputs[0],type:"text"},expanded[1].inputs[1]])));
 assert.notEqual(before,snap(changed([{...sink.inputs[0],maxConnections:2},expanded[1].inputs[1]])));
 assert.notEqual(before,snap(changed([{...sink.inputs[0],label:"Repurposed"},expanded[1].inputs[1]])));
 assert.notEqual(before,snap([{...source,width:240},...expanded.slice(1)]));
 assert.notEqual(before,snap(expanded,[existing]));
 assert.notEqual(before,snap(expanded,[],801));
 assert.notEqual(before,snap(expanded,[],800,601));
 assert.notEqual(before,snap(expanded,[],800,600,8));
});
test("cached validation agrees with both ordinary and Shift replacement proposals",()=>{
 const cached=createNodeGraphValidator(nodes,[existing]);
 assert.deepEqual(cached.issues,[]);
 for(const from of [a,z,b,c])for(const to of [a,b,c,z])for(const shift of [false,true]){
  assert.deepEqual(cached.propose(from,to,shift),proposeNodeGraphConnection(nodes,[existing],from,to,shift));
 }
 assert.equal(cached.propose(z,b,false).ok,false);
 assert.deepEqual(cached.propose(z,b,true).replaceEdgeIds,["edge1"]);
});

test("explicit fan-in and existing fan-out can coexist without duplicate edges",()=>{
 const multi={...sink,inputs:[{...sink.inputs[0],maxConnections:2}]};
 const second={...sink,id:"second"};
 const ns=[source,other,multi,second,incompatible];
 const incomingB={id:"incoming-b",from:z,to:b};
 const fanout={id:"fanout",from:a,to:ref("second","in")};
 assert.equal(proposeNodeGraphConnection(ns,[existing],z,b).ok,true);
 assert.deepEqual(proposeNodeGraphConnection(ns,[existing],z,b,true).replaceEdgeIds,[]);
 assert.equal(proposeNodeGraphConnection(ns,[existing,incomingB],a,fanout.to).ok,true);
 assert.deepEqual(validateNodeGraph(ns,[existing,incomingB,fanout]),[]);
 assert.equal(proposeNodeGraphConnection(ns,[existing,incomingB,fanout],a,b,true).ok,false);
 const extra={...other,id:"extra"};
 assert.equal(proposeNodeGraphConnection([...ns,extra],[existing,incomingB],ref("extra","out"),b,true).ok,false);
 assert.ok(validateNodeGraph([...ns,extra],[existing,incomingB,{id:"over",from:ref("extra","out"),to:b}]).length);
 // Deleting exactly one edge leaves the other two unaffected and frees capacity.
 const remaining=[incomingB,fanout];
 assert.equal(proposeNodeGraphConnection(ns,remaining,a,b).ok,true);
 assert.deepEqual(validateNodeGraph(ns,remaining),[]);
});
