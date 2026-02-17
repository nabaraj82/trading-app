"use client";

import React from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { RowData } from "@/hooks/useLiveUpdates";

interface VirtualTableProps {
  data: RowData[];
  pushUpdate?: (
    updates: Partial<RowData>[],
    range?: { start: number; end: number },
  ) => void;
}

export const VirtualTable = ({ data, pushUpdate }: VirtualTableProps) => {
  const parentRef = React.useRef<HTMLDivElement>(null);

  // eslint-disable-next-line
  const rowVirtualizer = useVirtualizer({
    count: data.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 45,
    overscan: 10,
  });

  const virtualItems = rowVirtualizer.getVirtualItems();

  // Sync the visible range with the worker
  React.useEffect(() => {
    if (virtualItems.length > 0 && pushUpdate) {
      const start = virtualItems[0].index;
      const end = virtualItems[virtualItems.length - 1].index + 1;
      pushUpdate([], { start, end });
    }
  }, [virtualItems, pushUpdate]);

  return (
    <div
      ref={parentRef}
      className="h-[400px] w-full overflow-auto border border-zinc-800 rounded-lg bg-black custom-scrollbar"
    >
      <div
        className="relative w-full"
        style={{
          height: `${rowVirtualizer.getTotalSize()}px`,
        }}
      >
        <div className="sticky top-0 z-10 grid grid-cols-5 bg-zinc-900 text-zinc-400 font-medium py-3 px-4 border-b border-zinc-800 text-sm">
          <div>Symbol</div>
          <div className="text-right">Price</div>
          <div className="text-right">Change</div>
          <div className="text-right">Volume</div>
          <div className="text-right">Last Update</div>
        </div>

        {rowVirtualizer.getVirtualItems().map((virtualRow) => {
          const row = data[virtualRow.index];
          if (!row) return null;

          const isPositive = row.change >= 0;

          return (
            <div
              key={virtualRow.key}
              className="absolute left-0 top-0 w-full grid grid-cols-5 items-center px-4 border-b border-zinc-800/50 hover:bg-zinc-900/50 transition-colors text-sm"
              style={{
                height: `${virtualRow.size}px`,
                transform: `translateY(${virtualRow.start}px)`,
              }}
            >
              <div className="font-bold text-zinc-100">{row.symbol}</div>
              <div className="text-right text-zinc-300">
                $
                {row.price.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </div>
              <div
                className={`text-right ${isPositive ? "text-emerald-400" : "text-rose-400"}`}
              >
                {isPositive ? "+" : ""}
                {row.change.toFixed(2)}%
              </div>
              <div className="text-right text-zinc-500">
                {row.volume.toLocaleString()}
              </div>
              <div className="text-right text-zinc-600 font-mono text-xs">
                {new Date(row.lastUpdate).toLocaleTimeString()}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
