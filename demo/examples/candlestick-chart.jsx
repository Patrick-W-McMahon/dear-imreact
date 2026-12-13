import React from "react";
import {CandlestickChart} from "dear-imreact";

const sessions=[
 {label:"Mon 04",ohlc:{open:108,high:126,low:102,close:121}},
 {label:"Tue 05",ohlc:{open:120,high:128,low:109,close:113}},
 {label:"Wed 06",ohlc:{open:113,high:119,low:110,close:113}},
 {label:"Thu 07",ohlc:null},
 {label:"Fri 08",ohlc:{open:112,high:132,low:106,close:129}},
 {label:"Mon 11",ohlc:{open:128,high:137,low:118,close:123}},
 {label:"Tue 12",ohlc:{open:126,high:121,low:119,close:124}},
 {label:"Wed 13",ohlc:{open:124,high:136,low:118,close:130}},
 {label:"Thu 14",ohlc:{open:130,high:140,low:125,close:136}},
 {label:"Fri 15",ohlc:{open:136,high:139,low:117,close:121}},
 {label:"Mon 18",ohlc:{open:121,high:125,low:113,close:116}},
 {label:"Tue 19",ohlc:{open:116,high:132,low:110,close:128}},
 {label:"Wed 20",ohlc:{open:128,high:136,low:117,close:128}},
 {label:"Thu 21",ohlc:{open:128,high:141,low:123,close:138}},
 {label:"Fri 22",ohlc:{open:138,high:147,low:131,close:142}}
];

const extraCloses=[138,145,149,146,141,133,138,152,149,156,155,163,160,170,166];
const extendedSessions=[...sessions,...extraCloses.map((close,i)=>{
 const open=i===0?142:extraCloses[i-1];
 return {label:"Day "+(i+16),ohlc:{open,close,high:Math.max(open,close)+3+i%4,low:Math.min(open,close)-3-(i+1)%4}};
})];

export default function CandleDemo(){
 return <CandlestickChart title="Synthetic trading sessions" description="Wicks show the high–low range. The body shows the opening and closing values. This 30-session sample leaves gaps for a missing and an invalid reading."
   categoryLabel="Session" valueLabel="Price (demo units)" data={extendedSessions}/>;
}
