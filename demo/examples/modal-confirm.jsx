import { useRef, useState } from "react";
import { Modal } from "dear-imreact";

export default function Example() {
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState("Draft kept");
  const cancel = useRef(null);
  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>Discard draft</button>
      <p aria-live="polite">{result}</p>
      <Modal title="Discard this draft?" description="This demo only updates the preview above."
        open={open} onOpenChange={setOpen} initialFocusRef={cancel} size="compact"
        footer={<>
          <button type="button" ref={cancel} onClick={() => setOpen(false)}>Cancel</button>
          <button type="button" data-primary onClick={() => { setResult("Draft discarded"); setOpen(false); }}>Discard</button>
        </>} />
    </div>
  );
}
