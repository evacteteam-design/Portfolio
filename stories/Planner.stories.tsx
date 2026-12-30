import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { PrototypeSelection } from "../src/components/PrototypeSelection";

function PlannerField({ labels, required = true }: { labels: string[]; required?: boolean }) {
  const [value, setValue] = useState("");
  const items = labels.map((label) => ({ label, detail: "", status: "", blockedReason: "" }));
  return (
    <PrototypeSelection
      block={{ type: "form", control: "choice", label: "Shift", items, required, annotation: "" }}
      value={value}
      onChange={setValue}
      unavailable="1"
    />
  );
}
const meta = { component: PlannerField, title: "Workflows/Planner choices" } satisfies Meta<
  typeof PlannerField
>;
export default meta;
type Story = StoryObj<typeof meta>;
const labels = ["Morning", "Evening", "Overnight"];

export const Compare: Story = {
  args: { labels },
  async play({ canvas, userEvent }) {
    await expect(canvas.getByRole("radio", { name: "Evening" })).toBeDisabled();
    await userEvent.click(canvas.getByRole("radio", { name: "Morning" }));
    await expect(canvas.getByRole("radio", { name: "Morning" })).toBeChecked();
  },
};
export const Optional: Story = {
  args: { labels, required: false },
  async play({ canvas }) {
    await expect(canvas.getByRole("combobox", { name: /Shift.*optional/ })).toBeVisible();
  },
};
export const Search: Story = {
  args: { labels: ["08:00", "09:00", "10:00", "11:00", "12:00", "13:00"] },
  async play({ canvas, userEvent }) {
    const field = canvas.getByRole("combobox", { name: "Shift" });
    await userEvent.type(field, "13");
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await expect(field).toHaveValue("13:00");
  },
};
