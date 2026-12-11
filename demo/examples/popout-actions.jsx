import { useState } from "react";
import { QuickActions } from "dear-imreact";
export default function Example() {
  const [saved, setSaved] = useState(false);
  return (
    <QuickActions
      label="Pop-out actions"
      presentation="adjacent"
      actions={[
        {
          id: "pin",
          label: "Pin note",
          icon: "◆",
          pressed: saved,
          onAction: () => setSaved((value) => !value),
        },
      ]}
    >
      <section
        aria-label="Note preview"
        style={{
          minHeight: 98,
          padding: "14px 44px 14px 14px",
          border: "1px solid #7893b8",
          borderRadius: "var(--di-action-frame-radius)",
          background: "#244664",
          color: "#f5fbff",
        }}
      >
        <strong>Note preview</strong>
        <div role="status">
          {saved ? "Note pinned" : "The controls extend from the side."}
        </div>
      </section>
    </QuickActions>
  );
}
