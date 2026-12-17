import type { ReactNode } from "react";
import { cn } from "./cn";

export type Column = { key: string; header: ReactNode; className?: string };

type Props = {
  columns: Column[];
  rows: { id: string; cells: Record<string, ReactNode> }[];
  /** Read by screen readers; hidden visually. */
  caption: string;
  empty: ReactNode;
  className?: string;
};

/** A dashboard table (components page: DataTable). Scrolls sideways on a narrow screen. */
export function DataTable({ columns, rows, caption, empty, className }: Props) {
  if (rows.length === 0) {
    return <p className={cn("border border-line bg-paper p-6 text-muted", className)}>{empty}</p>;
  }
  return (
    <div className={cn("overflow-x-auto border border-line bg-paper px-5 py-2", className)}>
      <table className="w-full border-collapse text-nav-footer">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                className={cn("border-b-2 border-text p-3 text-start text-md font-bold whitespace-nowrap text-muted", col.className)}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="hover:bg-surface">
              {columns.map((col) => (
                <td key={col.key} className={cn("border-b border-line px-3 py-3.5 align-middle", col.className)}>
                  {row.cells[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
