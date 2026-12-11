import { useState } from "react";
import { CollapsiblePanel, lightPanelTheme } from "dear-imreact";
export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(!open)}>
        {open ? "Close externally" : "Open externally"}
      </button>
      <div
        style={{
          marginTop: 10,
        }}
      >
        <CollapsiblePanel
          title="Preview settings"
          headingLevel={4}
          open={open}
          onOpenChange={setOpen}
          theme={{
            ...lightPanelTheme,
            radius: "4px",
            maxBodyHeight: "110px",
          }}
          renderIndicator={(expanded) => (expanded ? "−" : "+")}
        >
          <label>
            <input type="checkbox" />
            {" Show preview labels"}
          </label>
        </CollapsiblePanel>
      </div>
    </>
  );
}
