import { CollapsiblePanel } from "dear-imreact";
export default function Example() {
  return (
    <CollapsiblePanel title="Display options" headingLevel={4}>
      <label>
        <input type="checkbox" />
        {" Show grid"}
      </label>{" "}
      <label>
        <input type="checkbox" />
        {" Show guides"}
      </label>
    </CollapsiblePanel>
  );
}
