import React, {useId, useState} from "react";
import {BeforeAfterViewer} from "dear-imreact";

function Landscape({warm}) {
  const sky = useId();
  return (
    <svg viewBox="0 0 880 350" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={sky} x2="0" y2="1">
          <stop stopColor={warm ? "#465080" : "#34506e"} />
          <stop offset="1" stopColor={warm ? "#ffd395" : "#adbbc8"} />
        </linearGradient>
      </defs>
      <rect width="880" height="350" fill={`url(#${sky})`} />
      <circle cx="700" cy="84" r="36" fill={warm ? "#ffd592" : "#e4ebef"} />
      <path d="M0 203 136 128 249 185 358 61 491 204 653 102 787 191 880 136V350H0Z"
        fill={warm ? "#81647b" : "#648090"} />
      <path d="M0 238 125 181 238 222 358 114 479 223 572 179 679 227 800 157 880 199V350H0Z"
        fill={warm ? "#575575" : "#4d657c"} />
      <path d="M0 260 123 226 217 267 318 209 423 252 524 222 624 243 779 191 880 244V350H0Z"
        fill={warm ? "#323c55" : "#354f65"} />
      <path d="M360 251h116l32 24-22 21 141 25 44 29H270l75-38 96-19 20-17Z"
        fill={warm ? "#e9bda7" : "#a2b6bc"} />
      {[[22,338,30],[64,305,23],[125,321,34],[208,312,26],[284,283,28],[566,269,27],[639,294,32],[715,320,38],[783,280,22],[831,311,30],[863,340,34]].map(([x,y,h]) =>
        <path key={x} d={`M${x} ${y-h}l${h*.32} ${h}h${-h*.64}Z`} fill={warm ? "#252f45" : "#283e51"} />)}
    </svg>
  );
}

export default function BeforeAfterDemo() {
  const [split, setSplit] = useState(50);
  return (
    <>
      <BeforeAfterViewer label="Mountain lake color comparison" beforeLabel="Original" afterLabel="Warm edit"
        before={<Landscape />} after={<Landscape warm />} aspectRatio="88 / 35"
        position={split} onPositionChange={setSplit} />
      <p>Drag the divider or focus it and use the arrow keys. Both versions keep the same framing.</p>
    </>
  );
}
