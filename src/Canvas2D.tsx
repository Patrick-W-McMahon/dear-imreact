import {useEffect,useMemo,useRef,type CSSProperties,type MouseEvent} from "react";

export interface Canvas2DRect {x:number;y:number;width:number;height:number}
export interface Canvas2DAnimation {
  frames:readonly Canvas2DRect[];
  framesPerSecond:number;
  /** By default the animation repeats. */
  loop?:boolean;
}
export interface Canvas2DSprite extends Canvas2DRect {
  id:string;
  /** Load or create this source in the host; Canvas2D accepts no asset URLs. */
  source:CanvasImageSource;
  crop?:Canvas2DRect;
  layer?:number;
  opacity?:number;
  interactive?:boolean;
  animations?:Readonly<Record<string,Canvas2DAnimation>>;
  animation?:string;
}
export interface Canvas2DHit {id:string;x:number;y:number}
export interface Canvas2DProps {
  label:string;
  /** Logical scene dimensions; CSS size is independent. */
  width:number;
  height:number;
  sprites:readonly Canvas2DSprite[];
  paused?:boolean;
  /** Change this after updating a mutable host-owned source in place. */
  revision?:number;
  onHit?:(hit:Canvas2DHit,event:MouseEvent<HTMLCanvasElement>)=>void;
  className?:string;
  style?:CSSProperties;
}

const dimension=(value:number)=>Number.isFinite(value)?Math.min(8192,Math.max(1,value)):1;
const finite=(value:number|undefined,fallback:number)=>typeof value==="number"&&Number.isFinite(value)?value:fallback;
const valid=(rect:Canvas2DRect)=>[rect.x,rect.y,rect.width,rect.height].every(Number.isFinite)&&rect.width>0&&rect.height>0;
function fit(boxWidth:number,boxHeight:number,width:number,height:number){
  const scale=Math.min(boxWidth/width,boxHeight/height);
  return {scale,x:(boxWidth-width*scale)/2,y:(boxHeight-height*scale)/2};
}
function ready(source:CanvasImageSource){
  if("naturalWidth" in source)return source.complete&&source.naturalWidth>0;
  if("readyState" in source)return source.readyState>=2;
  return true;
}
function animationFor(sprite:Canvas2DSprite){
  const {animations,animation}=sprite;
  if(!animation||!animations||!Object.hasOwn(animations,animation))return;
  const value=animations[animation];
  return value.frames.length&&value.framesPerSecond>0&&Number.isFinite(value.framesPerSecond)?value:undefined;
}

/** A fit-to-box sprite viewer. Scene and image ownership stay with the host. */
export function Canvas2D({label,width,height,sprites,paused=false,revision,onHit,className,style}:Canvas2DProps){
  const canvas=useRef<HTMLCanvasElement>(null);
  const elapsed=useRef(0);
  const clips=useRef(new Map<string,{name:string;start:number}>());
  const drawn=useRef<Canvas2DSprite[]>([]);
  const w=dimension(width),h=dimension(height);
  const ordered=useMemo(()=>[...sprites].sort((a,b)=>finite(a.layer,0)-finite(b.layer,0)),[sprites]);

  useEffect(()=>{
    const node=canvas.current;
    if(!node)return;
    const doc=node.ownerDocument,win=doc.defaultView,ctx=node.getContext("2d");
    if(!win||!ctx)return;
    const motion=win.matchMedia("(prefers-reduced-motion: reduce)");
    let frame=0,last:number|undefined,stopped=false;
    const activeIds=new Set<string>();
    for(const item of ordered){
      if(!item.animation||!animationFor(item))continue;
      activeIds.add(item.id);
      if(clips.current.get(item.id)?.name!==item.animation)clips.current.set(item.id,{name:item.animation,start:elapsed.current});
    }
    for(const id of clips.current.keys())if(!activeIds.has(id))clips.current.delete(id);

    function draw(now?:number){
      if(stopped||!node||!win||!ctx)return;
      const active=!paused&&!motion.matches&&!doc.hidden;
      if(now!==undefined&&active&&last!==undefined)elapsed.current+=Math.max(0,now-last);
      if(now!==undefined)last=active?now:undefined;
      drawn.current=[];
      const bounds=node.getBoundingClientRect();
      if(bounds.width<=0||bounds.height<=0)return;
      const dpr=Math.min(win.devicePixelRatio||1,8192/Math.max(bounds.width,bounds.height),Math.sqrt(16_000_000/(bounds.width*bounds.height)));
      const pixelsW=Math.max(1,Math.round(bounds.width*dpr)),pixelsH=Math.max(1,Math.round(bounds.height*dpr));
      if(node.width!==pixelsW)node.width=pixelsW;
      if(node.height!==pixelsH)node.height=pixelsH;
      const transform=fit(bounds.width,bounds.height,w,h);
      const sx=node.width/bounds.width,sy=node.height/bounds.height;
      ctx.setTransform(1,0,0,1,0,0);
      ctx.clearRect(0,0,node.width,node.height);
      ctx.save();
      ctx.setTransform(transform.scale*sx,0,0,transform.scale*sy,transform.x*sx,transform.y*sy);
      ctx.beginPath();
      ctx.rect(0,0,w,h);
      ctx.clip();
      let playing=false;
      for(const item of ordered){
        const opacity=Math.max(0,Math.min(1,finite(item.opacity,1)));
        if(!valid(item)||opacity===0||!ready(item.source))continue;
        let crop=item.crop;
        const animation=animationFor(item),clip=clips.current.get(item.id);
        if(animation&&clip){
          const length=animation.frames.length,fps=Math.min(60,animation.framesPerSecond);
          const step=Math.floor((elapsed.current-clip.start)*fps/1000);
          crop=animation.frames[animation.loop===false?Math.min(length-1,step):step%length];
          if(length>1&&(animation.loop!==false||step<length-1))playing=true;
        }
        if(crop&&!valid(crop))continue;
        try{
          ctx.globalAlpha=opacity;
          if(crop)ctx.drawImage(item.source,crop.x,crop.y,crop.width,crop.height,item.x,item.y,item.width,item.height);
          else ctx.drawImage(item.source,item.x,item.y,item.width,item.height);
          drawn.current.push(item);
        }catch{
          // A host-owned image/video can still be loading or can have been closed.
        }
      }
      ctx.restore();
      if(playing&&active&&!frame)frame=win.requestAnimationFrame(tick);
    }

    function tick(now:number){frame=0;draw(now);}
    function resync(){
      if(frame&&win)win.cancelAnimationFrame(frame);
      frame=0;
      last=undefined;
      draw();
    }
    const resize=typeof ResizeObserver!=="undefined"?new ResizeObserver(()=>draw()):undefined;
    resize?.observe(node);
    win.addEventListener("resize",resync);
    motion.addEventListener("change",resync);
    doc.addEventListener("visibilitychange",resync);
    const sources=[...new Set(ordered.map(item=>item.source))].filter((source):source is CanvasImageSource&EventTarget=>
      typeof (source as Partial<EventTarget>).addEventListener==="function");
    const sourceChanged=()=>draw();
    for(const source of sources){
      source.addEventListener("load",sourceChanged);
      source.addEventListener("loadeddata",sourceChanged);
    }
    draw();
    return ()=>{
      stopped=true;
      if(frame)win.cancelAnimationFrame(frame);
      resize?.disconnect();
      win.removeEventListener("resize",resync);
      motion.removeEventListener("change",resync);
      doc.removeEventListener("visibilitychange",resync);
      for(const source of sources){
        source.removeEventListener("load",sourceChanged);
        source.removeEventListener("loadeddata",sourceChanged);
      }
    };
  },[ordered,w,h,paused,revision]);

  function hit(event:MouseEvent<HTMLCanvasElement>){
    if(!onHit)return;
    const bounds=event.currentTarget.getBoundingClientRect();
    if(bounds.width<=0||bounds.height<=0)return;
    const transform=fit(bounds.width,bounds.height,w,h);
    const x=(event.clientX-bounds.left-transform.x)/transform.scale;
    const y=(event.clientY-bounds.top-transform.y)/transform.scale;
    if(x<0||x>=w||y<0||y>=h)return;
    for(let i=drawn.current.length-1;i>=0;i--){
      const item=drawn.current[i];
      if(item.interactive&&x>=item.x&&x<item.x+item.width&&y>=item.y&&y<item.y+item.height){
        onHit({id:item.id,x,y},event);
        return;
      }
    }
  }

  return <canvas ref={canvas} role="img" aria-label={label} width={Math.round(w)} height={Math.round(h)}
    className={["di-canvas-2d",className].filter(Boolean).join(" ")} onClick={onHit?hit:undefined}
    style={{display:"block",width:"100%",aspectRatio:w+" / "+h,height:"auto",...style}}>{label}</canvas>;
}
