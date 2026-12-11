import { useState } from "react";
import { QuickActions } from "dear-imreact";
export default function Example() {
  const [muted, setMuted] = useState(false);
  return (
    <QuickActions
      label="Notification actions"
      presentation="overlay"
      actions={[
        {
          id: "mute",
          label: "Mute notifications",
          icon: "◐",
          pressed: muted,
          onAction: () => setMuted((value) => !value),
        },
        {
          id: "archive",
          label: "Archive (unavailable)",
          icon: "▣",
          disabled: true,
          onAction: () => {},
        },
      ]}
    >
      <div
        style={{
          border: "1px solid currentColor",
          borderRadius: "var(--di-action-frame-radius)",
          minHeight: 78,
          padding: "12px 42px 12px 12px",
        }}
      >
        <strong>Release alerts</strong>
        <div role="status">
          {muted ? "Notifications muted" : "Notifications on"}
        </div>
      </div>
    </QuickActions>
  );
}
