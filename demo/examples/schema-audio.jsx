import { useState } from "react";
import { SchemaForm } from "dear-imreact";

export default function Example() {
  const [settings, setSettings] = useState({ volume: 70, cue: true, balance: 0, limiter: true });
  const [advanced, setAdvanced] = useState(false);
  const [locked, setLocked] = useState(false);
  const sections = [
    {
      id: "playback",
      label: "Playback",
      fields: [
        { name: "volume", type: "number", control: "slider", label: "Master volume", min: 0, max: 100 },
        { name: "cue", type: "checkbox", label: "Play cue sounds" },
      ],
    },
    {
      id: "mix",
      label: "Advanced mix",
      disclosure: { open: advanced, onOpenChange: setAdvanced },
      fields: [
        { name: "balance", type: "number", control: "slider", label: "Stereo balance", min: -50, max: 50 },
        { name: "limiter", type: "checkbox", label: "Prevent clipping" },
      ],
    },
  ];
  return (
    <div>
      <p>
        <button type="button" onClick={() => setAdvanced(!advanced)}>
          {advanced ? "Hide advanced mix" : "Show advanced mix"}
        </button>{" "}
        <label><input type="checkbox" checked={locked} onChange={(event) => setLocked(event.target.checked)} /> Lock settings</label>
      </p>
      <SchemaForm label="Audio settings" sections={sections} values={settings} disabled={locked} onChange={setSettings} />
    </div>
  );
}
