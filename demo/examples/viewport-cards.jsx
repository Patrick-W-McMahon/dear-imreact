import { useState } from "react";
import { Card, CardGrid, PanZoomViewport } from "dear-imreact";

const start = { x: 16, y: 16, zoom: 1 };

export default function Example() {
  const [view, setView] = useState(start);
  return (
    <div>
      <PanZoomViewport label="Storyboard" value={view} defaultValue={start} onChange={setView} minZoom={0.5} maxZoom={2}>
        <CardGrid className="demo-storyboard">
          <Card heading="Opening">Set the scene.</Card>
          <Card heading="Conflict">Raise the stakes.</Card>
          <Card heading="Resolution">Close the loop.</Card>
        </CardGrid>
      </PanZoomViewport>
      <p>Zoom tracked by the app: <strong>{Math.round(view.zoom * 100)}%</strong></p>
    </div>
  );
}
