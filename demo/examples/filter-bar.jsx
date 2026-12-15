import React,{useState} from "react";
import {FilterBar} from "dear-imreact";

const records=[
 {name:"Color pass",workspace:"Production",project:"Film",status:"In progress"},
 {name:"Draft titles",workspace:"Production",project:"Film",status:"Done"},
 {name:"Asset audit",workspace:"Production",project:"Photography",status:"Ready"},
 {name:"Shape studies",workspace:"Research",project:"Prototypes",status:"Ready"},
 {name:"Voice review",workspace:"Research",project:"Prototypes",status:"Done"},
];
const choices=list=>[...new Set(list)].map(label=>({value:label,label}));
const blank={workspace:null,project:null,status:null};

export default function FilterBarDemo(){
 const [filters,setFilters]=useState(blank);
 const projects=choices(records.filter(row=>!filters.workspace||row.workspace===filters.workspace).map(row=>row.project));
 const matching=records.filter(row=>Object.entries(filters).every(([key,value])=>value===null||row[key]===value));
 function change(key,value) {
  setFilters(previous=>key==="workspace"?{...previous,workspace:value,project:null}:{...previous,[key]:value});
 }
 return <section>
  <FilterBar label="Assignment filters" values={filters} onChange={change} onClear={()=>setFilters(blank)}
   facets={[
     {id:"workspace",label:"Workspace",allLabel:"All workspaces",options:choices(records.map(row=>row.workspace))},
     {id:"project",label:"Project",allLabel:"All projects",options:projects,searchable:true},
     {id:"status",label:"Status",allLabel:"All statuses",options:choices(records.map(row=>row.status))},
   ]}
   matchingCount={matching.length} totalCount={records.length}
   formatCount={(shown,total)=>`Showing ${shown} of ${total} assignments`}/>
  <div style={{marginBlockStart:"1rem",overflowX:"auto"}}>
   {matching.length ? <table style={{borderCollapse:"collapse",width:"100%",textAlign:"start"}} aria-label="Matching assignments">
    <thead><tr><th scope="col" style={{textAlign:"start",padding:".45rem"}}>Assignment</th><th scope="col" style={{textAlign:"start",padding:".45rem"}}>Project</th><th scope="col" style={{textAlign:"start",padding:".45rem"}}>Status</th></tr></thead>
    <tbody>{matching.map(row=><tr key={row.name} style={{borderBlockStart:"1px solid var(--di-border,#b3c3d8)"}}>
     {[row.name,row.project,row.status].map((value,index)=><td key={index} style={{padding:".45rem"}}>{value}</td>)}
    </tr>)}</tbody>
   </table> : <p>No assignments match these filters.</p>}
  </div>
 </section>;
}
