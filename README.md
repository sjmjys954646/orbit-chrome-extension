# Orbit · Spatial conversation minimap for ChatGPT

Place conversations on a map, leave a note about your next step, and jump back to the tab where you left off. Orbit runs inside ChatGPT and remembers the layout in your Chrome profile.

[User guide](docs/GUIDE.md) · [Privacy policy](PRIVACY.md) · [Testing](docs/TESTING.md) · [MIT license](LICENSE)

## Install from source

1. Choose **Code → Download ZIP** on GitHub and extract it, or clone this repository.
2. Open `chrome://extensions` in desktop Chrome and enable **Developer mode**.
3. Choose **Load unpacked** and select the **extension** directory containing `manifest.json`.
4. Refresh any ChatGPT tabs that were already open. Look for **Orbit** in the lower-right corner.

No build step, API key, or server is required. The interface currently uses Korean labels. The guide and captions below are in English.

## Sync maps across computers

Use the same Orbit extension ID on both computers. The easiest route is to install the same Chrome Web Store item on each computer. Sign in to the same Chrome account, enable extension sync and select **동의하고 동기화 켜기** (Agree and enable sync) in the first-run prompt on each device. Select **이 기기에서만 사용** (Use on this device only) to stay local. You can change this under ⚙ at any time. Start with the computer that has your preferred layout.

Sync is optional and off by default. If enabled, Chrome Sync receives current and past conversation IDs, URLs, titles, replacement times, notes, group details, positions and hidden IDs. Open tabs, zoom, viewport and panel geometry stay specific to each device. [Read the migration and recovery guide](docs/GUIDE.md#moving-an-existing-map) before switching from a development install.

## Feature walkthroughs

Open a feature to see its animated preview or follow its MP4 link to play it at full size. The clips show the shipped map interface with sample conversations. Tab switching and reopening use simulated browser state in the recording.

<details open>
<summary><strong>Continue a task in a new chat</strong></summary>

Send the first message in your new chat. Right-click the original star and choose **대화 교체**. Select the new conversation and confirm. The star keeps its name, note, group and position. Use **이전 대화 기록** to revisit older chats. Orbit changes the link on your map. ChatGPT receives only the context you provide in the new chat.

![Replace a conversation and revisit its history](docs/media/replace-chat.gif)

[Play MP4 · 16 seconds](docs/media/replace-chat.mp4)

</details>

<details>
<summary><strong>Discover conversations</strong></summary>

Watch “Reading list” appear in the sidebar and in the Inbox. The new bubble is gray until its conversation opens.

![Discover conversations](docs/media/discover.gif)

[Play MP4 · 5 seconds](docs/media/discover.mp4)

</details>

<details>
<summary><strong>Switch to an open conversation</strong></summary>

Click the glowing “Study schedule” bubble. The white ring follows the selected conversation.

![Switch to an open conversation](docs/media/switch-tabs.gif)

[Play MP4 · 5 seconds](docs/media/switch-tabs.mp4)

</details>

<details>
<summary><strong>Reopen a closed conversation</strong></summary>

A gray dot marks a conversation without an open tab. Click “Pilot design” to reopen its saved URL in a new tab.

![Reopen a closed conversation](docs/media/reopen.gif)

[Play MP4 · 4 seconds](docs/media/reopen.mp4)

</details>

<details>
<summary><strong>Explore groups and notes</strong></summary>

Scroll down for group names and counts. Click Research to zoom in. Scroll up again to read notes underneath conversation names.

![Explore groups and notes](docs/media/semantic-zoom.gif)

[Play MP4 · 8 seconds](docs/media/semantic-zoom.mp4)

</details>

<details>
<summary><strong>Rename a bubble and edit its note</strong></summary>

Right-click “Pilot design” and enter a name and a next step. Save the changes. The new note appears in the detail view.

![Rename a bubble and edit its note](docs/media/edit-note.gif)

[Play MP4 · 7 seconds](docs/media/edit-note.mp4)

</details>

<details>
<summary><strong>Create a group</strong></summary>

Click the header + and name the group “To review”. Choose a color and save. The map centers on the new group.

![Create a group](docs/media/create-group.gif)

[Play MP4 · 7 seconds](docs/media/create-group.mp4)

</details>

<details>
<summary><strong>Move a bubble to another group</strong></summary>

Open the bubble editor and select “To review” in the group field. Save to move “Pilot protocol” into its destination group.

![Move a bubble to another group](docs/media/assign-group.gif)

[Play MP4 · 6 seconds](docs/media/assign-group.mp4)

</details>

<details>
<summary><strong>Move items and pan the map</strong></summary>

Turn the pencil on to drag a bubble or move an entire group. Turn the pencil off and drag empty space to pan the camera.

![Move items and pan the map](docs/media/drag-pan.gif)

[Play MP4 · 10 seconds](docs/media/drag-pan.mp4)

</details>

<details>
<summary><strong>Rename and recolor a group</strong></summary>

Right-click “To review” and change its name and color. Save to see the new group label and member color.

![Rename and recolor a group](docs/media/edit-group.gif)

[Play MP4 · 6 seconds](docs/media/edit-group.mp4)

</details>

<details>
<summary><strong>Delete a group and keep its conversations</strong></summary>

Open the group editor and choose the delete action. Confirm. “Pilot protocol” moves to the Inbox.

![Delete a group and keep its conversations](docs/media/delete-group.gif)

[Play MP4 · 6 seconds](docs/media/delete-group.mp4)

</details>

<details>
<summary><strong>Remove and rediscover a bubble</strong></summary>

Remove “Reading list” from the map. The sidebar link remains. Open the Inbox editor and restore hidden conversations to rediscover it.

![Remove and rediscover a bubble](docs/media/restore.gif)

[Play MP4 · 10 seconds](docs/media/restore.mp4)

</details>

<details>
<summary><strong>Move, resize and collapse the panel</strong></summary>

Drag the header to move the map, then drag a corner to resize it. Click the header minus to collapse. Click Orbit to expand.

![Move, resize and collapse the panel](docs/media/panel.gif)

[Play MP4 · 10 seconds](docs/media/panel.mp4)

</details>

## Develop and contribute

The extension is plain JavaScript under `extension/`. After an edit, reload Orbit on Chrome’s extensions page and refresh your test tabs. Run the checks from the repository root:

```sh
node --test tests/worker.test.cjs
python tools/package.py
```

The packaging command writes an installable ZIP under `dist/`. For a bug report, include your Chrome version, steps to reproduce, and expected and observed behavior. Replace private chat links and titles with sample data.

Orbit is an independent project. ChatGPT is a service of OpenAI.
