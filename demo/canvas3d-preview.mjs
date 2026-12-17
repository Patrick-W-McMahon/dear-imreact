import React,{useEffect,useMemo,useRef,useState} from "react";
import {createRoot} from "react-dom/client";
import {Canvas3D,nextCanvas3DClip} from "dear-imreact";
const h=React.createElement, path="./canvas3d-media/";
const models=[
  {id:"skull",name:"Talking Skull",file:"skull.glb",kind:"gltf",fit:"full"},
  {id:"robot",name:"Expressive Robot",file:"robot-expressive.glb",kind:"gltf",fit:"full",idle:"Idle"},
  {id:"fox",name:"Fox",file:"fox.glb",kind:"gltf",fit:"full",rotate:-55,idle:"Survey"},
  {id:"shibu",name:"Darkness Shibu",file:"darkness-shibu.vrm",kind:"vrm",fit:"upper"}
];
function Demo(){
  const [chosen,setChosen]=useState(models[0]),[info,setInfo]=useState(null),[speech,setSpeech]=useState(false);
  const [telemetry,update]=useState({playing:false,time:0,duration:0});
  const [error,setError]=useState("");
  const live=useRef(null), serial=useRef(0);
  const choose=m=>{if(m===chosen)return;setInfo(null);setError("");setSpeech(false);update({playing:false,time:0,duration:0});setChosen(m);};
  const createRenderer=useMemo(()=>stage=>{
    let alive=true,currentSize,currentSignals,frame,lastUpdate=0,as=null,completed=0,settings={};
    const renderer=Object.create(window.canvas3DSkyNetRenderer);
    const voice={state:"idle",level:0,bands:[]};
    const T=window.SkyNetThree.THREE;
    const ctx={stage,view:{model:chosen.file,fit:chosen.fit,rotate:chosen.rotate||0},caps:{kind:chosen.kind},settings,voice,
      pointer:{x:0,y:0},url:n=>new URL(path+n,location.href).href,status(){},emit(){}};
    const key=++serial.current;
    function report(){
      const a=renderer.current;
      if(alive)update({playing:!!a&&!a.paused&&a.isRunning(),time:a?.time??0,duration:a?.getClip().duration??0});
    }
    function play(name,loop=false){
      const c=renderer.clips[name];if(!c)return false;
      renderer.mixer.stopAllAction();
      const a=renderer.mixer.clipAction(c);a.reset();a.setLoop(loop?T.LoopRepeat:T.LoopOnce,loop?Infinity:1);
      a.clampWhenFinished=!loop;a.timeScale=as?.speed??1;a.play();renderer.current=a;renderer.playing=true;report();return true;
    }
    function idle(){
      renderer.mixer.stopAllAction();renderer.current=null;renderer.playing=false;
      if(chosen.idle&&renderer.clips[chosen.idle])play(chosen.idle,true);
      else if(chosen.id==="skull")renderer.expression({name:"jawOpen",weight:0});
      report();
    }
    const actionChange=next=>{
      const old=as;as=next;
      if(old&&JSON.stringify(old.action)===JSON.stringify(next.action)){if(renderer.current)renderer.current.timeScale=next.speed;return;}
      completed=0;
      if(next.action.kind==="static"){renderer.mixer.stopAllAction();renderer.current=null;renderer.playing=false;report();}
      else if(next.action.kind==="idle")idle();
      else play(next.action.id);
    };
    const finish=e=>{
      if(e.action!==renderer.current||as?.action.kind!=="clip")return;
      const n=nextCanvas3DClip(Object.keys(renderer.clips),e.action.getClip().name,as.repeat,++completed);
      if(n)play(n); else report();
    };
    renderer.loop=function(){
      const tick=()=>{
        if(!alive)return;
        const dts=Math.min(.1,this.clock.getDelta()),t=this.clock.elapsedTime;
        Object.assign(voice,currentSignals?.speech??{state:"idle",level:0});
        if(voice.state==="speaking")voice.level*=.75+.22*Math.sin(t*13);
        this.mixer.update(dts);
        if(!this.playing&&as?.action.kind!=="static")this.breathe(t);
        this.applyCamera(dts);this.applyFace(dts,t);if(this.vrm)this.vrm.update(dts);
        this.renderer.render(this.scene,this.camera);
        if(t-lastUpdate>.11){lastUpdate=t;report();}
        frame=requestAnimationFrame(tick);
      };
      tick();
    };
    renderer.load(ctx).then(caps=>{
      if(!alive){renderer.renderer.dispose();return;}
      renderer.mixer.addEventListener("finished",finish);
      live.current={
        key,renderer,actionChange,idle,
        replay(s){as=s;completed=0;if(s.action.kind==="clip")play(s.action.id);},
        seek(n){if(renderer.current){renderer.current.time=n;renderer.mixer.update(0);report();}},
        playing(on){const a=renderer.current;if(!a)return;if(on&&a.time>=a.getClip().duration&&as?.action.kind==="clip")play(a.getClip().name);else a.paused=!on;report();}
      };
      if(currentSize){renderer.renderer.setPixelRatio(currentSize.pixelRatio);renderer.resize(currentSize.width,currentSize.height);}
      setInfo(caps);
      document.body.dataset.model=chosen.id;
      if(chosen.id==="fox")idle();
      if(new URLSearchParams(location.search).has("qa")){
        let ok=false;
        if(chosen.id==="skull"){
          const w=()=>renderer.morphMeshes("jawOpen").every(x=>x.mesh.morphTargetInfluences[x.index]>.95);
          renderer.expression({name:"jawOpen",weight:1});for(let i=0;i<50;i++)renderer.applyFace(.016,i*.016);
          ok=w();idle();for(let i=0;i<50;i++)renderer.applyFace(.016,i*.016);
          ok=ok&&renderer.morphMeshes("jawOpen").every(x=>x.mesh.morphTargetInfluences[x.index]<.02);
        }else if(chosen.id==="shibu")ok=!!renderer.vrm;
        else {const clip=caps.animations[0];ok=!!clip&&play(clip.name);renderer.mixer.update(.12);ok=ok&&renderer.current.time>0;}
        document.body.dataset.qa=ok?"pass":"failed";
        navigator.sendBeacon("./qa-result?model="+chosen.id+"&status="+(ok?"pass":"failed"));
      }
    }).catch(e=>{if(alive){setError(e.message);document.body.dataset.qa="failed";if(new URLSearchParams(location.search).has("qa"))navigator.sendBeacon("./qa-result?model="+chosen.id+"&status=failed&error="+encodeURIComponent(e.message));}});
    return {update(v,size,signals){
      Object.assign(settings,{cam_yaw:v.yaw,cam_pitch:v.pitch,cam_zoom:v.zoom,cam_x:v.x,cam_y:v.y,cam_z:v.z,
        cam_fov:v.fov,cam_grid:v.grid,cam_free:v.free,cam_spin:v.spin,cam_light:v.light,cam_light_angle:v.lightAngle});
      currentSignals=signals;
      const resized=!currentSize||size.width!==currentSize.width||size.height!==currentSize.height||size.pixelRatio!==currentSize.pixelRatio;
      currentSize=size;
      if(resized&&renderer.camera){renderer.renderer.setPixelRatio(size.pixelRatio);renderer.resize(size.width,size.height);}
    },
    dispose(){
      alive=false;cancelAnimationFrame(frame);if(live.current?.key===key)live.current=null;
      renderer.mixer?.removeEventListener("finished",finish);renderer.mixer?.stopAllAction();
      const geometries=new Set(), materials=new Set(), textures=new Set();
      renderer.scene?.traverse(o=>{if(o.geometry)geometries.add(o.geometry);
        const arr=Array.isArray(o.material)?o.material:[o.material];
        for(const m of arr)if(m){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}});
      textures.forEach(x=>x.dispose());materials.forEach(x=>x.dispose());geometries.forEach(x=>x.dispose());
      renderer.renderer?.dispose();renderer.renderer?.forceContextLoss();renderer.renderer?.domElement.remove();
    }};
  },[chosen]);
  useEffect(()=>{const m=models.find(m=>m.id===new URLSearchParams(location.search).get("model"));if(m&&m!==models[0])choose(m);},[]);
  const isSkull=chosen.id==="skull";
  const clips=info?.animations.map(c=>({id:c.name,label:c.name}))??[];
  return h(React.Fragment,null,
    h("nav",null,h("label",null,"Model ",h("select",{value:chosen.id,onChange:e=>choose(models.find(m=>m.id===e.target.value))},models.map(m=>h("option",{key:m.id,value:m.id},m.name)))),
      isSkull?h(React.Fragment,null,
        h("button",{type:"button",disabled:!info,onClick:()=>live.current?.renderer.expression({name:"jawOpen",weight:1})},"Jaw Open"),
        h("button",{type:"button",disabled:!info,onClick:()=>live.current?.idle()},"Idle")):null,
      isSkull||chosen.id==="shibu"?h("button",{type:"button",disabled:!info,"aria-pressed":speech,onClick:()=>setSpeech(v=>!v)},"Speech demo"):null),
    h(Canvas3D,{key:chosen.id,label:chosen.name,createRenderer,defaultView:{grid:false},features:{inspector:false,annotations:false},
      onError:e=>setError(String(e)),avatarSignals:{speech:{state:speech?"speaking":"idle",level:speech?.9:0}},
      actions:info&&!isSkull?{clips,idle:true,onChange:s=>live.current?.actionChange(s),onReplay:s=>live.current?.replay(s)}:undefined,
      transport:telemetry.duration>0?{...telemetry,onSeek:t=>live.current?.seek(t),onPlayChange:p=>live.current?.playing(p)}:undefined}),
    h("p",{className:"note",role:"status"},error||(!info?"Loading model…":"Drag to orbit, right-drag to pan. The speech demo uses synthetic signals, not your microphone.")),
    h("p",{className:"note"},h("a",{href:"./canvas3d-media/CREDITS.md",target:"_blank",rel:"noopener"},"Model credits and licenses")));
}
createRoot(document.getElementById("root")).render(h(Demo));
