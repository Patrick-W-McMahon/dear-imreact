import { useRef, useState } from "react";
import { EditableList } from "dear-imreact";
export default function Example() {
  const nextId = useRef(3);
  const [items, setItems] = useState([
    {
      id: "1",
      name: "Background",
    },
    {
      id: "2",
      name: "Foreground",
    },
  ]);
  return (
    <EditableList
      label="Layer list"
      variant="tabbed"
      trayJoin="curved"
      items={items}
      getItemId={(item) => item.id}
      renderItem={(item) => item.name}
      onAdd={() => {
        const id = String(nextId.current++);
        setItems((previous) => [
          ...previous,
          {
            id,
            name: "New layer " + id,
          },
        ]);
      }}
      onRemove={(item) =>
        setItems((previous) => previous.filter((entry) => entry.id !== item.id))
      }
    />
  );
}
