# User guide

## First run

Extract the repository, open `chrome://extensions`, enable Developer mode, choose **Load unpacked**, and select the **extension** directory. Refresh any ChatGPT pages that were already open. Keep the directory on disk. After changing the code, reload Orbit on the extensions page and refresh the affected tabs.

When the map first opens, choose **동의하고 동기화 켜기** to use Chrome Sync or **이 기기에서만 사용** to keep changes local. Orbit waits for consent before syncing. The choice applies to this installation across tabs. A saved choice from 1.1.0 is respected. Open ⚙ to change it later. When moving from an unpacked extension to the Web Store, choose local mode first and import the original map before linking the store copy.

## Reading the map

A bubble is created when a conversation appears in the visible ChatGPT sidebar or an open ChatGPT tab in the same Chrome profile, including another window. Its conversation ID joins the two sources. Scrolling the sidebar can reveal more conversations. Closing a tab keeps its bubble in place. New conversations start in **미분류** (Inbox).

| Appearance | Meaning | Click result |
|---|---|---|
| Bright white ring | Conversation on the current page | Select that conversation |
| Colored, glowing dot | Conversation open in another tab | Focus the existing tab and its window |
| Gray dot | Saved conversation with no open tab | Open its saved URL in a new tab |

A blank new chat needs a conversation URL before Orbit can register it. Hover over a bubble to read its full title and status.

## Controls

| Action | Control |
|---|---|
| Move the camera | Drag empty space. Bubble coordinates stay fixed. |
| Zoom | Scroll inside the map to zoom at the pointer. Footer ± zooms at the center. |
| Navigate to a group | Click its name. The home button centers the Inbox. |
| Read a note | Zoom to 132% or higher. Open the editor for the full text. From 66% to below 132%, names are shown. Below 66%, only groups and counts are shown. |
| Create a group | Header ＋ → enter name and color → 저장 (Save). |
| Edit a bubble or group | Right-click it, or turn on the pencil and click it. Change the fields, then save. |
| Move an item | With the pencil active, drag a bubble or group. Moving a group also moves its members. Turn the pencil off to resume navigation. |
| Change a bubble’s group | Open the bubble editor → 그룹 (Group) → select the destination → save. Choose Inbox to ungroup it. |
| Delete a group | Open the group editor → 그룹 삭제 (Delete group) → confirm. Its conversations move to Inbox. Inbox itself stays available. |
| Remove a bubble | Choose 지도에서 제거 (Remove from map) in its editor, then confirm. The original chat and any open tab remain accessible. |
| Rediscover hidden bubbles | Open the Inbox group editor → 숨긴 대화 복구 (Restore hidden conversations). Eligible conversations can be registered again when visible or open. Previous notes and coordinates are not restored. |
| Move or resize the panel | Drag the header to move it. Drag the upper-left or lower-right corner to resize it. |
| Collapse or expand | Click the header minus, then the Orbit button to reopen. |

## Continue a task in a new chat

1. Start a new ChatGPT conversation and send a message so the page gets a conversation URL. Provide the context you want the new chat to have.
2. Right-click the original star. If you have changed its name or note in the editor, save those edits first. Choose **대화 교체** (Replace conversation).
3. Select a destination from the map by name or URL. The current tab appears first, then other open chats. Check the group and final characters of the conversation ID when titles match.
4. Confirm with **교체하기**. Clicking the original star now opens the selected chat. Its location, workspace label, group and note stay in place. The separate destination star is absorbed. Its old note and independent placement are available in the local pre-change snapshot. Any previous conversations attached to that destination join the same history.
5. Right-click a star marked ↶ and select **이전 대화 기록** (History). **열기** opens that conversation for reference. **대표로** makes it the current destination after confirmation. The displaced conversation goes into history. Dates indicate when a chat was replaced.

Earlier conversations are excluded from automatic rediscovery. Removing the star from the map hides the entire set of IDs. Restoring hidden items allows fresh discovery of those chats as separate stars. Removing a star never deletes ChatGPT content.

Each replacement overwrites the single automatic backup. Export the prior snapshot first if you need to keep it. To undo the last merge including both original stars, pause sync and use **⚙ → 이전 지도 복원** before another snapshot is created. Update every linked installation to 1.2.0 before sharing history. Older clients cannot read history records.

## Storage and limits

Changes are shared across ChatGPT tabs in the same Chrome profile. Group and bubble coordinates, notes, camera and panel settings are saved locally. The pencil state and unfinished edit forms are per-tab. The extension only registers visible conversations and open tabs. Enabling optional sync shares map data, including notes, through Google Chrome Sync.

The sidebar depends on ChatGPT’s page layout. If a sidebar conversation is missed, opening its conversation URL in a tab also registers it. A removed or inaccessible ChatGPT conversation cannot be recovered by reopening its saved URL. Multiple ChatGPT accounts using one Chrome profile share one map. Discarding or uninstalling the profile’s extension removes its data.

## Moving an existing map

1. Keep the old extension installed. For an unpacked copy, replace the files **inside the original directory containing manifest.json** with the files from the new extension directory. Keep its path intact, reload that extension and refresh your ChatGPT page.
2. Open **⚙ → 지도 내보내기** (Export map). Keep the JSON file private. If two copies of Orbit are installed, use the extension options link on the correct card at chrome://extensions.
3. Open the destination installation running 1.1.0 or later. Export its map too, then choose **파일 가져오기** (Import file) and select the source JSON. Existing destination classifications, explicit names and nonempty notes take precedence. Import adds missing records and fills in missing details.
4. Verify the groups and notes before switching over. A store installation and an unpacked development installation generally have different extension IDs and independent storage.

## Sharing a map

Start on your primary device. Enable Chrome extension sync under the same Google account on both devices. Use the same published extension ID. Select **동의하고 동기화 켜기** (Agree and enable sync) in the first-run prompt or under ⚙ on each computer. Chrome determines when data reaches other devices. The usage indicator describes the local Chrome Sync area and cannot confirm remote delivery.

First connection keeps distinct records and favors established classifications over automatically discovered bubbles. Different edits to the same bubble or group can conflict. After linking, the newer record wins, with a deterministic tie-break. If clocks differ, an edit from a machine with a later clock can take precedence. When two incoming objects share an exact slot, the new object may be offset to make it visible.

Chrome Sync allows 100 KiB total, 8 KiB per item and 512 items. Orbit uses one entry per group or conversation, including deletion markers. If a quota or network issue prevents a write, the local map and revision data are retained. Shorten long notes or remove unnecessary bubbles to reduce byte usage, then choose **다시 동기화**. Removing items leaves markers and does not free item slots. For large maps use JSON transfer with Orbit sync off.

**이 기기에서 끄기** pauses this installation. Changes made while paused are eligible to upload when you reconnect. **사본 내보내기** exports the snapshot taken before the last connection, import or replacement. To swap that snapshot with the current map, pause sync and choose **이전 지도 복원**. Reconnecting can publish the restored version. **사본 삭제** removes the snapshot.
