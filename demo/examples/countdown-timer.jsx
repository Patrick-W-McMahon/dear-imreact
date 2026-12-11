import { useState } from "react";
import { CountdownDisplay, useCountdown } from "dear-imreact";

const duration = 15000;

export default function Example() {
  const [deadline, setDeadline] = useState(null);
  const [pausedMs, setPausedMs] = useState(duration);
  const remaining = useCountdown(deadline);
  const running = deadline !== null && remaining > 0;
  const display = deadline === null ? pausedMs : remaining;

  function toggle() {
    if (running) {
      setPausedMs(remaining);
      setDeadline(null);
    } else {
      setDeadline(Date.now() + (display || duration));
    }
  }

  return (
    <div className="demo-countdown">
      <CountdownDisplay remainingMs={display} label="Demo time remaining" />
      <div>
        <button type="button" onClick={toggle}>{running ? "Pause" : "Start"}</button>{" "}
        <button type="button" onClick={() => { setDeadline(null); setPausedMs(duration); }}>Reset</button>
      </div>
    </div>
  );
}
