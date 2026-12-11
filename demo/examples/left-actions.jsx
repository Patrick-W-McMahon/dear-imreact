import { useState } from "react";
import { Card, QuickActions } from "dear-imreact";
export default function Example() {
  const [revision, setRevision] = useState(1);
  const [pinned, setPinned] = useState(false);
  return (
    <div
      style={{
        marginInlineStart: 38,
        maxWidth: 340,
      }}
    >
      <QuickActions
        side="start"
        presentation="overlay"
        label="Workspace actions"
        actions={[
          {
            id: "pin",
            label: pinned ? "Unpin workspace" : "Pin workspace",
            icon: "◆",
            pressed: pinned,
            onAction: () => setPinned((value) => !value),
          },
          {
            id: "refresh",
            label: "Refresh preview",
            icon: "↻",
            onAction: () => setRevision((value) => value + 1),
          },
        ]}
      >
        <Card heading="Workspace preview">
          <div
            role="status"
            style={{
              minHeight: 48,
              paddingInlineStart: 28,
            }}
          >
            {"Revision " + revision + (pinned ? " · Pinned" : " · Not pinned")}
          </div>
        </Card>
      </QuickActions>
    </div>
  );
}
