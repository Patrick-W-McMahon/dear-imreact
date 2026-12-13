import React from "react";
import {BubbleChart,CompositionChart} from "dear-imreact";

const channels=[
 {label:"Direct",value:38},{label:"Search",value:29},
 {label:"Referrals",value:19},{label:"Campaigns",value:14}
];

export default function PieDemo(){
 return <CompositionChart kind="pie" title="Traffic by source" description="Each wedge represents a share of the total." data={channels} unit="visits"/>;
}

export function DonutDemo(){
 return <CompositionChart kind="donut" title="Traffic by source" description="Select a wedge or use Inspect point to read its share in the center." data={channels} unit="visits"/>;
}

const teams=[
 {label:"Harbor",x:14,y:86,size:90,category:"Delivery"},
 {label:"Ridge",x:24,y:74,size:45,category:"Delivery"},
 {label:"Maple",x:31,y:91,size:140,category:"Research"},
 {label:"Raven",x:12,y:64,size:26,category:"Research"},
 {label:"Delta",x:19,y:82,size:60,category:"Support"}
];
export function BubbleDemo(){
 return <BubbleChart title="Team performance" description="Color distinguishes teams by function. Larger circle area means more responses."
   xLabel="Hours" yLabel="Quality score" sizeLabel="Responses" data={teams}/>;
}
