import React from "react";
import {Card} from "dear-imreact";
export default function Canvas3DDemo(){
  return <Card heading="Live model viewer" media={
    <iframe src="./canvas3d-preview.html" title="Live Canvas3D avatar demo" loading="lazy" allow="fullscreen; xr-spatial-tracking"
      style={{display:"block",border:0,width:"100%",height:"min(690px,90vh)",minHeight:410}}/>
  }>Try orbit, model animations and speech-driven mouth movement.</Card>;
}
