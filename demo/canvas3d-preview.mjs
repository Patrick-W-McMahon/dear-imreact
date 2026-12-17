import React,{useEffect,useMemo,useRef,useState} from "react";
import {createRoot} from "react-dom/client";
import {Canvas3D,nextCanvas3DClip,createCanvas3DFloorGuide} from "dear-imreact";
import {supportsCanvas3DVR,createCanvas3DXR} from "./canvas3d-xr.mjs";
import {createCanvas3DEnvironment} from "./canvas3d-environment.mjs";
const h=React.createElement, path="./canvas3d-media/";
const svgTexture=s=>"data:image/svg+xml;charset=utf-8,"+encodeURIComponent(s);
const skyPresets={
  gradient:{label:"Studio gradient"},
  daylight:{label:"Daylight clouds",textureUrl:path+"sky-daylight.jpg"},
  sunset:{label:"Amber sunset",textureUrl:path+"sky-sunset.jpg"},
  night:{label:"Starry night",textureUrl:path+"sky-starry-night.jpg"},
};
function tile(body){return svgTexture('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128">'+body+'</svg>');}
const groundPresets={
  solid:{label:"Photo concrete",color:"#fff",repeat:10,textureUrl:path+"floor-concrete.jpg"},
  concrete:{label:"Concrete tiles",color:"#fff",repeat:12,textureUrl:tile('<path fill="#75818a" d="M0 0h128v128H0z"/><path fill="#66727b" d="M0 0h64v64H0zm64 64h64v64H64z"/><path stroke="#8a98a1" stroke-width="1" d="M0 .5h128M.5 0v128M0 64h128M64 0v128"/>')},
  timber:{label:"Varnished wood",color:"#fff",repeat:8,textureUrl:path+"floor-timber.jpg"},
  sand:{label:"Beach sand",color:"#fff",repeat:9,textureUrl:path+"floor-sand.jpg"},
};
const demoFloorGuide={grid:{},axes:{}};
const demoLights={replaceDefault:true,lights:[
  {type:"ambient",color:"#daeaff",intensity:.85},
  {type:"directional",color:"#ffe5ce",intensity:1.6,position:[3,4,3]},
  {type:"point",color:"#8cbfff",intensity:3.2,position:[-2,2,-2],distance:8},
]};

const params=new URLSearchParams(location.search);
const external=params.get("controls")==="external";
const environmentDemo=!external&&params.get("scene")==="environment";
const compactWidgetNames={nextButton:"Next",seekBar:"Progress",wheelZoom:"Wheel zoom",orbit:"Orbit",pan:"Pan"};
const widgetLabels=[
  ["playButton","Play"],["nextButton","Next action"],["actionsButton","Actions"],["seekBar","Progress bar"],
  ["toolMenu","Settings"],["help","Help"],["theater","Theater"],["fullscreen","Fullscreen"],["vr","VR"],["gizmo","Axis gizmo"],["wheelZoom","Wheel zoom"],["orbit","Left-drag orbit"],["pan","Right-drag pan"],
];
const models=[
  {id:"skull",name:"Talking Skull",file:"skull.glb",kind:"gltf",fit:"full"},
  {id:"robot",name:"Expressive Robot",file:"robot-expressive.glb",kind:"gltf",fit:"full",idle:"Idle"},
  {id:"fox",name:"Fox",file:"fox.glb",kind:"gltf",fit:"full",rotate:-55,idle:"Survey"},
  {id:"shibu",name:"Darkness Shibu",file:"darkness-shibu.vrm",kind:"vrm",fit:"upper"}
];
function Demo(){
  const [chosen,setChosen]=useState(()=>models.find(m=>m.id===(params.get("model")||(environmentDemo?"fox":"skull")))??models[0]),[info,setInfo]=useState(null),[speech,setSpeech]=useState(false);
  const [telemetry,update]=useState({playing:false,time:0,duration:0});
  const [error,setError]=useState("");
  const [widgets,setWidgets]=useState({});
  const [sky,setSky]=useState(environmentDemo?"daylight":"off"),[ground,setGround]=useState(environmentDemo?"concrete":"off"),[lights,setLights]=useState(false);
  const environment=useMemo(()=>sky!=="off"||ground!=="off"?{
    sky:skyPresets[sky]||false,
    ground:groundPresets[ground]||false,
  }:undefined,[sky,ground]);
  const [toolbarStyle,setToolbarStyle]=useState("bordered"),[vrSupported,setVrSupported]=useState(false);
  useEffect(()=>{
    const xr=navigator.xr;
    let alive=true;
    const check=()=>supportsCanvas3DVR(xr).then(supported=>{if(alive)setVrSupported(supported);});
    check();xr?.addEventListener("devicechange",check);
    return ()=>{alive=false;xr?.removeEventListener("devicechange",check);};
  },[]);
  const live=useRef(null), serial=useRef(0), commands=useRef(null);
  const [hudView,setHudView]=useState({yaw:0,pitch:0,zoom:1,x:0,y:0,z:0});
  const f=(n,d=2)=>Number(n).toFixed(d);
  const labels=external?[]:[{id:"controls",position:"top-left",text:"Drag to orbit · Right-drag to pan · Scroll to zoom"},{id:"camera",position:"bottom-left",text:"Turn "+f(hudView.yaw,0)+"° · Tilt "+f(hudView.pitch,0)+"° · Zoom "+f(hudView.zoom)+" · X "+f(hudView.x)+" Y "+f(hudView.y)+" Z "+f(hudView.z)}];
  useEffect(()=>{for(const label of labels)commands.current?.setTextOverlay(label);},[hudView,chosen]);
  const choose=m=>{if(m===chosen)return;setInfo(null);setError("");setSpeech(false);update({playing:false,time:0,duration:0});setChosen(m);};
  const createRenderer=useMemo(()=>stage=>{
    let alive=true,currentSize,currentSignals,frame,lastUpdate=0,as=null,completed=0,settings={};
    const renderer=Object.create(window.canvas3DSkyNetRenderer);
    const voice={state:"idle",level:0,bands:[]};
    const T=window.SkyNetThree.THREE;
    let sceneAdapter=null, floorAdapter=null, sceneOptions, currentView, groundY=0, groundSize=16, floorOrigin=[0,0,0];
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
      if(next.action.kind==="static"){idle(); if(chosen.idle){renderer.mixer.stopAllAction();renderer.current=null;renderer.playing=false;report();}}
      else if(next.action.kind==="idle")idle();
      else if(chosen.id==="skull"&&next.action.id==="jaw-open")renderer.expression({name:"jawOpen",weight:1});
      else play(next.action.id);
    };
    const finish=e=>{
      if(e.action!==renderer.current||as?.action.kind!=="clip")return;
      const n=nextCanvas3DClip(Object.keys(renderer.clips),e.action.getClip().name,as.repeat,++completed);
      if(n)play(n); else report();
    };
    let xrBridge=null, xrActive=false, rig=null, desktopPose=null, disposeTask=null;
    function draw(){
      if(!alive)return;
      const dts=Math.min(.1,renderer.clock.getDelta()),t=renderer.clock.elapsedTime;
      Object.assign(voice,currentSignals?.speech??{state:"idle",level:0});
      if(voice.state==="speaking")voice.level*=.75+.22*Math.sin(t*13);
      renderer.mixer.update(dts);
      if(!renderer.playing&&as?.action.kind!=="static")renderer.breathe(t);
      if(!xrActive)renderer.applyCamera(dts);
      renderer.applyFace(dts,t);if(renderer.vrm)renderer.vrm.update(dts);
      renderer.renderer.render(renderer.scene,renderer.camera);
      if(t-lastUpdate>.11){lastUpdate=t;report();}
    }
    function tick(){if(!alive||xrActive)return;draw();frame=requestAnimationFrame(tick);}
    renderer.loop=tick;
    const prepareXR=()=>{
      const cam=renderer.camera, target=renderer.base.target;
      desktopPose={position:cam.position.clone(),orientation:cam.quaternion.clone(),parent:cam.parent};
      cancelAnimationFrame(frame);xrActive=true;
      rig=new T.Group();
      rig.position.copy(target);rig.position.z+=renderer.base.dist;
      renderer.scene.add(rig);rig.add(cam);cam.position.set(0,0,0);cam.quaternion.identity();rig.updateMatrixWorld(true);
    };
    const restoreXR=()=>{
      const cam=renderer.camera;
      if(rig){rig.remove(cam);rig.removeFromParent();rig=null;}
      if(desktopPose){
        desktopPose.parent?.add(cam);
        cam.position.copy(desktopPose.position);cam.quaternion.copy(desktopPose.orientation);cam.updateMatrixWorld(true);
      }
      desktopPose=null;xrActive=false;
      if(alive){
        if(currentSize){renderer.renderer.setPixelRatio(currentSize.pixelRatio);renderer.resize(currentSize.width,currentSize.height);}
        frame=requestAnimationFrame(tick);
      }
    };
    renderer.load(ctx).then(caps=>{
      if(!alive){renderer.renderer.dispose();return;}
      renderer.mixer.addEventListener("finished",finish);
      xrBridge=createCanvas3DXR({xr:navigator.xr,renderer:renderer.renderer,frame:draw,prepare:prepareXR,restore:restoreXR});
      live.current={
        key,renderer,actionChange,idle,enterVR:()=>xrBridge.enter(),
        replay(s){as=s;completed=0;if(s.action.kind==="clip")play(s.action.id);},
        seek(n){if(renderer.current){renderer.current.time=n;renderer.mixer.update(0);report();}},
        playing(on){const a=renderer.current;if(!a)return;if(on&&a.time>=a.getClip().duration&&as?.action.kind==="clip")play(a.getClip().name);else a.paused=!on;report();}
      };
      if(currentSize){renderer.renderer.setPixelRatio(currentSize.pixelRatio);renderer.resize(currentSize.width,currentSize.height);}
      const bounds=new T.Box3().setFromObject(renderer.root), extent=bounds.getSize(new T.Vector3());
      const rawSpan=Math.max(extent.x,extent.y,extent.z);
      if(Number.isFinite(rawSpan)&&rawSpan>8){
        renderer.root.scale.multiplyScalar(1.6/rawSpan);
        renderer.root.updateMatrixWorld(true);
        renderer.frame(chosen.fit);
        renderer.cam=null;
        bounds.setFromObject(renderer.root);
      }
      bounds.getSize(extent);
      groundSize=Math.max(16,Math.max(extent.x,extent.z)*24);
      groundY=bounds.min.y-.005;
      const center=bounds.getCenter(new T.Vector3());floorOrigin=[center.x,bounds.min.y+.002,center.z];
      updateScene();updateFloor();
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
        requestAnimationFrame(()=>requestAnimationFrame(async()=>{
          if(!alive)return;
          const stage=document.querySelector(".di-canvas3d-stage");
          const bar=stage?.querySelector(".di-canvas3d-overlay");
          const gear=bar?.querySelector('summary[aria-label="Viewer settings"]');
          const full=bar?.querySelector('.di-canvas3d-overlay-end button[aria-label="Fullscreen"]');
          let toolbar=false, problem="missing viewport, icon or settings";
          if(stage&&bar&&gear&&full){
            const viewport=stage.getBoundingClientRect(), icon=full.getBoundingClientRect();
            gear.click();
            const panel=gear.nextElementSibling.getBoundingClientRect();
            const upward=gear.parentElement.open&&panel.bottom<=gear.getBoundingClientRect().top&&panel.top>=viewport.top;
            gear.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true,cancelable:true}));
            problem=JSON.stringify({upward,open:gear.parentElement.open,focused:document.activeElement===gear,panelTop:panel.top,panelBottom:panel.bottom,gearTop:gear.getBoundingClientRect().top,viewportTop:viewport.top,viewportBottom:viewport.bottom,iconRight:icon.right,viewportRight:viewport.right,iconBottom:icon.bottom});
            toolbar=upward&&!gear.parentElement.open&&document.activeElement===gear&&icon.right<=viewport.right&&icon.bottom<=viewport.bottom&&viewport.bottom-icon.bottom<20;
          }
          if(!external) {
            const settleFloor=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
            const sceneHas=type=>renderer.scene.children.some(node=>node.type===type&&node.visible);
            const floor=commands.current;
            const textReadout=stage?.querySelector('.di-canvas3d-text-overlay[data-position="bottom-left"]');
            const leftHint=stage?.querySelector('.di-canvas3d-text-overlay[data-position="top-left"]');
            floor?.setHudText("qa-xy",21,36,"<test>");await settleFloor();
            const xy=stage?.querySelector('[data-text-overlay-id="qa-xy"]');
            const xyOk=xy?.style.left==="21px"&&xy?.style.top==="36px"&&xy.textContent==="<test>"&&!xy.querySelector("test");
            floor?.removeTextOverlay("qa-xy");await settleFloor();
            const metadata=xyOk&&!stage?.querySelector('[data-text-overlay-id="qa-xy"]')&&leftHint?.textContent.includes("Scroll")&&textReadout?.textContent.includes("Zoom")&&getComputedStyle(textReadout).pointerEvents==="none";
            toolbar=toolbar&&metadata;if(!metadata)problem="text overlays missing";
            floor?.setView({grid:true,floorAxes:false});await settleFloor();
            const gridOnly=sceneHas("GridHelper")&&!sceneHas("AxesHelper");
            floor?.setView({grid:false,floorAxes:true});await settleFloor();
            const axesOnly=sceneHas("AxesHelper")&&!sceneHas("GridHelper");
            floor?.setView({grid:false,floorAxes:false});await settleFloor();
            const floorHidden=!sceneHas("AxesHelper")&&!sceneHas("GridHelper");
            toolbar=toolbar&&gridOnly&&axesOnly&&floorHidden;
            if(!gridOnly||!axesOnly||!floorHidden)problem="floor guides are not independently switchable";
            const right=stage?.querySelector('.di-canvas3d-gizmo button[aria-label="Right view (X)"]');
            const previous=right?.style.left;
            right?.click();
            await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
            const angle=commands.current?.getView();
            const axes=!!right&&angle?.yaw===90&&angle?.pitch===0&&right.style.left!==previous&&textReadout.textContent.includes("Turn 90");
            toolbar=toolbar&&axes;
            if(!axes)problem="axis gizmo did not turn the camera";
            const style=document.querySelector("[data-toolbar-style-demo]");
            const icons=[...bar.querySelectorAll(".di-canvas3d-overlay-end > button, .di-canvas3d-overlay-end > details > summary")];
            const equal=()=>icons.length===4&&icons.every(x=>x.offsetWidth===icons[0].offsetWidth&&x.offsetHeight===icons[0].offsetHeight&&x.offsetWidth===x.offsetHeight);
            const bordered=equal()&&icons.every(x=>parseFloat(getComputedStyle(x).borderTopWidth)>0);
            const focusGlow=async()=>{
              const icon=icons.at(-1);
              if(!icon)return false;
              icon.focus({focusVisible:true});
              await new Promise(resolve=>setTimeout(resolve,180));
              return icon.matches(":focus-visible")&&getComputedStyle(icon.querySelector("svg")).filter.includes("drop-shadow");
            };
            const borderedGlow=await focusGlow();
            if(style){
              style.value="borderless";style.dispatchEvent(new Event("change",{bubbles:true}));
              await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
            }
            const borderless=bar.dataset.toolbarStyle==="borderless"&&equal()&&icons.every(x=>parseFloat(getComputedStyle(x).borderTopWidth)===0);
            const borderlessGlow=await focusGlow();
            toolbar=toolbar&&bordered&&borderless&&borderedGlow&&borderlessGlow;
            if(!bordered||!borderless||!borderedGlow||!borderlessGlow)problem="toolbar styles, sizes, or keyboard glow";
            const actionButton=stage.querySelector(".di-canvas3d-actions > button");
            actionButton?.click();
            const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
            await nextFrame();
            const actionPanel=stage.querySelector(".di-canvas3d-action-panel");
            const repeat=actionPanel?.querySelectorAll('[aria-label="Repeat"] button');
            const speeds=actionPanel?.querySelectorAll('[aria-label="Playback speed"] button');
            const list=actionPanel?.querySelector(".di-canvas3d-action-list");
            const actionShape=!!list&&repeat.length===3&&speeds.length===4&&[...repeat].every(button=>button.querySelector("svg"))&&getComputedStyle(list).overflowY==="auto";
            repeat?.[2]?.click(); await nextFrame();
            speeds?.[3]?.click(); await nextFrame();
            list?.querySelectorAll("button")[1]?.click(); await nextFrame();
            const actionState=commands.current?.getAction();
            const actionWorked=actionShape&&actionState?.repeat==="all"&&actionState.speed===2&&actionState.action.kind==="idle";
            if(chosen.id!=="skull"&&caps.animations.length){
              const row=stage.querySelector(".di-canvas3d-transport-inline");
              const order=row&&[...row.children].slice(0,4).map(x=>x.getAttribute("aria-label")||x.className);
              const next=row?.querySelector('[aria-label="Next action"]');
              next?.click(); await nextFrame();
              const expected=caps.animations[0].name;
              const hasClip=renderer.current?.getClip().name===expected;
              const pause=row?.querySelector('[aria-label="Pause"]');
              pause?.click(); await nextFrame();
              const canPause=!!pause&&renderer.current?.paused===true;
              const playBar=order&&/^(Play|Pause)$/.test(order[0])&&order.slice(1).join("|")==="Next action|di-canvas3d-actions|Animation position";
              if(!playBar||!hasClip||!canPause){toolbar=false;problem="play, next action, or progress bar";}
            }

            toolbar=toolbar&&actionWorked;
            if(!actionWorked)problem="actions menu layout, repeat, speed, or action selection";
            const zoomBefore=commands.current?.getView().zoom;
            const event=new WheelEvent("wheel",{deltaY:-100,bubbles:true,cancelable:true});
            stage.dispatchEvent(event);await nextFrame();
            const zoomed=event.defaultPrevented&&commands.current?.getView().zoom>zoomBefore;
            const wheelToggle=document.querySelector('[data-widget="wheelZoom"]');
            wheelToggle?.click();await nextFrame();
            const lockedBefore=commands.current?.getView().zoom;
            const lockedEvent=new WheelEvent("wheel",{deltaY:-100,bubbles:true,cancelable:true});
            stage.dispatchEvent(lockedEvent);await nextFrame();
            const wheelLocked=!!wheelToggle&&!lockedEvent.defaultPrevented&&commands.current?.getView().zoom===lockedBefore;
            commands.current?.setView({zoom:lockedBefore+.1});await nextFrame();
            const hostCanZoom=commands.current?.getView().zoom>lockedBefore;
            wheelToggle?.click();await nextFrame();
            const gizmoToggle=document.querySelector('[data-widget="gizmo"]');
            gizmoToggle?.click();await nextFrame();
            const hidden=!!gizmoToggle&&!stage.querySelector(".di-canvas3d-gizmo")&&!!stage.querySelector(".di-canvas3d-overlay");
            gizmoToggle?.click();await nextFrame();
            const restored=!!stage.querySelector(".di-canvas3d-gizmo");
            toolbar=toolbar&&zoomed&&wheelLocked&&hostCanZoom&&hidden&&restored;
            if(!zoomed||!wheelLocked||!hostCanZoom||!hidden||!restored)problem="wheel zoom or per-widget visibility";
            const pickers=document.querySelector(".demo-pickers");
            const widgets=document.querySelector(".demo-widget-toggles");
            const sceneUI=document.querySelector(".demo-scene-options");
            const rows=new Set([...widgets.querySelectorAll("label")].map(x=>Math.round(x.getBoundingClientRect().top)));
            const pickBoxes=[...pickers.querySelectorAll("label")].map(x=>x.getBoundingClientRect());
            const wb=widgets.getBoundingClientRect(),sb=sceneUI.getBoundingClientRect();
            const viewport=stage.getBoundingClientRect(),config=document.querySelector(".demo-config").getBoundingClientRect();
            const noOverflow=document.documentElement.scrollWidth<=innerWidth+1;
            const nav=pickers.parentElement.querySelector(".demo-mode-nav"), navBox=nav?.getBoundingClientRect();
            const above=nav?.querySelectorAll("a").length===3&&navBox.bottom<=pickBoxes[0].top;
            const fit=pickBoxes.length===2&&Math.abs(pickBoxes[0].top-pickBoxes[1].top)<=1&&noOverflow&&above;
            const desktop=innerWidth>=1000?
              (rows.size===3&&viewport.right<=config.left&&Math.abs(viewport.top-config.top)<=1&&viewport.height>=330):
              (innerWidth<=440||rows.size===3)&&config.bottom<=viewport.top;
            toolbar=toolbar&&fit&&desktop;
            if(!fit||!desktop)problem=JSON.stringify({rows:[...rows],wb:wb.toJSON(),sb:sb.toJSON(),fit,noOverflow,width:innerWidth,config:config.toJSON(),viewport:viewport.toJSON()});

            if(chosen.id==="fox"){
              if(environmentDemo){
                for(let i=0;i<70&&!(renderer.scene.background?.image?.src?.endsWith("sky-daylight.jpg")&&renderer.scene.getObjectByName("canvas3d-ground")?.material.map);i++)
                  await new Promise(resolve=>setTimeout(resolve,20));
                const initialScene=renderer.scene.background?.image?.src?.endsWith("sky-daylight.jpg")&&!!renderer.scene.getObjectByName("canvas3d-ground")?.material.map;
                toolbar=toolbar&&initialScene;
                if(!initialScene)problem="dedicated environment demo initial scene";
              }
              const extent=new T.Box3().setFromObject(renderer.root).getSize(new T.Vector3());
              const span=Math.max(extent.x,extent.y,extent.z);
              const control=document.querySelector('[data-scene="ground"]');
              control.value="concrete";control.dispatchEvent(new Event("change",{bubbles:true}));await nextFrame();
              const plane=renderer.scene.getObjectByName("canvas3d-ground");
              const scaled=span>0&&span<2.5&&plane?.geometry.parameters.width>=span*10;
              control.value="off";control.dispatchEvent(new Event("change",{bubbles:true}));await nextFrame();
              toolbar=toolbar&&scaled;
              if(!scaled)problem=JSON.stringify({modelSpan:span,groundWidth:plane?.geometry.parameters.width});
            }
            if(chosen.id==="skull"){
              const scene=renderer.scene,savedSky=scene.background,stock=scene.children.filter(x=>x.isLight).map(x=>[x,x.visible]);
              const toggles=Object.fromEntries([...document.querySelectorAll("[data-scene]")].map(el=>[el.dataset.scene,el]));
              const empty=!scene.getObjectByName("canvas3d-ground")&&!scene.getObjectByName("canvas3d-lights");
              const choosePreset=(el,value)=>{el.value=value;el.dispatchEvent(new Event("change",{bubbles:true}));};
              const waitTexture=async(skyFile,groundFile)=>{
                for(let i=0;i<70;i++){
                  const s=scene.background, g=scene.getObjectByName("canvas3d-ground")?.material.map;
                  if(s?.image?.src?.endsWith(skyFile)&&(groundFile?g?.image?.src?.endsWith(groundFile):g?.image?.width===128))return [s,g];
                  await new Promise(resolve=>setTimeout(resolve,20));
                }
                return [];
              };
              choosePreset(toggles.sky,"gradient");await nextFrame();
              const skyOnly=scene.background?.image?.width===64&&!scene.getObjectByName("canvas3d-ground");
              choosePreset(toggles.ground,"solid");await nextFrame();
              const floor=scene.getObjectByName("canvas3d-ground");
              const plane=floor?.geometry.type==="PlaneGeometry"&&Math.abs(floor.rotation.x+Math.PI/2)<.001&&Math.abs(floor.position.y-groundY)<.001;
              choosePreset(toggles.sky,"sunset");choosePreset(toggles.ground,"concrete");toggles.lights.click();
              const [firstSky,firstFloor]=await waitTexture("sky-sunset.jpg");
              const firstMapped=!!firstSky&&firstFloor?.repeat.x===12;
              choosePreset(toggles.sky,"night");choosePreset(toggles.ground,"timber");
              await nextFrame();
              const [secondSky,secondFloor]=await waitTexture("sky-starry-night.jpg","floor-timber.jpg");
              choosePreset(toggles.sky,"daylight");choosePreset(toggles.ground,"sand");await nextFrame();
              const [thirdSky,thirdFloor]=await waitTexture("sky-daylight.jpg","floor-sand.jpg");
              choosePreset(toggles.ground,"solid");await nextFrame();
              const [,concreteMap]=await waitTexture("sky-daylight.jpg","floor-concrete.jpg");
              const mapped=firstMapped&&!!secondSky&&firstSky!==secondSky&&firstFloor!==secondFloor&&secondFloor?.repeat.x===8&&!!thirdSky&&!!thirdFloor&&!!concreteMap;
              const custom=scene.getObjectByName("canvas3d-lights")?.children.filter(x=>x.isLight)??[];
              const positioned=custom.length===3&&custom.some(x=>x.isDirectionalLight&&x.position.toArray().join(",")==="3,4,3")&&custom.some(x=>x.isPointLight&&x.position.toArray().join(",")==="-2,2,-2")&&stock.every(([x])=>!x.visible);
              toggles.lights.click();choosePreset(toggles.sky,"off");choosePreset(toggles.ground,"off");await nextFrame();
              const cleared=scene.background===savedSky&&!scene.getObjectByName("canvas3d-ground")&&!scene.getObjectByName("canvas3d-lights")&&stock.every(([x,visible])=>x.visible===visible);
              const sceneOk=empty&&skyOnly&&plane&&mapped&&positioned&&cleared;
              toolbar=toolbar&&sceneOk;
              if(!sceneOk)problem=JSON.stringify({empty,skyOnly,plane,mapped,positioned,cleared});
            }


          }
          if(external) {
            const button=document.querySelector("[data-external-turn]");
            const settle=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
            const before=commands.current?.getView().yaw;
            const jaw=document.querySelector("[data-external-jaw]");
            const idleButton=document.querySelector("[data-external-idle]");
            button?.click(); await settle();
            const moved=commands.current?.getView().yaw===before+30;
            jaw?.click(); await settle();
            for(let i=0;i<50;i++)renderer.applyFace(.016,i*.016);
            const jawMeshes=renderer.morphMeshes("jawOpen");
            const setJaw=commands.current?.getAction().action.id==="jaw-open"&&jawMeshes.length>0&&jawMeshes.every(x=>x.mesh.morphTargetInfluences[x.index]>.95);
            idleButton?.click(); await settle();
            for(let i=0;i<50;i++)renderer.applyFace(.016,i*.016);
            const resetJaw=commands.current?.getAction().action.kind==="idle"&&jawMeshes.every(x=>x.mesh.morphTargetInfluences[x.index]<.02);
            const sidebar=document.querySelector(".demo-config"), mode=sidebar?.querySelector(".demo-mode-nav");
            const layout=mode?.querySelector('a[aria-current="page"]')?.textContent==="External controls"&&
              !!sidebar.querySelector(".demo-external")&&(innerWidth<1000||stage.getBoundingClientRect().right<=sidebar.getBoundingClientRect().left);
            toolbar=layout&&!!stage&&!bar&&!stage.querySelector(".di-canvas3d-gizmo")&&moved&&(chosen.id!=="skull"||(setJaw&&resetJaw));
            problem=toolbar?"":"external command or hidden canvas check";
          }
          document.body.dataset.qa=ok&&toolbar?"pass":"failed";
          navigator.sendBeacon("./qa-result?model="+chosen.id+"&status="+(ok&&toolbar?"pass":"failed")+(toolbar?"":"&error="+encodeURIComponent(problem)));
        }));
      }
    }).catch(e=>{if(alive){setError(e.message);document.body.dataset.qa="failed";if(new URLSearchParams(location.search).has("qa"))navigator.sendBeacon("./qa-result?model="+chosen.id+"&status=failed&error="+encodeURIComponent(e.message));}});
    function updateScene(){
      if(!renderer.scene||!renderer.base)return;
      if(!sceneOptions||(!sceneOptions.environment&&!sceneOptions.lighting)){if(sceneAdapter){sceneAdapter.dispose();sceneAdapter=null;}return;}
      sceneAdapter??=createCanvas3DEnvironment(T,renderer.scene,()=>groundY);
      const e=sceneOptions.environment;
      const environment=e?.ground&&e.ground.size===undefined?{...e,ground:{...e.ground,size:groundSize}}:e;
      sceneAdapter.update(environment,sceneOptions.lighting);
    }
    function updateFloor(){
      if(!renderer.scene||!renderer.base||!currentView)return;
      if(!sceneOptions?.floorGuide){floorAdapter?.dispose();floorAdapter=null;return;}
      floorAdapter??=createCanvas3DFloorGuide(T,renderer.scene);
      floorAdapter.update(currentView,sceneOptions.floorGuide,{origin:floorOrigin,distance:renderer.base.dist});
    }
    return {update(v,size,signals,scene){
      sceneOptions=scene;currentView=v;updateScene();updateFloor();
      Object.assign(settings,{cam_yaw:v.yaw,cam_pitch:v.pitch,cam_zoom:v.zoom,cam_x:v.x,cam_y:v.y,cam_z:v.z,
        cam_fov:v.fov,cam_grid:false,cam_free:v.free,cam_spin:v.spin,cam_light:v.light,cam_light_angle:v.lightAngle});
      currentSignals=signals;
      const resized=!currentSize||size.width!==currentSize.width||size.height!==currentSize.height||size.pixelRatio!==currentSize.pixelRatio;
      currentSize=size;
      if(resized&&renderer.camera&&!xrActive){renderer.renderer.setPixelRatio(size.pixelRatio);renderer.resize(size.width,size.height);}
    },
    dispose(){
      alive=false;cancelAnimationFrame(frame);if(live.current?.key===key)live.current=null;
      sceneAdapter?.dispose();floorAdapter?.dispose();
      renderer.mixer?.removeEventListener("finished",finish);renderer.mixer?.stopAllAction();
      const geometries=new Set(), materials=new Set(), textures=new Set();
      renderer.scene?.traverse(o=>{if(o.geometry)geometries.add(o.geometry);
        const arr=Array.isArray(o.material)?o.material:[o.material];
        for(const m of arr)if(m){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}});
      textures.forEach(x=>x.dispose());materials.forEach(x=>x.dispose());geometries.forEach(x=>x.dispose());
      const release=()=>{renderer.renderer?.dispose();renderer.renderer?.forceContextLoss();renderer.renderer?.domElement.remove();};
      if(xrBridge&&!disposeTask)disposeTask=xrBridge.dispose().finally(release);else if(!disposeTask)release();
    }};
  },[chosen]);

  const isSkull=chosen.id==="skull";
  const clips=isSkull?[{id:"jaw-open",label:"Jaw Open"}]:(info?.animations.map(c=>({id:c.name,label:c.name}))??[]);
  const setAction=action=>{const c=commands.current;if(c)c.setAction({...c.getAction(),action});};
  const turn=()=>{const c=commands.current;if(c)c.setView({yaw:c.getView().yaw+30});};
  const externalControls=external&&h("div",{className:"demo-external",role:"group","aria-label":"Host controls using Canvas3D commands"},
      h("button",{type:"button","data-external-turn":true,onClick:turn},"Turn 30°"),
      h("button",{type:"button",onClick:()=>commands.current?.resetView()},"Reset view"),
      h("button",{type:"button",onClick:()=>{const c=commands.current;if(c)c.setView({grid:!c.getView().grid});}},"Grid"),
      h("button",{type:"button",onClick:()=>{const c=commands.current;if(c)c.setView({floorAxes:!c.getView().floorAxes});}},"Floor axes"),
      h("button",{type:"button",disabled:!info,"data-external-idle":true,onClick:()=>setAction({kind:"idle"})},"Idle"),
      isSkull?h("button",{type:"button",disabled:!info,"data-external-jaw":true,onClick:()=>setAction({kind:"clip",id:"jaw-open"})},"Jaw Open"):
        h("label",null,"Animation ",h("select",{disabled:!info,defaultValue:"",onChange:e=>e.target.value&&setAction({kind:"clip",id:e.target.value})},
          h("option",{value:""},"Choose a clip"),clips.map(c=>h("option",{key:c.id,value:c.id},c.label)))),
      telemetry.duration>0&&h("button",{type:"button",onClick:()=>commands.current?.setPlaying(!telemetry.playing)},telemetry.playing?"Pause":"Play"),
      telemetry.duration>0&&h("label",null,"Scrub ",h("input",{type:"range",min:0,max:telemetry.duration,step:.01,value:telemetry.time,onChange:e=>commands.current?.seek(+e.target.value)})),
      (isSkull||chosen.id==="shibu")&&h("button",{type:"button",disabled:!info,"aria-pressed":speech,onClick:()=>setSpeech(v=>!v)},"Speech demo"));
  return h(React.Fragment,null,
    h("div",{className:"demo-workbench"+(external?" is-external":"")},
    h("div",{className:"demo-config","aria-label":"Demo configuration"},
    h("nav",{className:"demo-mode-nav","aria-label":"Canvas 3D previews"},
      h("a",{href:location.pathname,"aria-current":!external&&!environmentDemo?"page":undefined},"In-canvas controls"),
      h("a",{href:"?controls=external","aria-current":external?"page":undefined},"External controls"),
      h("a",{href:"?scene=environment","aria-current":environmentDemo?"page":undefined},"Scene environment")),
    environmentDemo&&h("p",{className:"note"},"Start with the Fox, a daylight panorama and a tiled floor. Swap the sky, ground or lighting independently."),
      h("div",{className:"demo-pickers"},
        h("label",null,h("span",null,"Model"),h("select",{"aria-label":"Model",value:chosen.id,onChange:e=>choose(models.find(m=>m.id===e.target.value))},models.map(m=>h("option",{key:m.id,value:m.id},m.name)))),
        !external&&h("label",null,h("span",null,"Viewer icon style"),h("select",{"data-toolbar-style-demo":true,value:toolbarStyle,onChange:e=>setToolbarStyle(e.target.value)},h("option",{value:"bordered"},"Bordered"),h("option",{value:"borderless"},"Borderless")))),
      !external&&h("div",{className:"demo-options"},
        h("fieldset",{className:"demo-widget-toggles"},h("legend",null,"In-canvas widgets"),
          h("div",{className:"demo-widget-grid"},
            widgetLabels.filter(([id])=>id!=="vr"||vrSupported).map(([id,label])=>h("label",{key:id},
              h("input",{type:"checkbox","aria-label":label,"data-widget":id,checked:widgets[id]!==false,onChange:e=>setWidgets(old=>({...old,[id]:e.target.checked}))}),compactWidgetNames[id]||label)))),
        h("fieldset",{className:"demo-scene-options"},h("legend",null,"Scene"),
          h("label",null,h("span",null,"Sky"),h("select",{"data-scene":"sky",value:sky,onChange:e=>setSky(e.target.value)},
            h("option",{value:"off"},"Off"),Object.entries(skyPresets).map(([id,c])=>h("option",{value:id,key:id},c.label)))),
          h("label",null,h("span",null,"Ground"),h("select",{"data-scene":"ground",value:ground,onChange:e=>setGround(e.target.value)},
            h("option",{value:"off"},"Off"),Object.entries(groundPresets).map(([id,c])=>h("option",{value:id,key:id},c.label)))),
          h("label",{className:"demo-scene-lights"},h("input",{type:"checkbox","data-scene":"lights",checked:lights,onChange:e=>setLights(e.target.checked)}),"Three-light setup"))),
      !external&&!vrSupported&&h("p",{className:"note"},"View in VR appears when this browser supports an immersive headset session."),
      externalControls),
    h(Canvas3D,{key:chosen.id,className:"demo-viewport",environment,floorGuide:demoFloorGuide,onViewChange:setHudView,lighting:lights?demoLights:undefined,label:chosen.name,createRenderer,commandsRef:commands,toolbarStyle,wheelZoom:widgets.wheelZoom===false?"off":"hover",controls:external?"hidden":"full",defaultView:{grid:false},features:{inspector:false,annotations:false,gizmo:true,...widgets},onEnterVR:!external&&vrSupported&&info?()=>live.current?.enterVR():undefined,
      onError:e=>setError(String(e)),avatarSignals:{speech:{state:speech?"speaking":"idle",level:speech?.9:0}},
      actions:info?{clips,idle:true,onChange:s=>live.current?.actionChange(s),onReplay:isSkull?undefined:s=>live.current?.replay(s)}:undefined,
      transport:info&&!isSkull&&clips.length?{...telemetry,onSeek:t=>live.current?.seek(t),onPlayChange:p=>live.current?.playing(p)}:undefined})),
    h("p",{className:"note",role:"status"},error||(!info?"Loading model…":external?"These buttons call the public Canvas3D controls. Speech demo uses synthetic input.":"Open Actions at the bottom left; viewer settings are at the bottom right.")),
    h("p",{className:"note"},h("a",{href:"./canvas3d-media/CREDITS.md",target:"_blank",rel:"noopener"},"Model credits and licenses")));
}
createRoot(document.getElementById("root")).render(h(Demo));
