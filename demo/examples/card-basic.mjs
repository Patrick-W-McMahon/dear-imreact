import React from "react";
import {Card,CardGrid} from "dear-imreact";

const h=React.createElement;
const cards=[
  {id:"plan",title:"Project brief",description:"Goals, milestones, and scope."},
  {id:"sketch",title:"Sketchbook",description:"Early ideas and rough layouts."},
  {id:"notes",title:"Studio notes",description:"Decisions and next steps."}
];
export default function Example(){
  return h(CardGrid,null,...cards.map(card=>
    h(Card,{key:card.id,heading:card.title},card.description)));
}
