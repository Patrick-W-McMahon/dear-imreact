import {useEffect, useRef, useState} from "react";
import {Workspace, HostedPanel, createPanelDepot, stack} from "dear-imreact";

export default function Example() {
  const shell = useRef(null);
  const [depot, setDepot] = useState(null);
  const [layout, setLayout] = useState(stack("hosted", ["tools", "notes"]));
  const [mounted, setMounted] = useState(true);

  useEffect(() => {
    if (!mounted) { setDepot(null); return; }
    const tools = shell.current.querySelector("[data-demo-tools]");
    const notes = shell.current.querySelector("[data-demo-notes]");
    const next = createPanelDepot({tools, notes});
    setDepot(next);
    return () => next.restore();
  }, [mounted]);

  const panels = depot ? {
    tools: {title: "Tools", content: <HostedPanel depot={depot} name="tools" />},
    notes: {title: "Notes", content: <HostedPanel depot={depot} name="notes" />},
  } : {};

  return <div ref={shell}>
    <div data-demo-tools="">
      <label>Brush size <input type="range" min="1" max="20" defaultValue="6" /></label>
    </div>
    <div data-demo-notes="">
      <label>Notes <input defaultValue="Existing field" /></label>
    </div>
    <button type="button" onClick={() => setMounted(value => !value)}>{mounted ? "Remove workspace" : "Show workspace"}</button>
    {mounted && depot ? <div style={{height: 220, marginTop: 10}}>
      <Workspace layout={layout} onLayoutChange={setLayout} panels={panels} />
    </div> : <p>The original controls are back in place.</p>}
  </div>;
}
