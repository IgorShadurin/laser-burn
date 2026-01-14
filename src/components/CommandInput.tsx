"use client";

import { useEffect, useMemo, useState } from "react";
import { parseCommands } from "@/lib/commandParser";
import CommandPreview from "@/components/CommandPreview";

const STORAGE_KEY = "laser.commands";
const DEFAULT_COMMANDS = "MOVE 0,0";

export default function CommandInput() {
  const [text, setText] = useState(DEFAULT_COMMANDS);
  const [hydrated, setHydrated] = useState(false);
  const [cursorLine, setCursorLine] = useState<number | null>(null);

  useEffect(() => {
    const stored = typeof window !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null;
    if (stored && stored.trim().length > 0) {
      setText(stored);
    }
    setHydrated(true);
  }, []);

  const parsed = useMemo(() => parseCommands(text), [text]);
  const hasErrors = parsed.errors.length > 0;
  const selectedMovePoint = useMemo(() => {
    if (cursorLine == null) return null;
    const match = parsed.commands.find(
      (cmd) => cmd.type === "MOVE" && cmd.to && cmd.line === cursorLine,
    );
    return match && match.type === "MOVE" && match.to ? match.to : null;
  }, [cursorLine, parsed.commands]);

  useEffect(() => {
    if (!hydrated) return;
    if (!hasErrors && text.trim().length > 0) {
      localStorage.setItem(STORAGE_KEY, text);
    }
  }, [hasErrors, text, hydrated]);

  const handleReset = () => {
    setText(DEFAULT_COMMANDS);
    localStorage.removeItem(STORAGE_KEY);
  };

  const handleClear = () => {
    setText("");
    localStorage.removeItem(STORAGE_KEY);
  };

  return (
    <section className="mx-auto flex w-[90%] max-w-none flex-col gap-6 rounded-3xl border border-zinc-200 bg-white p-8 shadow-sm">
      <header className="flex flex-col gap-2">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-zinc-400">
          Command Input
        </p>
        <h1 className="text-3xl font-semibold text-zinc-900">Laser path commands</h1>
      </header>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-4 rounded-2xl border border-zinc-200 bg-white p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-zinc-400">
            Commands
          </p>
          <textarea
            className="min-h-[672px] w-full resize-y rounded-2xl border border-zinc-200 bg-zinc-50 p-4 text-sm font-mono text-zinc-900 outline-none focus:border-zinc-400"
            spellCheck={false}
            value={text}
            onChange={(event) => setText(event.target.value)}
            onSelect={(event) => {
              const target = event.currentTarget;
              const position = target.selectionStart ?? 0;
              const line = target.value.slice(0, position).split(/\r?\n/).length;
              setCursorLine(line);
            }}
            placeholder={`MOVE 0,0\nMOVE UP 100\nMOVE RIGHT 100\nMOVE DOWN 100\nMOVE LEFT 100\nSTOP`}
          />
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleReset}
              className="rounded-full border border-zinc-200 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-zinc-700 transition hover:border-zinc-400"
            >
              Reset to 0,0
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="rounded-full border border-zinc-200 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-zinc-700 transition hover:border-zinc-400"
            >
              Clear
            </button>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                hasErrors
                  ? "bg-rose-100 text-rose-700"
                  : "bg-emerald-100 text-emerald-700"
              }`}
            >
              {hasErrors ? "Needs fixes" : "Valid and saved"}
            </span>
            <span className="text-xs text-zinc-400">
              Figures: <span className="font-semibold text-zinc-600">{parsed.figures}</span>
            </span>
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <CommandPreview
            commands={parsed.commands}
            hasErrors={hasErrors}
            selectedMovePoint={selectedMovePoint}
          />
          {hasErrors ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700">
              <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-rose-400">
                Validation
              </p>
              <ul className="mt-3 space-y-2">
                {parsed.errors.map((issue) => (
                  <li key={`${issue.line}-${issue.message}`}>
                    Line {issue.line}: {issue.message}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="rounded-xl border border-zinc-200 bg-white p-4 text-xs text-zinc-500">
              <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-zinc-400">
                Commands
              </p>
              <ul className="mt-3 space-y-2 text-sm text-zinc-600">
                <li>
                  <span className="font-semibold text-zinc-800">MOVE X,Y</span> — jump to absolute
                  coordinates.
                </li>
                <li>
                  <span className="font-semibold text-zinc-800">MOVE UP|DOWN|LEFT|RIGHT N</span> —
                  move by distance in mm.
                </li>
                <li>
                  <span className="font-semibold text-zinc-800">RECTANGLE W,H</span> — draw a
                  rectangle from the current point.
                </li>
                <li>
                  <span className="font-semibold text-zinc-800">ERASE DIR N</span> — erase a line
                  in one direction.
                </li>
                <li>
                  <span className="font-semibold text-zinc-800">STOP</span> — finish current figure.
                </li>
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
