import { useState } from "react";
import { QuickActions } from "dear-imreact";
export default function Example() {
  const [message, setMessage] = useState("No action yet.");
  return (
    <>
      <QuickActions
        label="Preview actions"
        presentation="overlay"
        actions={[
          {
            id: "save",
            label: "Save preview",
            icon: "↓",
            onAction: () => setMessage("Save action selected."),
          },
          {
            id: "info",
            label: "Preview details",
            icon: "ⓘ",
            onAction: () => setMessage("Details action selected."),
          },
        ]}
      >
        <section
          aria-label="Preview panel"
          style={{
            minHeight: 128,
            border: "1px solid #7397bf",
            borderRadius: "var(--di-action-frame-radius)",
            padding: "18px 46px 18px 16px",
            background: "linear-gradient(115deg,#16395e,#346d91)",
            color: "#f6fbff",
          }}
        >
          <strong>Preview panel</strong>
          <p>The action strip overlaps this panel and stays inside its height.</p>
        </section>
      </QuickActions>
      <p role="status">{message}</p>
    </>
  );
}
