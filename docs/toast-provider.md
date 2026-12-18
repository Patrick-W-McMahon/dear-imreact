# App-scoped toasts

`ToastViewport` remains available for applications that control their own list.
For an app-owned queue, wrap the subtree in `ToastProvider` and call `useToast()`
from a descendant. Each provider has its own queue; there is no page-wide singleton.

```tsx
import {ToastProvider, useToast} from "dear-imreact";

function SaveButton({save}: {save:()=>Promise<void>}) {
  const {show, update} = useToast();
  async function run() {
    const id = show({title:"SavingΓÇª", timeoutMs:0});
    try {
      await save();
      update(id, {title:"Saved", severity:"success", timeoutMs:3500});
    } catch {
      update(id, {title:"Save failed", severity:"error"});
    }
  }
  return <button onClick={run}>Save</button>;
}

export function App({save}: {save:()=>Promise<void>}) {
  return <ToastProvider position="bottom-right"><SaveButton save={save}/></ToastProvider>;
}
```

`show(item)` returns the ID immediately. `update(id, patch)` changes the same
toast without moving it; `dismiss(id)` removes it. Unknown IDs are ignored.
A different effective `timeoutMs` starts a fresh countdown; updating the title,
icon, or body alone does not. Set `timeoutMs:0` to make it sticky. Hover,
focus and a hidden tab continue to pause the timer.

The live region announces changes to the title, spoken description
(`announcement` or `detail`), or error urgency. Visual-only progress, countdown
ticks, icons and rich content without a new spoken description do not reannounce.
Supply an `announcement` when rich content carries meaningful new information.
