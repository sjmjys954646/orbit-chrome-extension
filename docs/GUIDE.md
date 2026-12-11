# User guide

## First run

Extract the repository, open `chrome://extensions`, enable Developer mode, choose **Load unpacked**, and select the **extension** directory. Refresh any ChatGPT pages that were already open. Keep the directory on disk. After changing the code, reload Orbit on the extensions page and refresh the affected tabs.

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

## Storage and limits

Changes are shared across ChatGPT tabs in the same Chrome profile. Group and bubble coordinates, notes, camera and panel settings are saved locally. The pencil state and unfinished edit forms are per-tab. The extension does not read all historical chats or send notes to a server.

The sidebar depends on ChatGPT’s page layout. If a sidebar conversation is missed, opening its conversation URL in a tab also registers it. A removed or inaccessible ChatGPT conversation cannot be recovered by reopening its saved URL. Multiple ChatGPT accounts using one Chrome profile share one map. Discarding or uninstalling the profile’s extension removes its data.
