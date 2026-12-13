import React from "react";
import {BasicChart} from "dear-imreact";

const demoWeeks=[
 {label:"Week 1",value:12},{label:"Week 2",value:19},{label:"Week 3",value:-3},
 {label:"Week 4",value:16},{label:"Week 5",value:null},{label:"Week 6",value:24},
 {label:"Week 7",value:18}
];

export default function BarDemo(){
 return <BasicChart kind="bar" title="Weekly net change" description="Bars extend below zero for a negative result. Week 5 was not measured." unit="items" data={demoWeeks}/>;
}

export function LineDemo(){
 return <BasicChart kind="line" title="Weekly trend" description="The line has a gap where no value was measured. Use Inspect point to examine the underlying values." unit="items" data={demoWeeks}/>;
}
