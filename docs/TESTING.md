# Testing Orbit

Run the model and service-worker checks from the repository root with a modern Node.js installation.

```sh
node --test tests/worker.test.cjs
```

Nine automated tests cover conversation identity, cross-window tab selection, reuse of pending tabs, saved layout, group editing, removal and restoration, concurrent changes, pointer-centered zoom and semantic thresholds. The Chrome APIs and storage in this suite are test doubles.

## Browser smoke test

Use Python with Playwright and its Chromium installed. The script uses a disposable profile and sample pages served by request interception.

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/browser_smoke.py
```

## Signed-in Chrome verification

1. Load the unpacked extension. Refresh two open ChatGPT tabs once. Verify that the map appears in both tabs.
2. Select the other open conversation. Check that its existing tab activates without reloading the page. Close that tab, select its gray bubble and check that one new tab opens.
3. Scroll the sidebar. Confirm that a conversation seen in both the sidebar and an open tab has one bubble.
4. Scroll inside and outside the map. Check the three zoom levels and that the surrounding page scrolls outside the map.
5. Edit a note, move a group and change the panel size. Switch tabs, then restart Chrome with the same profile. Check that the layout is restored.

The clips use the shipped map interface with sample data and simulated browser operations. They illustrate the controls. Signed-in Chrome, actual tab focus and a full browser restart remain manual verification items for this release.
