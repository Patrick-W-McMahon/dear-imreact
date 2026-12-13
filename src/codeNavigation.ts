export const MAX_MINIMAP_SAMPLES=96;
/** Logical starts; count CRLF as one break. The source is never normalized here. */
export function lineStarts(value:string){
 const offsets=[0], breaks=/\r\n|[\r\n]/g;
 let match:RegExpExecArray|null;
 while((match=breaks.exec(value)))offsets.push(match.index+match[0].length);
 return offsets;
}
/** Sample, rather than drawing per-line DOM or measuring every line. */
export function minimapPath(value:string,starts:readonly number[]){
 const samples=Math.min(MAX_MINIMAP_SAMPLES,starts.length);
 let path="";
 for(let i=0;i<samples;i++){
  const line=Math.floor(i*starts.length/samples),start=starts[line]!;
  const end=starts[line+1]??value.length;
  let head=start;
  while(head<end&&head<start+32&&(value[head]===" "||value[head]==="\t"))head++;
  let tail=end;
  while(tail>head&&(value[tail-1]==="\r"||value[tail-1]==="\n"))tail--;
  if(tail===head)continue;
  const x=4+Math.min(26,head-start),y=(i+.5)*100/samples;
  path+="M"+x+" "+y.toFixed(2)+"h"+Math.min(95-x,Math.max(2,tail-head))+" ";
 }
 return path;
}
export const clampUnit=(n:number)=>Math.max(0,Math.min(1,n));
