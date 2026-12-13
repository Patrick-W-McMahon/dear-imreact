import React from "react";
import {SeriesChart} from "dear-imreact";

const weeks=["Week 1","Week 2","Week 3","Week 4","Week 5","Week 6","Week 7"];
const totals=[{id:"net",label:"Net change",values:[12,19,-3,16,null,24,18]}];
const regions=["North","Coastal","Metro","Mountain","Central"];
const hours=[
 {id:"delivery",label:"Delivery",values:[12,9,15,8,10]},
 {id:"research",label:"Research",values:[6,17,10,5,14]},
];
const intake=[
 {id:"standard",label:"Standard",values:[9,13,8,14,11,16,15]},
 {id:"priority",label:"Priority",values:[6,4,8,2,7,10,8]},
 {id:"returns",label:"Reopened",values:[-4,-2,-3,-2,-4,-3,-5]},
];
const trend=[
 {id:"completed",label:"Completed",values:[12,19,14,16,null,24,18]},
 {id:"planned",label:"Planned",values:[10,16,14,20,null,20,21]},
];

export default function VerticalBarDemo(){
 return <SeriesChart kind="bar" title="Weekly net change" description="Negative results run below zero. Week 5 was not measured."
  categoryLabel="Week" valueLabel="Items" categories={weeks} series={totals}/>;
}
export function HorizontalBarDemo(){
 return <SeriesChart kind="bar" orientation="horizontal" title="Hours across regions" description="Regional labels read left to right. Color distinguishes departments."
  categoryLabel="Region" valueLabel="Hours" categories={regions} series={hours}/>;
}
export function GroupedBarDemo(){
 return <SeriesChart kind="bar" arrangement="grouped" title="Planned vs. completed" description="Side-by-side bars make each series easy to compare within a week."
  categoryLabel="Week" valueLabel="Items" categories={weeks} series={trend}/>;
}
export function StackedBarDemo(){
 return <SeriesChart kind="bar" arrangement="stacked" title="Request intake and reopenings" description="Standard and priority requests add above zero; reopened requests stack separately below zero."
  categoryLabel="Week" valueLabel="Requests" categories={weeks} series={intake}/>;
}
const completeTrend=trend.map((item,i)=>({...item,values:item.values.map((value,k)=>k===4?(i===0?19:18):value)}));
const completeNet=totals.map(item=>({...item,values:item.values.map((value,k)=>k===4?21:value)}));

export function SeriesLineDemo(){
 return <SeriesChart kind="line" title="Backlog trend" description="Separate lines compare completed and planned work across all seven weeks."
  categoryLabel="Week" valueLabel="Items" categories={weeks} series={completeTrend}/>;
}
export function AreaDemo(){
 return <SeriesChart kind="area" title="Net activity over time" description="The shaded area runs from each signed value to zero across all seven weeks."
  categoryLabel="Week" valueLabel="Items" categories={weeks} series={completeNet}/>;
}
