import {useEffect,useRef,useState} from "react";
import {ToastProvider,useToast} from "dear-imreact";

function PreviewAction(){
  const {show,update,dismiss}=useToast();
  const [phase,setPhase]=useState("idle");
  const [progress,setProgress]=useState(0);
  const [failNext,setFailNext]=useState(true);
  const timers=useRef([]);
  const running=useRef(false);
  const lastToast=useRef(null);
  useEffect(()=>()=>timers.current.forEach(clearTimeout),[]);

  function run(){
    if(running.current)return;
    running.current=true;
    const shouldFail=failNext;
    setFailNext(false);
    setPhase("pending");
    setProgress(0);
    if(lastToast.current!==null)dismiss(lastToast.current);
    const id=show({title:"Preparing preview",detail:"Simulating an export locally.",timeoutMs:0});
    lastToast.current=id;
    timers.current=[
      setTimeout(()=>setProgress(30),240),
      setTimeout(()=>setProgress(65),490),
      setTimeout(()=>{
        running.current=false;
        timers.current=[];
        if(shouldFail){
          setPhase("error");
          update(id,{title:"Preview failed",severity:"error",detail:"Simulated temporary failure. Choose Retry preview to try again."});
        }else{
          setProgress(100);
          setPhase("success");
          update(id,{title:"Preview ready",severity:"success",detail:"Simulation complete. No files were written.",timeoutMs:3500});
        }
      },850),
    ];
  }

  const pending=phase==="pending";
  const message=phase==="error"?"The simulated export failed. Retry is available."
    :phase==="success"?"Preview ready. No files were written."
    :pending?"Preparing preview…":"Ready to simulate a preview export.";
  const action=phase==="error"?"Retry preview":pending?"Preparing preview…":"Prepare preview";
  return <div>
    <label><input type="checkbox" disabled={pending} checked={failNext}
      onChange={event=>setFailNext(event.target.checked)}/> Fail the next attempt</label>
    <p><button type="button" aria-disabled={pending||undefined} onClick={run}>{action}</button></p>
    <p>{message}</p>
    {(pending||phase==="success")&&<progress aria-label="Preview preparation" max={100} value={progress}/>}
  </div>;
}

export default function AsyncToastDemo(){
  return <ToastProvider label="Preview action notifications" position="bottom-right"><PreviewAction/></ToastProvider>;
}
