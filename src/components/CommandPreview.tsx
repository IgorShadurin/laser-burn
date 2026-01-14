"use client";

import { useState } from "react";
import type { ParsedCommand } from "@/lib/commandParser";
import { buildDrawing } from "@/lib/commandDrawing";
import { exportCommandsToPng } from "@/lib/pngExport";

type CommandPreviewProps = {
  commands: ParsedCommand[];
  hasErrors: boolean;
  selectedMovePoint: { x: number; y: number } | null;
};

export default function CommandPreview({
  commands,
  hasErrors,
  selectedMovePoint,
}: CommandPreviewProps) {
  const drawing = buildDrawing(commands);
  const [hoverPoint, setHoverPoint] = useState<{ x: number; y: number } | null>(null);
  const sheetSizeMm = 350;
  const workingSizeMm = 300;
  const marginMm = (sheetSizeMm - workingSizeMm) / 2;
  const gridSizeMm = 10;
  const viewBoxX = 0;
  const viewBoxY = 0;
  const viewBoxWidth = sheetSizeMm;
  const viewBoxHeight = sheetSizeMm;
  const transform = `translate(${marginMm} ${sheetSizeMm - marginMm}) scale(1 -1)`;
  const zoomSizeMm = 5;
  const workingHoverPoint = hoverPoint
    ? {
        x: hoverPoint.x - marginMm,
        y: sheetSizeMm - marginMm - hoverPoint.y,
      }
    : null;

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
          onMouseMove={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            const x = ((event.clientX - rect.left) / rect.width) * viewBoxWidth + viewBoxX;
            const y = ((event.clientY - rect.top) / rect.height) * viewBoxHeight + viewBoxY;
            setHoverPoint({ x, y });
          }}
          onMouseLeave={() => setHoverPoint(null)}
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
            {selectedMovePoint ? (
              <circle
                cx={selectedMovePoint.x}
                cy={selectedMovePoint.y}
                r={1.5}
                fill="#ef4444"
                stroke="#ffffff"
                strokeWidth={0.6}
                vectorEffect="non-scaling-stroke"
              />
            ) : null}
          </g>
        </svg>
        {hoverPoint ? (
          <div className="absolute bottom-4 right-4 h-36 w-36 rounded-xl border border-zinc-300 bg-white/95 p-2 shadow-lg">
            <div className="text-[10px] font-semibold uppercase tracking-[0.3em] text-zinc-400">
              Zoom 5×5
            </div>
            {workingHoverPoint ? (
              <div className="mt-1 text-[11px] text-zinc-500">
                X {workingHoverPoint.x.toFixed(1)} mm · Y {workingHoverPoint.y.toFixed(1)} mm
              </div>
            ) : null}
            <svg
              className="mt-2 h-full w-full"
              viewBox={`${hoverPoint.x - zoomSizeMm / 2} ${hoverPoint.y - zoomSizeMm / 2} ${zoomSizeMm} ${zoomSizeMm}`}
              preserveAspectRatio="xMidYMid meet"
            >
              <defs>
                <pattern
                  id="zoom-grid"
                  width={1}
                  height={1}
                  patternUnits="userSpaceOnUse"
                >
                  <path d="M 1 0 L 0 0 0 1" fill="none" stroke="#e5e7eb" strokeWidth="0.2" />
                </pattern>
              </defs>
              <rect
                x={hoverPoint.x - zoomSizeMm / 2}
                y={hoverPoint.y - zoomSizeMm / 2}
                width={zoomSizeMm}
                height={zoomSizeMm}
                fill="#ffffff"
              />
              <rect
                x={hoverPoint.x - zoomSizeMm / 2}
                y={hoverPoint.y - zoomSizeMm / 2}
                width={zoomSizeMm}
                height={zoomSizeMm}
                fill="url(#zoom-grid)"
              />
              <g transform={transform}>
                {drawing.segments.map((segment, index) => (
                  <line
                    key={`zoom-${segment.figure}-${index}`}
                    x1={segment.from.x}
                    y1={segment.from.y}
                    x2={segment.to.x}
                    y2={segment.to.y}
                    stroke="#0a0a0a"
                    strokeWidth={0.6}
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
                {selectedMovePoint ? (
                  <circle
                    cx={selectedMovePoint.x}
                    cy={selectedMovePoint.y}
                    r={0.6}
                    fill="#ef4444"
                    stroke="#ffffff"
                    strokeWidth={0.2}
                    vectorEffect="non-scaling-stroke"
                  />
                ) : null}
              </g>
            </svg>
          </div>
        ) : null}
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
