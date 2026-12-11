import { useState } from "react";
import { PanZoomViewport } from "dear-imreact";

export default function Example() {
  const [selected, setSelected] = useState("Input");
  return (
    <div>
      <PanZoomViewport label="Signal routing" wheelZoom defaultValue={{ x: 20, y: 18, zoom: 1 }}>
        <div className="demo-flow">
          {["Input", "Mixer", "Output"].map((name) => (
            <button key={name} type="button" aria-pressed={selected === name} onClick={() => setSelected(name)}>
              {name}
            </button>
          ))}
        </div>
      </PanZoomViewport>
      <p>Selected: <strong>{selected}</strong></p>
    </div>
  );
}
