import { useState } from "react";
import { NumberDial, NumberInput, NumberScrub, NumberSlider } from "dear-imreact";

export default function Example() {
  const [value, setValue] = useState(42);
  const controls = { value, onChange: setValue, min: 0, max: 100, step: 1 };
  return (
    <div className="di-schema-form">
      <label htmlFor="standalone-input">Number input</label>
      <NumberInput id="standalone-input" {...controls} />
      <label htmlFor="standalone-slider">Slider</label>
      <NumberSlider id="standalone-slider" {...controls} />
      <label htmlFor="standalone-scrub">Scrub field</label>
      <NumberScrub id="standalone-scrub" {...controls} />
      <label htmlFor="standalone-dial">Dial</label>
      <NumberDial id="standalone-dial" {...controls} />
    </div>
  );
}
