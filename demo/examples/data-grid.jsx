import { useState } from "react";
import { DataGrid } from "dear-imreact";
const columns = [
  {
    id: "id",
    label: "ID",
    getValue: (row) => row.id,
  },
  {
    id: "name",
    label: "Asset",
    getValue: (row) => row.name,
    editor: "text",
  },
  {
    id: "quantity",
    label: "Quantity",
    getValue: (row) => row.quantity,
    editor: "number",
  },
];
export default function Example() {
  const [rows, setRows] = useState([
    {
      id: "A17",
      name: "Canvas",
      quantity: 4,
    },
    {
      id: "A23",
      name: "Paint brush",
      quantity: 12,
    },
    {
      id: "A31",
      name: "Drawing pad",
      quantity: 7,
    },
  ]);
  return (
    <DataGrid
      label="Studio inventory"
      rows={rows}
      columns={columns}
      getRowId={(row) => row.id}
      onCellChange={({ rowId, columnId, value }) =>
        setRows((previous) =>
          previous.map((row) =>
            row.id === rowId
              ? {
                  ...row,
                  [columnId]: value,
                }
              : row,
          ),
        )
      }
    />
  );
}
