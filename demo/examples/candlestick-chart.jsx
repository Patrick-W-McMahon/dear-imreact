import React from "react";
import {CandlestickChart} from "dear-imreact";

const sessions=[
 {label:"Mon 04",ohlc:{open:108,high:126,low:102,close:121}},
 {label:"Tue 05",ohlc:{open:120,high:128,low:109,close:113}},
 {label:"Wed 06",ohlc:{open:113,high:119,low:110,close:113}},
 {label:"Thu 07",ohlc:null},
 {label:"Fri 08",ohlc:{open:112,high:132,low:106,close:129}},
 {label:"Mon 11",ohlc:{open:128,high:137,low:118,close:123}},
 {label:"Tue 12",ohlc:{open:126,high:121,low:119,close:124}}
];

export default function CandleDemo(){
 return <CandlestickChart title="Synthetic trading sessions" description="Wicks show the high–low range. The body shows the opening and closing values. Thursday is missing; the last reading has an invalid high."
   categoryLabel="Session" valueLabel="Price (demo units)" data={sessions}/>;
}
