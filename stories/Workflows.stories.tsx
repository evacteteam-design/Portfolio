import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { patterns } from "../src/components/playground-examples";

function Demo({ sample }: {sample:number}) {
  const Screen = patterns[sample].Screen;
  return <Screen />;
}
const meta = { component: Demo, title: "Workflows/Screen patterns" } satisfies Meta<typeof Demo>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Flights: Story = {
  args:{sample:0},
  async play({canvas,userEvent}) {
    await userEvent.click(canvas.getByRole("button",{name:/12.*96/}));
    await userEvent.click(canvas.getByRole("button",{name:"Add one passenger"}));
    await expect(canvas.getByText("$192 total")).toBeVisible();
  }
};
export const InvoiceReview: Story = {
  args:{sample:1},
  async play({canvas,userEvent}) {
    await userEvent.click(canvas.getByRole("checkbox"));
    await userEvent.click(canvas.getByRole("radio",{name:"Hold"}));
    await expect(canvas.getByRole("checkbox")).not.toBeChecked();
  }
};
export const Appointment: Story = {
  args:{sample:2},
  async play({canvas,userEvent}) {
    await userEvent.click(canvas.getByRole("button",{name:"9:00 AM"}));
    await expect(canvas.getByRole("button",{name:"Review booking"})).toBeEnabled();
    await userEvent.click(canvas.getByRole("radio",{name:"Video"}));
    await expect(canvas.getByRole("button",{name:"Review booking"})).toBeDisabled();
  }
};
export const SupportCoverage: Story = {
  args:{sample:3},
  async play({canvas,userEvent}) {
    await userEvent.click(canvas.getByRole("button",{name:"Add one ticket"}));
    await expect(canvas.getByText(/19 left/)).toBeVisible();
  }
};
export const Access: Story = {
  args:{sample:4},
  async play({canvas,userEvent}) {
    await userEvent.click(canvas.getByRole("checkbox"));
    await userEvent.click(canvas.getByRole("radio",{name:"Editor"}));
    await expect(canvas.getByRole("button",{name:"Grant access"})).toBeDisabled();
  }
};
