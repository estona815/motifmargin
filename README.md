# MotifMargin

MotifMargin is an offline cut planner for a maker sewing two equal-height, single-width curtain panels from one straight-repeat fabric. It shows the visible tradeoff between cutting the panels consecutively and leaving enough material between them for the motifs to line up.

## Run it

Open `index.html` directly in a modern browser. Keep the HTML, CSS, JavaScript and icon files in the same folder. No installation, account, API key, external font or network connection is required. The same files can be served by any static host. For an optional local server, run `python3 -m http.server 8000 --bind 127.0.0.1` in this directory and open `http://127.0.0.1:8000/`.

1. Read **Start panel B at** at the top for the second cut's distance from the beginning of the roll. Open **Measurements** and enter the repeat distance, finished height, top and bottom allowances in centimetres. A zero repeat represents plain fabric. The calculator accepts hundredths of a centimetre, with each field limited to 1,000 cm. Finished height must be positive.
2. Compare **Matched** with **End to end**. The swatch shows the motif phase at both finished top edges. The roll diagram, numbers and table change together. Read cut positions from the beginning of the roll.
3. Use **Restore example** to return to the sample measurements. The fabric and cut plan are also described in text for screen-reader users.

## Work through the example

With a 32 cm repeat, a finished height of 135 cm and 5 cm at each end, each cut is 145 cm long. An end-to-end layout starts panel B at 145 cm, 17 cm into the repeat, and uses 290 cm. In the matched layout, panel A runs from 0 to 145 cm. Leave 15 cm, then cut panel B from 160 to 305 cm. Both finished top edges now start at the same motif phase. The total length from the roll is 305 cm.

## Calculation and scope

Lengths are represented in integer hundredths of a centimetre. The earliest valid start for B is the first complete repeat at or beyond the end of A. An exact multiple needs no offcut. A zero repeat or an end-to-end layout starts B at the end of A.

The visualization is an original, procedural fabric sample. The swatch enlarges the beginning of the panels to make the seam legible. It is not a scale drawing of the entire hanging curtain. The roll diagram uses a common length scale. The tool assumes identical panels, equal top allowances on both panels, a straight vertical repeat and consistent fabric orientation. It does not plan multi-width joins, half-drop patterns, fabric shrinkage, end squaring, print defects or the placement of a chosen motif at the top. Inspect the actual bolt before cutting.

## Verification

Use Node.js 18 or later to run `node --test cut-math.test.cjs`. The suite checks the worked example, fractional and exact multiples, zero repeat, invalid input, layout comparison and the earliest permissible cut in 7,520 small integer cases. Node is used only for tests.

## Event and AI disclosure

Prepared for the [Creators AI Winter Challenge](https://creators-ai-winter-challenge.devpost.com/) under its [published rules](https://creators-ai-winter-challenge.devpost.com/rules). After reviewing the working interface, the entrant chose the matched second cut (160 cm in the example) as the value to put first. That decision is implemented in the first screen on desktop and mobile. The figure is recalculated when measurements or the arrangement change.

OpenAI Codex proposed the concept and generated the initial interface, calculation and drawing code, procedural textile, tests and documentation. Codex implemented and tested this revision in response to the entrant's design choice. The application itself uses deterministic arithmetic and drawing code. No model runs in the application. No external datasets, stock textures, third-party runtime libraries or pre-existing competition project code are incorporated.

## A repeat between measurements

Set the finished height to 150 cm, allowances to 5 cm each and repeat to 32 cm. Enter a 351.94 cm roll. The grid from 31.90 through 32.10 cm passes at every 0.01 cm step. But at 31.995 cm, five repeats span 159.975 cm. Six plus the second 160 cm panel require 351.97 cm. To cover this full range of possible uniform repeats, allow 352 cm. Recheck the actual repeat before marking the second cut.

For cut length L and repeat r, required length is L + ceil(L/r) × r. Put n = ceil(L/high). For n repeats the largest requirement is at high. If low < L/n, just below L/n the layout needs n + 1 repeats and the requirement approaches 2L + L/n. Each later jump has a smaller upper limit. Take the larger bound and round up to the next hundredth of a centimetre if needed. This protects the length allowance only. A varying print along one roll is outside the model.

Run `python3 -B repeat_bound.py` with Node installed to check 5,006 intervals by independently enumerating all feasible repeat counts using rational arithmetic.
