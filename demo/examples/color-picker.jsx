import { useState } from "react";
import { ColorPicker } from "dear-imreact";

export default function Example() {
  const [color, setColor] = useState("#2563eb");
  const [saved, setSaved] = useState(["#2563eb", "#f97316"]);
  return (
    <div className="demo-picker">
      <div className="demo-picker-layouts">
        {["wheel", "spectrum", "square", "triangle", "compact"].map(layout => {
          const title = layout[0].toUpperCase() + layout.slice(1);
          return (
            <section key={layout} className="demo-picker-layout" aria-label={title + " layout"}>
              <h3>{title}</h3>
              <ColorPicker label={title + " accent color"} layout={layout} value={color} onChange={setColor}
                savedColors={saved} onSavedColorsChange={setSaved} />
            </section>
          );
        })}
      </div>
      <p className="demo-picker-reading" style={{ borderInlineStartColor: color }}>
        Selected color: <output>{color}</output>. All five layouts share the saved palette.
      </p>
    </div>
  );
}
