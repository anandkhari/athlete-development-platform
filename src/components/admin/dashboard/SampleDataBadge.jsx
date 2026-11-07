import React from "react";
import { cn } from "@/lib/utils";

/**
 * Reusable visual badge displayed alongside dummy/sample data fields
 */
export function SampleDataBadge({ className, size = "sm" }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 font-semibold uppercase tracking-wider rounded-md border",
        size === "xs"
          ? "px-1.5 py-0.2 text-[9px] bg-amber-500/10 text-amber-700 border-amber-500/25"
          : "px-2 py-0.5 text-[10px] bg-amber-500/10 text-amber-700 border-amber-500/30",
        className
      )}
      title="This field uses sample placeholder data until the database table or column is implemented"
    >
      Sample data
    </span>
  );
}

export default SampleDataBadge;
