import { useState } from "react";
import { CountdownDisplay, NumberSlider } from "dear-imreact";

export default function Example() {
  const [seconds, setSeconds] = useState(75);
  return (
    <div className="demo-countdown">
      <CountdownDisplay label="Queue time remaining" remainingMs={seconds * 1000}
        render={({ minutes, seconds: left, totalSeconds }) => totalSeconds ? (
          <>{minutes}m {left}s</>
        ) : "Ready"} />
      <div>
        <label htmlFor="queue-seconds">Simulated seconds remaining</label>
        <NumberSlider id="queue-seconds" min={0} max={120} value={seconds} onChange={setSeconds} />
      </div>
    </div>
  );
}
