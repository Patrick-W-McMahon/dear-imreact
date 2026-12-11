import { useRef, useState } from "react";
import { EditableList } from "dear-imreact";
export default function Example() {
  const nextId = useRef(1);
  const [items, setItems] = useState([]);
  return (
    <EditableList
      label="Review inbox"
      items={items}
      getItemId={(item) => item.id}
      renderItem={(item) => item.name}
      addLabel="Queue a review"
      emptyText="Nothing queued. Use + to add a review."
      onAdd={() => {
        const id = String(nextId.current++);
        setItems((previous) => [
          ...previous,
          {
            id,
            name: "Review " + id,
          },
        ]);
      }}
    />
  );
}
