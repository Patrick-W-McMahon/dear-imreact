import {useState} from "react";
import {OrgChart} from "dear-imreact";

const people=[
  {id:"director",label:"Avery Morgan",detail:"Managing director",team:"Leadership",tone:"accent"},
  {id:"product",parentId:"director",label:"Casey Reed",detail:"Product director",team:"Product",tone:"accent"},
  {id:"ops",parentId:"director",label:"Jordan Ellis",detail:"Operations director",team:"Operations",tone:"positive"},
  {id:"research",parentId:"product",label:"Sam Chen",detail:"Research lead",team:"Product"},
  {id:"delivery",parentId:"ops",label:"Morgan Lee",detail:"Delivery lead",team:"Operations"},
  {id:"board",label:"Riley Hart",detail:"Board liaison",team:"Advisory",tone:"warning"},
];
const light={
  "--di-viewport-bg":"#f7faff","--di-viewport-text":"#263c55","--di-viewport-border":"#a6b5c8","--di-viewport-dot":"#c0cadb",
  "--di-surface-raised":"#fff","--di-text":"#1a2f49","--di-muted":"#3a526e","--di-border":"#90a4bd","--di-accent":"#205e9d",
};

export default function OrgChartDemo(){
  const [selected,setSelected]=useState();
  const [collapsed,setCollapsed]=useState([]);
  const [lightMode,setLightMode]=useState(false);
  const [showTeam,setShowTeam]=useState(false);
  const person=people.find(p=>p.id===selected);
  return <div style={lightMode?light:undefined}>
    <p><button type="button" aria-pressed={lightMode} onClick={()=>setLightMode(!lightMode)}>Light canvas</button>{" "}
      <button type="button" aria-pressed={showTeam} onClick={()=>setShowTeam(!showTeam)}>Show team badges</button></p>
    <OrgChart nodes={people} label="Example corporate chart" selectedId={selected} onSelect={setSelected}
      collapsedIds={collapsed} onCollapsedChange={setCollapsed}
      renderNode={showTeam?node=><><strong>{node.label}</strong><small>{node.detail}</small><small data-org-team>{node.team}</small></>:undefined}/>
    <p>Selected: <output data-org-selection>{person?.label??"None"}</output>{person?" / "+person.team:""}</p>
  </div>;
}
