import { describe, expect, it } from "vitest";
import { parseCommands } from "./commandParser";

describe("parseCommands", () => {
  it("parses two square figures with a STOP separator", () => {
    const input = `
MOVE 0,0
MOVE UP 100
MOVE RIGHT 100
MOVE DOWN 100
MOVE LEFT 100
STOP
MOVE 0,110
MOVE UP 100
MOVE RIGHT 100
MOVE DOWN 100
MOVE LEFT 100
`;

    const result = parseCommands(input);
    expect(result.errors).toHaveLength(0);
    expect(result.figures).toBe(2);
    expect(result.commands.length).toBeGreaterThan(0);
  });

  it("requires the first MOVE to use coordinates", () => {
    const result = parseCommands("MOVE UP 10");
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.errors[0].message).toMatch(/First command must be MOVE/i);
  });

  it("rejects unknown directions", () => {
    const result = parseCommands("MOVE 0,0\nMOVE DIAG 10");
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.errors[0].message).toMatch(/Unknown direction/i);
  });

  it("rejects negative distances", () => {
    const result = parseCommands("MOVE 0,0\nMOVE LEFT -10");
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.errors[0].message).toMatch(/non-negative/i);
  });

  it("parses RECTANGLE with width and height", () => {
    const result = parseCommands("MOVE 0,0\nRECTANGLE 10,20");
    expect(result.errors).toHaveLength(0);
    expect(result.commands.length).toBe(2);
  });

  it("rejects RECTANGLE before initial MOVE", () => {
    const result = parseCommands("RECTANGLE 10,20");
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.errors[0].message).toMatch(/First command must be MOVE/i);
  });

  it("rejects RECTANGLE with non-positive size", () => {
    const result = parseCommands("MOVE 0,0\nRECTANGLE 0,20");
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.errors[0].message).toMatch(/greater than zero/i);
  });

  it("parses ERASE with direction and distance", () => {
    const result = parseCommands("MOVE 0,0\nERASE UP 10");
    expect(result.errors).toHaveLength(0);
    expect(result.commands.length).toBe(2);
  });

  it("rejects ERASE without direction", () => {
    const result = parseCommands("MOVE 0,0\nERASE 10");
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.errors[0].message).toMatch(/requires direction and distance/i);
  });

  it("rejects ERASE before initial MOVE", () => {
    const result = parseCommands("ERASE UP 10");
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.errors[0].message).toMatch(/First command must be MOVE/i);
  });

  it("ignores inline comments", () => {
    const result = parseCommands("MOVE 0,0 # start here\nMOVE UP 10 # step");
    expect(result.errors).toHaveLength(0);
    expect(result.commands.length).toBe(2);
  });

  it("flags STOP with arguments", () => {
    const result = parseCommands("MOVE 0,0\nSTOP NOW");
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.errors[0].message).toMatch(/STOP command does not accept/i);
  });
});
