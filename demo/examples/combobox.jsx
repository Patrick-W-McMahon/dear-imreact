import { useState } from "react";
import { Combobox } from "dear-imreact";

const options = [
  { value: "coffee", label: "Coffee" },
  { value: "cacao", label: "Cacao" },
  { value: "green-tea", label: "Green tea" },
  { value: "oolong", label: "Oolong tea" },
  { value: "black-tea", label: "Black tea", disabled: true },
];

export default function Example() {
  const [value, setValue] = useState("");
  return (
    <div>
      <Combobox label="Drink" options={options} value={value}
        onChange={setValue} placeholder="Search for a drink" />
      <p>Selected: <output>{options.find(option => option.value === value)?.label ?? "None"}</output></p>
    </div>
  );
}
