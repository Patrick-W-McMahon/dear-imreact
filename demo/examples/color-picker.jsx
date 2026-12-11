import { useState } from "react";
import { ColorPicker } from "dear-imreact";

export default function Example() {
  const [color, setColor] = useState("#2563eb");
  const [saved, setSaved] = useState(["#2563eb", "#f97316"]);
  return (
    <div className="demo-palette">
      <div>
        <ColorPicker label="Accent color" value={color} onChange={setColor}
          savedColors={saved} onSavedColorsChange={setSaved} />
        <output>{color}</output>
      </div>
      <p style={{ borderInlineStart: "5px solid " + color, paddingInlineStart: 12 }}>
        The app controls the selected color and saved palette.
      </p>
    </div>
  );
}
