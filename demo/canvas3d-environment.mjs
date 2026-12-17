// Demo-owned environment and lighting, independent of avatar resources.
export function createCanvas3DEnvironment(T,scene,getGroundY=()=>0){
  const bound=(v,f,min,max)=>Number.isFinite(v)?Math.min(max,Math.max(min,v)):f;
  const vec=(v,f)=>[0,1,2].map(i=>bound(v?.[i],f[i],-1000,1000));
  let sky,ground,lights,skyKey,groundKey,lightKey,loader,disposed=false;
  const stock=new Map();
  function request(url,record,apply){
    if(!url)return;
    try{
      (loader??=new T.TextureLoader()).load(url,texture=>{
        if(!record.active){texture.dispose();return;}
        texture.colorSpace=T.SRGBColorSpace;
        record.texture=texture;apply(texture);
      },undefined,()=>{});
    }catch{}
  }
  function gradient(){
    if(typeof document==="undefined")return null;
    const image=document.createElement("canvas");image.width=64;image.height=32;
    const ctx=image.getContext("2d");if(!ctx)return null;
    const ramp=ctx.createLinearGradient(0,0,0,image.height);
    ramp.addColorStop(0,"#3974b3");ramp.addColorStop(.5,"#c7e1ee");ramp.addColorStop(1,"#83939b");
    ctx.fillStyle=ramp;ctx.fillRect(0,0,image.width,image.height);
    const tex=new T.CanvasTexture(image);tex.mapping=T.EquirectangularReflectionMapping;tex.colorSpace=T.SRGBColorSpace;
    return tex;
  }

  function clearSky(){
    if(!sky)return;
    sky.active=false;
    if(scene.background===sky.current)scene.background=sky.previous;
    sky.texture?.dispose();sky.generated?.dispose();sky=null;
  }
  function clearGround(){
    if(!ground)return;
    ground.active=false;scene.remove(ground.mesh);
    ground.texture?.dispose();ground.mesh.geometry.dispose();ground.mesh.material.dispose();ground=null;
  }
  function clearLights(){
    if(lights){scene.remove(lights);lights.traverse(n=>{if(n.isLight)n.dispose?.();});lights=null;}
    for(const [light,visible] of stock)light.visible=visible;
    stock.clear();
  }
  function update(environment,lighting){
    if(disposed)return;
    const s=environment?.sky||null,g=environment?.ground||null;
    const sk=s?JSON.stringify([s.color,s.textureUrl]):null;
    const y=g?bound(g.y,bound(getGroundY(),0,-1000,1000),-1000,1000):0;
    const gk=g?JSON.stringify([g.color,g.textureUrl,g.repeat,g.size,y]):null;
    const specs=(lighting?.lights||[]).filter(v=>v&&["ambient","directional","point"].includes(v.type)).slice(0,8);
    const lk=specs.length?JSON.stringify([specs,!!lighting.replaceDefault]):null;
    if(sk!==skyKey){
      skyKey=sk;clearSky();
      if(s){
        const generated=s.color?null:gradient();
        const record={active:true,previous:scene.background,generated,current:generated||new T.Color(s.color||"#a7cae5")};
        sky=record;scene.background=record.current;
        request(s.textureUrl,record,texture=>{
          texture.mapping=T.EquirectangularReflectionMapping;
          if(scene.background===record.current)scene.background=texture;
          record.current=texture;record.generated?.dispose();record.generated=null;
        });
      }
    }
    if(gk!==groundKey){
      groundKey=gk;clearGround();
      if(g){
        const size=bound(g.size,16,.1,500),repeat=bound(g.repeat,4,.1,64);
        const mesh=new T.Mesh(new T.PlaneGeometry(size,size),new T.MeshStandardMaterial({color:g.color||"#7f8b87",roughness:1}));
        mesh.name="canvas3d-ground";mesh.rotation.x=-Math.PI/2;mesh.position.y=y;scene.add(mesh);
        const record={active:true,mesh};ground=record;
        request(g.textureUrl,record,texture=>{
          texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.repeat.set(repeat,repeat);
          mesh.material.map=texture;mesh.material.color.set(g.color||"#ffffff");mesh.material.needsUpdate=true;
        });
      }
    }
    if(lk!==lightKey){
      lightKey=lk;clearLights();
      if(specs.length){
        if(lighting.replaceDefault)for(const n of scene.children)if(n.isLight){stock.set(n,n.visible);n.visible=false;}
        lights=new T.Group();lights.name="canvas3d-lights";scene.add(lights);
        for(const spec of specs){
          const args=[spec.color||"#ffffff",bound(spec.intensity,1,0,100)];
          const light=spec.type==="ambient"?new T.AmbientLight(...args):
            spec.type==="directional"?new T.DirectionalLight(...args):new T.PointLight(...args,bound(spec.distance,0,0,1000));
          light.name="canvas3d-light";
          if(spec.type!=="ambient")light.position.set(...vec(spec.position,[3,4,5]));
          if(spec.type==="directional"){light.target.position.set(...vec(spec.target,[0,0,0]));lights.add(light.target);}
          lights.add(light);
        }
      }
    }
  }
  return {update,dispose(){if(disposed)return;disposed=true;clearSky();clearGround();clearLights();}};
}
