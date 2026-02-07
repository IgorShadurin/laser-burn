# Laser Burn

Build simple laser‑burning figures using a tiny text language. Each command is re‑validated instantly and the drawing preview updates live. A PNG export is available for the 300×300 mm working area.

## Language overview

All coordinates are in millimeters. Start with an absolute MOVE, then build shapes with directional moves or rectangles.

Supported commands:

- `MOVE X,Y` — jump to absolute coordinates.
- `MOVE UP|DOWN|LEFT|RIGHT N` — move by distance.
- `RECTANGLE W,H` — draw a rectangle from the current point.
- `ERASE DIR N` — erase a line in one direction.
- `STOP` — finish the current figure.

## Examples

Two squares (100×100):

```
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
```

Rectangle + erase:

```
MOVE 10,10
RECTANGLE 40,20
ERASE UP 15
```

## UI notes

- Preview sheet shows 350×350 mm with a centered 300×300 mm working area.
- PNG export saves only the 300×300 mm working area and uses transparency (no grid).
- Clicking a `MOVE X,Y` line highlights that point in red on the preview.

## Development

Install dependencies and run tests:

```
npm install
npm test
```

---

Try [YumCut](https://yumcut.com)! This is an AI video generator that turns a single prompt into a ready-to-post vertical short video in minutes. It creates the script, images, voice-over, subtitles, and edits everything into a final clip automatically. It’s built for fast testing and making lots of variations without spending hours in an editor.
