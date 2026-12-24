import {useRef,useState} from "react";
import {NodeGraphEditor} from "dear-imreact";

const initialNodes=[
 {id:"source",label:"Number source",x:32,y:32,width:220,height:158,inputs:[],outputs:[{id:"value",label:"Value",type:"number"}]},
 {id:"second",label:"Second number source",x:32,y:256,width:220,height:126,inputs:[],outputs:[{id:"value",label:"Value",type:"number"}]},
 {id:"sink",label:"Number sink",x:384,y:32,width:240,height:164,inputs:[{id:"number",label:"Number",type:"number"},{id:"alternate",label:"Alternate",type:"number"}],outputs:[]},
 {id:"text",label:"Text sink",x:384,y:256,width:220,height:126,inputs:[{id:"text",label:"Text",type:"text"}],outputs:[]},
];
const freshNodes=()=>initialNodes.map(n=>({...n,inputs:n.inputs.map(p=>({...p})),outputs:n.outputs.map(p=>({...p}))}));
export default function NodeGraphDemo(){
 const [nodes,setNodes]=useState(freshNodes),[edges,setEdges]=useState([]),[selectedNode,setSelectedNode]=useState("source"),[selectedEdge,setSelectedEdge]=useState("");
 const [value,setValue]=useState(12),[snap,setSnap]=useState(true),serial=useRef(0);
 const change=(id,rect)=>setNodes(current=>current.map(n=>n.id===id?{...n,...rect}:n));
 return <div>
  <p>Typed connections are editable data only. This example does not execute a graph.</p>
  <label><input type="checkbox" checked={snap} onChange={e=>setSnap(e.target.checked)}/> Snap to grid</label>{" "}
  <button type="button" onClick={()=>{setNodes(freshNodes());setEdges([]);setSelectedNode("source");setSelectedEdge("");setValue(12)}}>Reset graph</button>
  <NodeGraphEditor label="Typed signal graph" nodes={nodes} edges={edges} width={800} height={560} viewportHeight={460} grid={snap?16:0}
    selectedNodeId={selectedNode} selectedEdgeId={selectedEdge} onSelectNode={setSelectedNode} onSelectEdge={setSelectedEdge}
    onMove={change} onResize={change}
    onConnect={({from,to,replaceEdgeIds})=>{const id="demo-wire-"+(++serial.current);setEdges(current=>[...current.filter(edge=>!replaceEdgeIds.includes(edge.id)),{id,from,to}]);setSelectedEdge(id);}}
    onDisconnect={id=>{setEdges(current=>current.filter(edge=>edge.id!==id));setSelectedEdge(current=>current===id?"":current)}}
    renderBody={n=>n.id==="source"?<label>Sample value <input aria-label="Sample value" type="number" value={value} onChange={event=>setValue(Number(event.target.value))}/></label>:<small>Host-owned controls</small>}/>
  <p role="status">Selected node: {nodes.find(n=>n.id===selectedNode)?.label??"None"}; {edges.length} wires.</p>
 </div>;
}
