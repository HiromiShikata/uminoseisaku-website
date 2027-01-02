import type { Meta, StoryObj } from "@storybook/react-vite";
import { CompanyFactsTable } from "../src/components/CompanyFactsTable";
import { companyFactRows } from "../src/company-profile";

const meta: Meta<typeof CompanyFactsTable> = {
  title: "Components/CompanyFactsTable",
  component: CompanyFactsTable,
};

export default meta;
type Story = StoryObj<typeof CompanyFactsTable>;

export const Default: Story = {
  args: { heading: "会社概要", rows: companyFactRows() },
};
