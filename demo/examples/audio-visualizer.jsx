import React, {useEffect, useState} from "react";
import {AudioVisualizer, audioVisualizerPresets} from "dear-imreact";

const names = {
  "retro-bars": "Retro Bars", "retro-traffic": "Retro Bars (Green / Yellow / Red)", "level-meter": "Level Meter (Horizontal)", "level-meter-vertical": "Level Meter (Vertical)", oscilloscope: "Oscilloscope", "voice-pulse": "Voice Pulse",
  "radial-spectrum": "Radial Spectrum", "radial-traffic": "Radial Spectrum (Green / Yellow / Red)", "neon-ambience": "Neon Ambience",
  "particle-field": "Particle Field", "dot-plane": "Dot Plane", spikes: "Spikes", "perspective-wave": "Perspective Wave", "mini-spectrum": "Mini Spectrum", "neon-vortex": "Neon Vortex",
};

function simulatedFrame(time, signal) {
  const voice = signal === "voice";
  const hot = signal === "hot";
  const phase = time % (hot ? 2 : voice ? 3.2 : .52);
  const level = voice
    ? Math.sin(Math.PI * Math.min(phase / 2.35, 1)) ** 1.25 * (.62 + .38 * Math.cos(phase * 17) ** 2)
    : hot ? Math.min(1, .64 + .40 * Math.sin(Math.PI * phase / 2) ** 4) : .25 + .75 * Math.exp(-6 * phase);
  const spectrum = Float32Array.from({length: 48}, (_, i) => {
    const t = i / 47;
    const band = hot ? .73 + .34 * Math.sin(i * .44 + time * 2) ** 2 - .18 * t
      : (1 - t * .58) * (.28 + .72 * Math.sin(i * .43 + time * 3) ** 2);
    return Math.min(1, level * band);
  });
  const waveform = Float32Array.from({length: 128}, (_, i) =>
    level * (.64 * Math.sin(i * .21 + time * 8) + .3 * Math.sin(i * .56 - time * 11)));
  return {level, spectrum, waveform};
}

export default function AudioVisualizerDemo() {
  const [preset, setPreset] = useState("retro-bars");
  const [signal, setSignal] = useState("beat");
  const [running, setRunning] = useState(() => !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [time, setTime] = useState(.68);
  useEffect(() => {
    if (!running) return;
    let id, previous;
    const tick = now => {
      if (previous === undefined || now - previous >= 1000 / 30) {
        const delta = previous === undefined ? 0 : Math.min(.1, (now - previous) / 1000);
        previous = now;
        setTime(value => value + delta);
      }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [running]);
  return <div style={{display:"grid", gap:12}}>
    <div style={{display:"flex", gap:12, flexWrap:"wrap", alignItems:"center"}}>
      <label>Style{" "}<select value={preset} onChange={event => setPreset(event.target.value)}>
        {Object.keys(audioVisualizerPresets).map(id => <option key={id} value={id}>{names[id]}</option>)}
      </select></label>
      <label>Signal{" "}<select value={signal} onChange={event => setSignal(event.target.value)}>
        <option value="beat">Simulated beat</option><option value="voice">Simulated voice</option><option value="hot">Hot Signal (peak test)</option>
      </select></label>
      <button type="button" onClick={() => setRunning(value => !value)}>
        {running ? "Pause animation" : "Animate"}
      </button>
    </div>
    <AudioVisualizer label={names[preset] + " visualizer"} preset={preset} frame={simulatedFrame(time, signal)}
      style={{width:"100%", height:"auto", maxHeight:260, background:"#101625", color:"#75f1c6", borderRadius:8}}/>
    <small>Silent simulated input. Changing styles does not reset the signal.</small>
  </div>;
}
