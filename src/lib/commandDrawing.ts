import type { ParsedCommand } from "./commandParser";

export type Point = { x: number; y: number };

export type Segment = {
  from: Point;
  to: Point;
  figure: number;
};

export type Drawing = {
  segments: Segment[];
  bounds: { minX: number; minY: number; maxX: number; maxY: number };
};

const clonePoint = (point: Point) => ({ x: point.x, y: point.y });

const EPS = 1e-6;

const segmentLength = (from: Point, to: Point) => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  return Math.hypot(dx, dy);
};

const clipSegmentToRect = (
  from: Point,
  to: Point,
  bounds: { xMin: number; xMax: number; yMin: number; yMax: number },
) => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  let t0 = 0;
  let t1 = 1;

  const update = (p: number, q: number) => {
    if (p === 0) {
      return q >= 0;
    }
    const r = q / p;
    if (p < 0) {
      if (r > t1) return false;
      if (r > t0) t0 = r;
    } else {
      if (r < t0) return false;
      if (r < t1) t1 = r;
    }
    return true;
  };

  if (Number.isFinite(bounds.xMin) && !update(-dx, from.x - bounds.xMin)) return null;
  if (Number.isFinite(bounds.xMax) && !update(dx, bounds.xMax - from.x)) return null;
  if (Number.isFinite(bounds.yMin) && !update(-dy, from.y - bounds.yMin)) return null;
  if (Number.isFinite(bounds.yMax) && !update(dy, bounds.yMax - from.y)) return null;

  if (t0 > t1) return null;
  return { t0, t1 };
};

const pointAt = (from: Point, to: Point, t: number) => ({
  x: from.x + (to.x - from.x) * t,
  y: from.y + (to.y - from.y) * t,
});

const cutSegments = (
  segments: Segment[],
  bounds: { xMin: number; xMax: number; yMin: number; yMax: number },
) => {
  if (bounds.xMin > bounds.xMax || bounds.yMin > bounds.yMax) {
    return segments;
  }

  const next: Segment[] = [];
  segments.forEach((segment) => {
    const clip = clipSegmentToRect(segment.from, segment.to, bounds);
    if (!clip) {
      next.push(segment);
      return;
    }

    const { t0, t1 } = clip;
    if (t0 <= 0 + EPS && t1 >= 1 - EPS) {
      return;
    }

    if (t0 > 0 + EPS) {
      const toPoint = pointAt(segment.from, segment.to, t0);
      if (segmentLength(segment.from, toPoint) > EPS) {
        next.push({ from: segment.from, to: toPoint, figure: segment.figure });
      }
    }

    if (t1 < 1 - EPS) {
      const fromPoint = pointAt(segment.from, segment.to, t1);
      if (segmentLength(fromPoint, segment.to) > EPS) {
        next.push({ from: fromPoint, to: segment.to, figure: segment.figure });
      }
    }
  });

  return next;
};

export const buildDrawing = (commands: ParsedCommand[]): Drawing => {
  let position: Point | null = null;
  let figure = 0;
  let openFigure = false;

  let segments: Segment[] = [];

  commands.forEach((command) => {
    if (command.type === "STOP") {
      if (openFigure) {
        figure += 1;
        openFigure = false;
      }
      return;
    }

    if (command.type === "MOVE" && command.to) {
      position = clonePoint(command.to);
      if (!openFigure) openFigure = true;
      return;
    }

    if (command.type === "MOVE" && command.dir && typeof command.dist === "number") {
      if (!position) {
        position = { x: 0, y: 0 };
      }
      const start = clonePoint(position);
      const end = clonePoint(position);

      switch (command.dir) {
        case "UP":
          end.y += command.dist;
          break;
        case "DOWN":
          end.y -= command.dist;
          break;
        case "LEFT":
          end.x -= command.dist;
          break;
        case "RIGHT":
          end.x += command.dist;
          break;
      }

      segments.push({ from: start, to: end, figure });
      position = end;
      if (!openFigure) openFigure = true;
    }

    if (command.type === "RECTANGLE") {
      if (!position) {
        position = { x: 0, y: 0 };
      }
      const start = clonePoint(position);
      const right = { x: start.x + command.width, y: start.y };
      const topRight = { x: start.x + command.width, y: start.y + command.height };
      const topLeft = { x: start.x, y: start.y + command.height };

      segments.push({ from: start, to: right, figure });
      segments.push({ from: right, to: topRight, figure });
      segments.push({ from: topRight, to: topLeft, figure });
      segments.push({ from: topLeft, to: start, figure });

      position = start;
      if (!openFigure) openFigure = true;
    }

    if (command.type === "ERASE") {
      if (!position) {
        position = { x: 0, y: 0 };
      }
      const start = clonePoint(position);
      const distance = command.distance;
      const halfWidth = 0.2;

      let end = clonePoint(start);
      switch (command.direction) {
        case "UP":
          end = { x: start.x, y: start.y + distance };
          break;
        case "DOWN":
          end = { x: start.x, y: start.y - distance };
          break;
        case "LEFT":
          end = { x: start.x - distance, y: start.y };
          break;
        case "RIGHT":
          end = { x: start.x + distance, y: start.y };
          break;
      }

      const xMin = Math.min(start.x, end.x) - halfWidth;
      const xMax = Math.max(start.x, end.x) + halfWidth;
      const yMin = Math.min(start.y, end.y) - halfWidth;
      const yMax = Math.max(start.y, end.y) + halfWidth;

      segments = cutSegments(segments, {
        xMin: xMin + EPS,
        xMax: xMax - EPS,
        yMin: yMin + EPS,
        yMax: yMax - EPS,
      });

      position = end;
      if (!openFigure) openFigure = true;
    }
  });

  if (openFigure) {
    figure += 1;
  }

  if (segments.length === 0) {
    return {
      segments,
      bounds: { minX: 0, minY: 0, maxX: 100, maxY: 100 },
    };
  }

  let minX = segments[0].from.x;
  let minY = segments[0].from.y;
  let maxX = segments[0].from.x;
  let maxY = segments[0].from.y;

  segments.forEach((segment) => {
    minX = Math.min(minX, segment.from.x, segment.to.x);
    minY = Math.min(minY, segment.from.y, segment.to.y);
    maxX = Math.max(maxX, segment.from.x, segment.to.x);
    maxY = Math.max(maxY, segment.from.y, segment.to.y);
  });

  if (minX === maxX) {
    maxX = minX + 1;
  }
  if (minY === maxY) {
    maxY = minY + 1;
  }

  return {
    segments,
    bounds: { minX, minY, maxX, maxY },
  };
};
