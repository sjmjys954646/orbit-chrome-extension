# Testing Orbit

Run the model and service-worker checks from the repository root with a modern Node.js installation.

```sh
node --test tests/worker.test.cjs
```

Twenty-nine automated tests cover conversation identity, cross-window tab selection, reuse of pending tabs, saved layout, group editing, removal and restoration, concurrent changes, pointer-centered zoom and semantic thresholds. The suite also covers device pairing, disabled sync, offline edits, recovery from quota errors, JSON import validation and rollback, delayed group delivery, conflicting positions and initial title updates. The first-run tests cover initial consent, local-only mode, conflicting tab choices, upgrades and invalid requests. The Chrome APIs and storage in this suite are test doubles.

Six tests cover switching destinations, preserving the source layout, viewing history, promoting a past chat, merging histories, sync, import, backup recovery and stale or invalid requests. A local WebKit fixture exercised the shipped editor, worker and map with sample conversations and simulated Chrome APIs.

## Browser smoke test

Use Python with Playwright and its Chromium installed. The script uses a disposable profile and sample pages served by request interception.

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/browser_smoke.py
```

## Signed-in Chrome verification

1. Load the unpacked extension. Refresh two open ChatGPT tabs once. Confirm that the first-run prompt appears in the focused page. Choose local-only mode and check that the prompt stays dismissed on both tabs, including after a reload.
2. Select the other open conversation. Check that its existing tab activates without reloading the page. Close that tab, select its gray bubble and check that one new tab opens.
3. Scroll the sidebar. Confirm that a conversation seen in both the sidebar and an open tab has one bubble.
4. Scroll inside and outside the map. Check the three zoom levels and that the surrounding page scrolls outside the map.
5. Edit a note, move a group and change the panel size. Switch tabs, then restart Chrome with the same profile. Check that the layout is restored.

The clips use the shipped map interface with sample data and simulated browser operations. They illustrate the controls. Signed-in Chrome, actual tab focus and a full browser restart remain manual verification items for this release.

## Two-device verification

Use two Chrome installations with the same published extension ID, account and extension sync enabled. Export a JSON file from each, then link the primary device first. Check that a new group, edited note and moved bubble appear on the second device. Change the second viewport and verify that the first viewport stays put. Pause Orbit on one device, edit distinct bubbles on both devices, then reconnect and check both changes. Actual Google Sync delivery and propagation delays have not been tested in this environment.


## Conversation history regression

Create two conversations in a disposable profile. Give each star a different note. Replace the first star with the second and verify the label, note and position still match the first. Open the first URL through History, return to the map and check that only one star exists. Confirm the main click opens the second URL. Promote the first URL and verify the second is now in History. Check the automatic snapshot before another replacement. Repeat on a linked device running 1.2.0.
