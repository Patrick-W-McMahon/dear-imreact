import React from "react";
import {flushSync} from "react-dom";
import {createRoot,type Root} from "react-dom/client";
import {ItemPicker,type ItemPickerHandle,type ItemPickerProps,type PickerValue} from "./ItemPicker.js";

export type MountedItemPickerProps<T extends PickerValue>=Omit<ItemPickerProps<T>,"pickerRef">;
export interface MountedItemPicker<T extends PickerValue> {
 /** Replace the controlled props. The host remains responsible for selection and persistence. */
 update(props:MountedItemPickerProps<T>):void;
 focus():void;
 /** Remove this picker and restore the host's original fallback content. Safe to call more than once. */
 dispose():void;
}
const mounts=new WeakMap<HTMLElement,MountedItemPicker<any>>();

/**
 * Mount an ItemPicker into an existing DOM element. The element's existing children are kept
 * as fallback content and restored on disposal. Mounting again replaces the previous picker.
 * Returns null and restores the fallback if the initial render fails.
 */
export function mountItemPicker<T extends PickerValue>(container:HTMLElement,props:MountedItemPickerProps<T>):MountedItemPicker<T>|null {
 if(!container||container.nodeType!==1||!container.ownerDocument)return null;
 mounts.get(container)?.dispose();
 const doc=container.ownerDocument;
 const fallback=Array.from(container.childNodes);
 const slot=doc.createElement("div");
 slot.className="di-item-picker-mount";
 const ref=React.createRef<ItemPickerHandle>();
 let root:Root|undefined;
 let disposed=false,failure:unknown;
 const render=(next:MountedItemPickerProps<T>)=>{
  failure=undefined;
  flushSync(()=>root!.render(<Boundary onFailure={e=>{failure=e;}}><ItemPicker {...next} pickerRef={ref}/></Boundary>));
  if(failure!==undefined)throw failure;
 };
 const handle:MountedItemPicker<T>={
  update(next){
   if(disposed)throw new Error("Cannot update a disposed item picker.");
   try{render(next);}catch(e){handle.dispose();throw e;}
  },
  focus(){if(!disposed)ref.current?.focusSelected();},
  dispose(){
   if(disposed)return;
   disposed=true;
   if(mounts.get(container)===handle)mounts.delete(container);
   if(slot.parentNode===container){
    slot.remove();
    if(!container.childNodes.length)container.append(...fallback);
   }else slot.remove();
   const old=root;root=undefined;
   // A host may close its popup from the picker's own selection callback.
   if(old)queueMicrotask(()=>old.unmount());
  }
 };
 try{
  container.replaceChildren(slot);
  root=createRoot(slot,{onCaughtError(){}});
  render(props);
  mounts.set(container,handle);
  return handle;
 }catch{
  handle.dispose();
  return null;
 }
}

class Boundary extends React.Component<{children?:React.ReactNode;onFailure:(error:unknown)=>void},{failed:boolean}>{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 componentDidCatch(error:unknown){this.props.onFailure(error);}
 render(){return this.state.failed?null:this.props.children;}
}
