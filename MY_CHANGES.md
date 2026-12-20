# My irdashies changes

Changes I want on top of irdashies. Items are added as I describe them.

Scope: keep everything else in irdashies exactly as it is. The one change is "live population": columns appear only once their data exists, RaceLab style.

Status: [ ] to do · [~] in progress · [x] done

## Changes

### Standings

- [ ] **Columns appear only when they have data (RaceLab style).** No grey placeholder lines for empty columns: Gap, Interval and the lap-time deltas stay hidden until they have values, then appear one by one as data fills in. The deltas start with one column after the first lap and grow to as many as configured. The widget gets wider to the right as columns appear.
- [ ] **Pit info also live:** the PIT column stays hidden until a car has pitted (or is in the pits). Then it appears and stays, showing that car's pit lap and how long it stopped.
- [ ] **Status badges also live:** irdashies calls the race flags "Status Badges" (Driver Name → Show Status Badges: black flag, DQ, meatball/repair, slowdown, etc.). They should only take up space once a driver actually has one.
- [~] **Reactive toggle per column (Standings and Relative):** every item in the Display list gets a **Reactive** toggle next to its enable toggle. Reactive columns keep their place in the display order but stay hidden until a driver has data for them. Standings grows to the **right** as columns appear; Relative grows to the **left**. (Standings toggle is done, but how the widget grows isn't. Relative is still to do.)
- [ ] **Best lap:** I'll switch it off in the settings myself. The option to turn it off already exists, so this only needs to keep working.

### Edit Layout

- [ ] **Resizing scales the widget:** in Edit Layout, dragging a widget's size should scale its content (bigger/smaller text and rows), like the Flat Track Map already does, instead of only changing the area it occupies. Needed for Standings and Relative especially, and ideally every widget.

### Input Traces

- [ ] **Custom wheel image:** in Options → Steer → **Wheel Style** (currently Formula / LMP / NASCAR / U-shape / Ring...), add a **Custom (upload PNG)** option with a file picker. The uploaded PNG replaces the wheel icon and rotates with the steering like the built-in ones. Everything else in the widget stays as it is.

### General settings (Overlay appearance)

- [ ] **Corner roundness:** add a **Corner Radius** setting under Settings → General → Overlay appearance (next to Font, Font Weight, Font Size, Compact Mode, Color Theme, Highlight Color). It adjusts how rounded the corners of every overlay are (backgrounds, rows, badges), from square to very rounded, because the current look is too square. It applies globally to all widgets.
- [ ] **Per-widget corner radius:** each widget can override the general radius and set each corner separately (top-left, top-right, bottom-right, bottom-left). Widgets with no override use the general setting.

### Fuel Calculator

- [ ] **Auto fuel toggle** (Fuel Calculator → Options, like RaceLab / Crew Chief): when on, the calculator works out the fuel needed to finish (including the existing Safety Margin) and, when I enter the pit lane, sends the iRacing pit command `#fuel <amount>` (e.g. `#fuel 42.6l`) so the crew adds exactly that much. Sent once per pit entry, only in races, never more than the tank can take, and nothing is sent if no fuel is needed.
