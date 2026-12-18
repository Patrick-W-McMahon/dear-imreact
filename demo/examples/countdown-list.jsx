import { useState } from "react";
import { CountdownDisplay, useCountdown } from "dear-imreact";

const timers = [
  { name: "Briefing", duration: 5 * 60 * 1000 },
  { name: "Equipment check", duration: 90 * 1000 },
  { name: "Next rotation", duration: 15 * 60 * 1000 },
];

function Timer({ name, duration }) {
  const [deadline, setDeadline] = useState(null);
  const [paused, setPaused] = useState(duration);
  const remaining = useCountdown(deadline);
  const display = deadline === null ? paused : remaining;
  const running = deadline !== null && remaining > 0;
  const verb = running ? "Pause" : !display ? "Restart" : display === duration ? "Start" : "Resume";
  function toggle() {
    if (running) {
      setPaused(Math.max(0, deadline - Date.now()));
      setDeadline(null);
    } else {
      setDeadline(Date.now() + (display || duration));
    }
  }
  return <li style={{ border: "1px solid var(--line, currentColor)", borderRadius: ".5rem", padding: ".75rem" }}>
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: ".75rem" }}>
      <div><strong>{name}</strong><CountdownDisplay label={name + " time remaining"} remainingMs={display} /></div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: ".5rem" }}>
        <button type="button" aria-label={verb + " " + name} onClick={toggle}>{verb}</button>
        <button type="button" aria-label={"Reset " + name} onClick={() => { setPaused(duration); setDeadline(null); }}>Reset</button>
      </div>
    </div>
  </li>;
}

export default function Example() {
  return <ul aria-label="Session timers" style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: ".55rem" }}>
    {timers.map(timer => <Timer key={timer.name} {...timer} />)}
  </ul>;
}
