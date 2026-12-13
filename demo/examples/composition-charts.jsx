import React from "react";
import {BubbleChart,CompositionChart} from "dear-imreact";

const channels=[
 {label:"Direct",value:380},{label:"Search",value:290},
 {label:"Referrals",value:190},{label:"Campaigns",value:140},
 {label:"Email",value:105},{label:"Social",value:79}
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
 {label:"Delta",x:19,y:82,size:60,category:"Support"},
 {label:"Birch",x:9,y:71,size:40,category:"Support"},
 {label:"Teal",x:27,y:66,size:36,category:"Delivery"},
 {label:"Juniper",x:38,y:87,size:120,category:"Research"},
 {label:"Alder",x:32,y:60,size:52,category:"Support"},
 {label:"Dune",x:3,y:55,size:24,category:"Delivery"},
 {label:"Granite",x:21,y:94,size:68,category:"Research"},
 {label:"Cove",x:41,y:79,size:87,category:"Support"}
];
export function BubbleDemo(){
 return <BubbleChart title="Team performance" description="Color distinguishes teams by function. Larger circle area means more responses."
   xLabel="Hours" yLabel="Quality score" sizeLabel="Responses" data={teams}/>;
}
