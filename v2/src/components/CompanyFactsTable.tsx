import type { CompanyFactRow } from "../company-profile";

export type CompanyFactsTableProps = {
  heading: string;
  rows: readonly CompanyFactRow[];
};

export function CompanyFactsTable({ heading, rows }: CompanyFactsTableProps) {
  return (
    <section className="company-facts">
      <h2>{heading}</h2>
      <dl>
        {rows.map((row) => (
          <div key={row.label} className="company-facts-row">
            <dt>{row.label}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
