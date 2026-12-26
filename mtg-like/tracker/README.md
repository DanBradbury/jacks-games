# Hearthbound tabletop tracker

Run `python3 mtg-like/tracker/server.py` from the repository root, then open http://127.0.0.1:8765/ on the same Mac. The local server reads the master workbook one directory above this folder. Refresh the page after saving scenario edits in Excel.

Choose a scenario and set up the physical family cards and enemy tokens. Print three wolves and two copies of each other enemy with **Print enemy cards**, or use `../print/hearthbound-enemies.pdf`. Print at actual size on US Letter.

In wolf encounters, start with two ready wolves. When the family declares any attackers, click **Declare family attack** once, before assigning blocks. If fewer than three wolves are alive, add one upright wolf even when none died. Resolve Giggleweaver, then assign legal blockers. On the enemy turn, ready survivors and hold the newest living wolf back to guard. Roll enemy intent only for D6 scenarios and apply it to eligible attackers. Reuse defeated cards for subsequent arrivals.

Start each timer immediately before family ready. Play both sides on the table, update player HP, and record the first focus play, idle turns, and any observations. A D6 scenario supports rolling in the browser or entering a physical roll. **Complete round** stops the clock after enemy cleanup. **End game mid-round** logs a partial round.

The browser keeps the current run across refreshes on this address and browser profile. Close the master workbook in Excel, then use **Save to workbook**. One game goes to Log and each timed round goes to Rounds. Subsequent saves of the same run ID are idempotent. The workbook recalculates its summaries when reopened in Excel. If the workbook is busy or its reserved rows are full, the tracker retains the run for retry.

**Browser play:** Open http://127.0.0.1:8765/s01 for a complete S01 game with the current workbook card stats. The game deals Lightningfoot and the opening hand, tracks energy and fighters, resolves wolf reinforcements and combat, and asks for card ability choices. Continue through the family and enemy turn banners. The browser keeps this match separately from tabletop runs. Save a completed result to the same workbook from the game-over screen.

On the S01 canvas table, hover over a hand card to lift it and preview its ability. Click to play or select; right-click (touch and hold on mobile, or focus and press I) for full inspection. To defend, click an attacking wolf and then an upright family card. Use **History** to review the fight.
