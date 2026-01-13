"use client";

import type { ParsedCommand } from "@/lib/commandParser";
import { buildDrawing } from "@/lib/commandDrawing";
import { exportCommandsToPng } from "@/lib/pngExport";

type CommandPreviewProps = {
  commands: ParsedCommand[];
  hasErrors: boolean;
};

export default function CommandPreview({ commands, hasErrors }: CommandPreviewProps) {
  const drawing = buildDrawing(commands);
  const sheetSizeMm = 350;
  const workingSizeMm = 300;
  const marginMm = (sheetSizeMm - workingSizeMm) / 2;
  const gridSizeMm = 10;
  const viewBoxX = 0;
  const viewBoxY = 0;
  const viewBoxWidth = sheetSizeMm;
  const viewBoxHeight = sheetSizeMm;
  const transform = `translate(${marginMm} ${sheetSizeMm - marginMm}) scale(1 -1)`;

  return (
    <div className="flex h-full flex-col gap-4 rounded-2xl border border-zinc-200 bg-white p-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-zinc-400">Preview</p>
      </div>

      <div className="relative flex-1 overflow-hidden border border-zinc-200 bg-zinc-100 shadow-inner">
        <svg
          className="h-full w-full"
          viewBox={`${viewBoxX} ${viewBoxY} ${viewBoxWidth} ${viewBoxHeight}`}
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            <pattern
              id="sheet-grid"
              width={gridSizeMm}
              height={gridSizeMm}
              patternUnits="userSpaceOnUse"
            >
              <path
                d={`M ${gridSizeMm} 0 L 0 0 0 ${gridSizeMm}`}
                fill="none"
                stroke="#e5e7eb"
                strokeWidth="0.6"
              />
            </pattern>
          </defs>
          <rect
            x={viewBoxX}
            y={viewBoxY}
            width={viewBoxWidth}
            height={viewBoxHeight}
            fill="#ffffff"
          />
          <rect
            x={viewBoxX}
            y={viewBoxY}
            width={viewBoxWidth}
            height={viewBoxHeight}
            fill="url(#sheet-grid)"
            opacity="1"
          />
          <g transform={transform}>
            <rect
              x={0}
              y={0}
              width={workingSizeMm}
              height={workingSizeMm}
              fill="none"
              stroke="#9ca3af"
              strokeWidth={1}
              vectorEffect="non-scaling-stroke"
            />
          </g>
          <g transform={transform}>
            {drawing.segments.map((segment, index) => (
              <line
                key={`${segment.figure}-${index}`}
                x1={segment.from.x}
                y1={segment.from.y}
                x2={segment.to.x}
                y2={segment.to.y}
                stroke="#0a0a0a"
                strokeWidth={0.8}
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </g>
        </svg>
        {hasErrors ? (
          <div className="absolute inset-0 flex items-center justify-center bg-white/70 text-sm font-semibold text-rose-700">
            Fix validation errors to preview.
          </div>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-zinc-500">
          Sheet: 350 × 350 mm. Working area: 300 × 300 mm. Export omits grid.
        </p>
        <button
          type="button"
          className="rounded-full bg-zinc-900 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:bg-zinc-400"
          onClick={() => exportCommandsToPng(commands)}
          disabled={hasErrors}
        >
          Save PNG
        </button>
      </div>
    </div>
  );
}
