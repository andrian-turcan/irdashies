# What this fork changes

This is a personal fork of [irDashies](https://github.com/tariknz/irdashies).
Everything works as in the original. The changes below add options, and
most of them are off or behave as before until you switch them on.

## Standings and Relative

- **Reactive columns.** Each item in Display has a **Reactive** toggle next
  to its on/off switch. A reactive column keeps its place but stays hidden
  until a driver has data for it, so there are no empty placeholder columns.
  Lap-time deltas appear one column per completed lap, up to the number you
  set. Standings grows to the right as columns appear, Relative to the left.
- **Reactive status badges.** Driver Name → **Reactive Status Badges**.
  On: a flag (black flag, meatball, slowdown, DQ) adds width beside the name.
  Off: the flag fits inside the name column, as in the original.
- **Tighter name column.** The name column is as wide as the longest name on
  screen, up to the original width, and the last letter is no longer faded.
  The PIT column is only as wide as its badge.
- **Grid Lines.** Options → **Grid Lines** draws a faint line between driver
  rows for easier reading. Off by default.
- **Flags before a timed lap.** Standings now shows flags for drivers who
  have not set a lap time yet. The original showed none for them, so a
  meatball in practice could show in Relative but not in Standings.

## Fuel Calculator

- **Auto Fuel.** Options → **Auto Fuel** (off by default). In races, when you
  drive onto pit road, it sets the pit fuel to the calculator's amount to
  add, including your Safety Margin, never more than the tank can take. It
  sends once per pit entry and nothing if you already have enough. You can
  still change the amount on the pit screen. Each pit entry writes an
  `[AutoFuel]` line to the log saying what it did and why.

## Input Traces

- **Custom wheel.** Steer → Wheel Style → **Custom (upload PNG)** lets you
  upload your own wheel image, which rotates with your steering.
- **Bar Width.** Bar → **Bar Width** (50–300%). Narrower bars shrink toward
  their own centre and keep the value labels apart.

## Look and layout

- **Corner Radius.** General → Overlay appearance → **Corner Radius**, from
  Square to 400%, rounds every overlay's corners.
- **Per-widget corners.** Every widget's settings, under Widget Scale, have
  **Own Corner Radius**, with one slider per corner.
- **Resizing scales widgets.** In Edit Layout, dragging a widget's size now
  scales its content, as the Flat Track Map already did. General → Edit Mode
  → **Resizing Scales Widgets** turns this off.

## Keeping up with the original

This fork does not auto-update. To pull in new irDashies releases:

```sh
git fetch upstream
git merge upstream/main
```

Then rebuild with `npm start`, or `npm run make` for an installer.
