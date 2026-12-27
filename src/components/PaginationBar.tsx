import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function getVisiblePageNumbers(page: number, totalPages: number): number[] {
  const safeTotal = Math.max(1, totalPages);
  const maxVisible = Math.min(7, safeTotal);

  let start: number;
  if (page <= 3) {
    start = 1;
  } else {
    const end = Math.min(safeTotal, page + 3);
    start = Math.max(1, end - maxVisible + 1);
  }

  return Array.from({ length: maxVisible }, (_, i) => start + i);
}

export function PaginationBar({
  page,
  totalPages,
  onPageChange,
}: {
  page: number;
  totalPages?: number | undefined;
  onPageChange: (nextPage: number) => void;
}) {
  const effectiveTotal = totalPages ?? Math.max(page, 1);
  const pages = getVisiblePageNumbers(page, effectiveTotal);

  return (
    <div className="mt-12 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
      <Button
        variant="secondary"
        className="gap-1.5 rounded-full px-5"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        <ChevronLeft className="size-4" />
        Previous
      </Button>

      <div className="flex items-center gap-1.5">
        {pages.map((p) => {
          const isActive = p === page;
          return (
            <button
              key={p}
              type="button"
              onClick={() => onPageChange(p)}
              aria-current={isActive ? "page" : undefined}
              aria-label={`Page ${p}`}
              className={cn(
                "flex size-9 cursor-pointer items-center justify-center rounded-full text-xs font-semibold tabular-nums transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "border border-white/10 bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground",
              )}
            >
              {p}
            </button>
          );
        })}
      </div>

      <Button
        variant="secondary"
        className="gap-1.5 rounded-full px-5"
        disabled={totalPages !== undefined && page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        Next
        <ChevronRight className="size-4" />
      </Button>
    </div>
  );
}
