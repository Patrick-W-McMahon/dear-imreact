import React from "react";
import {ModelCapabilityCard,TelemetryGauge} from "dear-imreact";

export default function TelemetryDemo(){
 return <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,155px),1fr))",gap:10,maxWidth:600}}>
  <TelemetryGauge label="Compute load" value={34} unit="%" status="normal"/>
  <TelemetryGauge label="Memory pressure" variant="radial" value={82} unit="%" status="warning"/>
  <TelemetryGauge label="Network capacity" variant="bar" value={5.6} max={10} unit="Gbps" status="normal"/>
  <TelemetryGauge label="GPU budget" variant="segmented" value={67} unit="%" status="normal"/>
  <TelemetryGauge label="Accelerator usage" value={null} unit="%" description="This sample has no connected device."/>
 </div>;
}
export function CapabilityDemo(){
 return <ModelCapabilityCard name="Demonstration model" provider="Sample local runtime" placement="local"
  description="Synthetic capabilities. This card makes no network requests and does not infer model features."
  capabilities={[{id:"chat",label:"Chat",state:"supported"},{id:"tools",label:"Tool calls",state:"supported"},
   {id:"images",label:"Image output",state:"unsupported"},{id:"vision",label:"Image input",state:"unverified"}]}/>;
}
