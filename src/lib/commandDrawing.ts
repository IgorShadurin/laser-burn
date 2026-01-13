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

export const buildDrawing = (commands: ParsedCommand[]): Drawing => {
  let position: Point | null = null;
  let figure = 0;
  let openFigure = false;

  const segments: Segment[] = [];
  const points: Point[] = [];

  const recordPoint = (point: Point) => {
    points.push(clonePoint(point));
  };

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
      recordPoint(position);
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
      recordPoint(start);
      recordPoint(end);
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

      recordPoint(start);
      recordPoint(right);
      recordPoint(topRight);
      recordPoint(topLeft);
      position = start;
      if (!openFigure) openFigure = true;
    }
  });

  if (openFigure) {
    figure += 1;
  }

  if (points.length === 0) {
    return {
      segments,
      bounds: { minX: 0, minY: 0, maxX: 100, maxY: 100 },
    };
  }

  let minX = points[0].x;
  let minY = points[0].y;
  let maxX = points[0].x;
  let maxY = points[0].y;

  points.forEach((point) => {
    minX = Math.min(minX, point.x);
    minY = Math.min(minY, point.y);
    maxX = Math.max(maxX, point.x);
    maxY = Math.max(maxY, point.y);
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
