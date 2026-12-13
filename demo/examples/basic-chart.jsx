import React from "react";
import {SeriesChart} from "dear-imreact";

const weeks=Array.from({length:16},(_,i)=>"Week "+(i+1));
const totals=[{id:"net",label:"Net change",values:[12,19,-3,16,null,24,18,21,15,-6,12,28,24,32,27,35]}];
const regions=["North","Coastal","Metro","Mountain","Central","Lakes","Valley"];
const hours=[
 {id:"delivery",label:"Delivery",values:[12,9,15,8,10,14,6]},
 {id:"research",label:"Research",values:[6,17,10,5,14,11,9]},
];
const intake=[
 {id:"standard",label:"Standard",values:[9,13,8,14,11,16,15,13,16,12,20,18,17,19,21,22]},
 {id:"priority",label:"Priority",values:[6,4,8,2,7,10,8,6,9,7,13,11,8,10,14,16]},
 {id:"returns",label:"Reopened",values:[-4,-2,-3,-2,-4,-3,-5,-1,-3,-6,-8,-4,-2,-6,-3,-4]},
];
const trend=[
 {id:"completed",label:"Completed",values:[12,19,14,16,null,24,18,19,24,20,23,27,28,30,28,33]},
 {id:"planned",label:"Planned",values:[10,16,14,20,null,20,21,23,24,24,25,28,28,30,31,33]},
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
 return <SeriesChart kind="line" title="Backlog trend" description="Separate lines compare completed and planned work across all 16 weeks."
  categoryLabel="Week" valueLabel="Items" categories={weeks} series={completeTrend}/>;
}
export function AreaDemo(){
 return <SeriesChart kind="area" title="Net activity over time" description="The shaded area runs from each signed value to zero across all 16 weeks."
  categoryLabel="Week" valueLabel="Items" categories={weeks} series={completeNet}/>;
}
