export type Direction = "UP" | "DOWN" | "LEFT" | "RIGHT";

export type MoveCommand = {
  type: "MOVE";
  to?: { x: number; y: number };
  dir?: Direction;
  dist?: number;
  raw: string;
  line: number;
};

export type StopCommand = {
  type: "STOP";
  raw: string;
  line: number;
};

export type RectangleCommand = {
  type: "RECTANGLE";
  width: number;
  height: number;
  raw: string;
  line: number;
};

export type EraseCommand = {
  type: "ERASE";
  direction: Direction;
  distance: number;
  raw: string;
  line: number;
};

export type ParsedCommand = MoveCommand | StopCommand | RectangleCommand | EraseCommand;

export type ValidationIssue = {
  line: number;
  message: string;
};

export type ParseResult = {
  commands: ParsedCommand[];
  errors: ValidationIssue[];
  figures: number;
};

const directionSet = new Set<Direction>(["UP", "DOWN", "LEFT", "RIGHT"]);

const removeInlineComment = (line: string) => line.split("#")[0].trim();

const parseNumber = (value: string) => {
  const normalized = value.trim();
  if (normalized.length === 0) return null;
  const num = Number(normalized);
  if (!Number.isFinite(num)) return null;
  return num;
};

export const parseCommands = (input: string): ParseResult => {
  const errors: ValidationIssue[] = [];
  const commands: ParsedCommand[] = [];
  const lines = input.split(/\r?\n/);

  let position = { x: 0, y: 0 };
  let hasStarted = false;
  let hasPendingMove = false;
  let hasPosition = false;
  let figureCount = 0;
  let openFigure = false;

  lines.forEach((rawLine, index) => {
    const lineNumber = index + 1;
    const stripped = removeInlineComment(rawLine);
    if (!stripped) return;

    const tokens = stripped.split(/\s+/);
    const keyword = tokens[0].toUpperCase();

    if (keyword !== "MOVE" && keyword !== "STOP" && keyword !== "RECTANGLE" && keyword !== "ERASE") {
      errors.push({
        line: lineNumber,
        message: `Unknown command "${tokens[0]}". Use MOVE, RECTANGLE, ERASE, or STOP.`,
      });
      return;
    }

    if (keyword === "STOP") {
      if (tokens.length > 1) {
        errors.push({
          line: lineNumber,
          message: "STOP command does not accept any arguments.",
        });
      }
      commands.push({ type: "STOP", raw: stripped, line: lineNumber });
      if (!hasPendingMove && !openFigure) {
        errors.push({
          line: lineNumber,
          message: "STOP cannot appear before any MOVE commands.",
        });
        return;
      }
      if (openFigure) {
        figureCount += 1;
        openFigure = false;
      }
      hasPendingMove = false;
      return;
    }

    if (!hasStarted) {
      hasStarted = true;
    }

    if (keyword === "RECTANGLE") {
      const rectRest = stripped.slice(9).trim();
      if (!rectRest) {
        errors.push({
          line: lineNumber,
          message: "RECTANGLE requires width and height, like: RECTANGLE 10,20.",
        });
        return;
      }

      let width: number | null = null;
      let height: number | null = null;

      if (rectRest.includes(",")) {
        const parts = rectRest.split(",");
        if (parts.length !== 2) {
          errors.push({
            line: lineNumber,
            message: "RECTANGLE format must be: RECTANGLE width,height.",
          });
          return;
        }
        width = parseNumber(parts[0]);
        height = parseNumber(parts[1]);
      } else {
        const parts = rectRest.split(/\s+/);
        if (parts.length < 2) {
          errors.push({
            line: lineNumber,
            message: "RECTANGLE format must be: RECTANGLE width height.",
          });
          return;
        }
        width = parseNumber(parts[0]);
        height = parseNumber(parts[1]);
      }

      if (width === null || height === null) {
        errors.push({
          line: lineNumber,
          message: "RECTANGLE width and height must be valid numbers.",
        });
        return;
      }
      if (width <= 0 || height <= 0) {
        errors.push({
          line: lineNumber,
          message: "RECTANGLE width and height must be greater than zero.",
        });
        return;
      }
      if (!hasPosition) {
        errors.push({
          line: lineNumber,
          message: "First command must be MOVE with coordinates.",
        });
        return;
      }

      commands.push({
        type: "RECTANGLE",
        width,
        height,
        raw: stripped,
        line: lineNumber,
      });
      if (!openFigure) openFigure = true;
      hasPendingMove = true;
      return;
    }

    if (keyword === "ERASE") {
      const eraseRest = stripped.slice(5).trim();
      if (!eraseRest) {
        errors.push({
          line: lineNumber,
          message: "ERASE requires direction and distance, like: ERASE UP 10.",
        });
        return;
      }

      const eraseTokens = eraseRest.split(/\s+/).filter(Boolean);
      if (eraseTokens.length < 2) {
        errors.push({
          line: lineNumber,
          message: "ERASE requires direction and distance, like: ERASE UP 10.",
        });
        return;
      }

      const direction = eraseTokens[0].toUpperCase() as Direction;
      if (!directionSet.has(direction)) {
        errors.push({
          line: lineNumber,
          message: `Unknown direction "${eraseTokens[0]}". Use UP, DOWN, LEFT, or RIGHT.`,
        });
        return;
      }

      const distance = parseNumber(eraseTokens.slice(1).join(" "));
      if (distance === null || distance <= 0) {
        errors.push({
          line: lineNumber,
          message: "ERASE distance must be greater than zero.",
        });
        return;
      }
      if (!hasPosition) {
        errors.push({
          line: lineNumber,
          message: "First command must be MOVE with coordinates.",
        });
        return;
      }

      commands.push({
        type: "ERASE",
        direction,
        distance,
        raw: stripped,
        line: lineNumber,
      });
      if (!openFigure) openFigure = true;
      hasPendingMove = true;
      return;
    }

    const moveRest = stripped.slice(4).trim();
    if (!moveRest) {
      errors.push({
        line: lineNumber,
        message: "MOVE requires either coordinates or a direction and distance.",
      });
      return;
    }

    const restTokens = moveRest.split(/\s+/);

    const containsComma = moveRest.includes(",");
    if (containsComma) {
      const coords = moveRest.split(",");
      if (coords.length !== 2) {
        errors.push({
          line: lineNumber,
          message: "MOVE coordinate format must be X,Y.",
        });
        return;
      }
      const x = parseNumber(coords[0]);
      const y = parseNumber(coords[1]);
      if (x === null || y === null) {
        errors.push({
          line: lineNumber,
          message: "MOVE coordinates must be valid numbers.",
        });
        return;
      }
      position = { x, y };
      hasPosition = true;
      commands.push({
        type: "MOVE",
        to: { x, y },
        raw: stripped,
        line: lineNumber,
      });
      if (!openFigure) openFigure = true;
      hasPendingMove = true;
      return;
    }

    if (restTokens.length < 2) {
      errors.push({
        line: lineNumber,
        message: "MOVE direction format must be: MOVE <DIRECTION> <DISTANCE>.",
      });
      return;
    }

    const direction = restTokens[0].toUpperCase() as Direction;
    if (!directionSet.has(direction)) {
      errors.push({
        line: lineNumber,
        message: `Unknown direction "${restTokens[0]}". Use UP, DOWN, LEFT, or RIGHT.`,
      });
      return;
    }
    const distance = parseNumber(restTokens.slice(1).join(" "));
    if (distance === null || distance < 0) {
      errors.push({
        line: lineNumber,
        message: "MOVE distance must be a non-negative number.",
      });
      return;
    }

    if (!hasPosition) {
      errors.push({
        line: lineNumber,
        message: "First command must be MOVE with coordinates.",
      });
      return;
    }

    if (!hasPendingMove && commands.length > 0 && !openFigure) {
      openFigure = true;
    }

    switch (direction) {
      case "UP":
        position = { x: position.x, y: position.y + distance };
        break;
      case "DOWN":
        position = { x: position.x, y: position.y - distance };
        break;
      case "LEFT":
        position = { x: position.x - distance, y: position.y };
        break;
      case "RIGHT":
        position = { x: position.x + distance, y: position.y };
        break;
    }

    commands.push({
      type: "MOVE",
      dir: direction,
      dist: distance,
      raw: stripped,
      line: lineNumber,
    });
    hasPendingMove = true;
  });

  if (openFigure) {
    figureCount += 1;
  }

  if (hasStarted) {
    const firstMove = commands.find((cmd) => cmd.type === "MOVE");
    if (firstMove && firstMove.type === "MOVE" && !firstMove.to) {
      errors.push({
        line: firstMove.line,
        message: "First MOVE must use coordinates like: MOVE 0,0",
      });
    }
  }

  return { commands, errors, figures: figureCount };
};

export const serializeCommands = (commands: ParsedCommand[]) =>
  commands.map((cmd) => cmd.raw).join("\n");
