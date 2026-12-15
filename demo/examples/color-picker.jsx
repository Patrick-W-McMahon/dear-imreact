import { useState } from "react";
import { ColorPicker } from "dear-imreact";

export default function Example() {
  const [color, setColor] = useState("#2563eb");
  const [saved, setSaved] = useState(["#2563eb", "#f97316"]);
  return (
    <div className="demo-palette">
      {["wheel", "spectrum", "square", "triangle", "compact"].map(layout => (
        <div key={layout}>
          <span>{layout[0].toUpperCase() + layout.slice(1)}</span>
          <ColorPicker label={layout + " accent color"} layout={layout} value={color} onChange={setColor}
            savedColors={saved} onSavedColorsChange={setSaved} />
        </div>
      ))}
      <output>{color}</output>
      <p style={{ borderInlineStart: "5px solid " + color, paddingInlineStart: 12 }}>
        The app controls the selected color and saved palette.
      </p>
    </div>
  );
}
