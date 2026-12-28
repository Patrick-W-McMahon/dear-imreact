import {useRef,useState} from "react";
import {NodeGraphEditor,proposeNodeGraphConnection} from "dear-imreact";

const initialNodes=[
 {id:"source",label:"Number source",x:32,y:32,width:220,height:158,inputs:[],outputs:[{id:"value",label:"Value",type:"number"}]},
 {id:"second",label:"Second number source",x:32,y:256,width:220,height:126,inputs:[],outputs:[{id:"value",label:"Value",type:"number"}]},
 {id:"sink",label:"Number sink",x:384,y:32,width:240,height:164,inputs:[{id:"number",label:"Number",type:"number"},{id:"alternate",label:"Alternate",type:"number",maxConnections:2}],outputs:[]},
 {id:"text",label:"Text sink",x:384,y:256,width:220,height:126,inputs:[{id:"text",label:"Text",type:"text"}],outputs:[]},
];
const freshNodes=()=>initialNodes.map(n=>({...n,inputs:n.inputs.map(p=>({...p})),outputs:n.outputs.map(p=>({...p}))}));
export default function NodeGraphDemo(){
 const [{nodes,edges,selectedEdge},setGraph]=useState(()=>({nodes:freshNodes(),edges:[],selectedEdge:""}));
 const [selectedNode,setSelectedNode]=useState("source");
 const setSelectedEdge=id=>setGraph(g=>({...g,selectedEdge:id}));
 const [value,setValue]=useState(12),[snap,setSnap]=useState(true),serial=useRef(0);
 const change=(id,rect)=>setGraph(g=>({...g,nodes:g.nodes.map(n=>n.id===id?{...n,...rect}:n)}));
 return <div>
  <p>Typed connections are editable data only. Number accepts one wire; Alternate accepts two sources. Outputs can feed multiple compatible inputs. This example does not execute a graph.</p>
  <label><input type="checkbox" checked={snap} onChange={e=>setSnap(e.target.checked)}/> Snap to grid</label>{" "}
  <button type="button" onClick={()=>{setGraph({nodes:freshNodes(),edges:[],selectedEdge:""});setSelectedNode("source");setValue(12)}}>Reset graph</button>
  <NodeGraphEditor label="Typed signal graph" nodes={nodes} edges={edges} width={800} height={560} viewportHeight={460} grid={snap?16:0}
    selectedNodeId={selectedNode} selectedEdgeId={selectedEdge} onSelectNode={setSelectedNode} onSelectEdge={setSelectedEdge}
    onMove={change} onResize={change}
    onConnect={({from,to,replaceEdgeIds})=>{const id="demo-wire-"+(++serial.current);setGraph(g=>{
      const proposal=proposeNodeGraphConnection(g.nodes,g.edges,from,to,replaceEdgeIds.length>0);
      if(!proposal.ok||proposal.replaceEdgeIds.length!==replaceEdgeIds.length||proposal.replaceEdgeIds.some(edgeId=>!replaceEdgeIds.includes(edgeId)))return g;
      return {...g,edges:[...g.edges.filter(edge=>!replaceEdgeIds.includes(edge.id)),{id,from,to}],selectedEdge:id};
    });}}
    onDisconnect={id=>setGraph(g=>({...g,edges:g.edges.filter(edge=>edge.id!==id),selectedEdge:g.selectedEdge===id?"":g.selectedEdge}))}
    renderBody={n=>n.id==="source"?<label>Sample value <input aria-label="Sample value" type="number" value={value} onChange={event=>setValue(Number(event.target.value))}/></label>:<small>Host-owned controls</small>}/>
  <p role="status">Selected node: {nodes.find(n=>n.id===selectedNode)?.label??"None"}; {edges.length} wires.</p>
 </div>;
}
