# Orbit privacy policy

Orbit 1.0.1, 1.1.0, 1.1.1 and 1.2.0 · Updated December 14, 2026

Orbit uses information from chatgpt.com to build a local map of conversations and open the conversation you select.

| Information | Purpose |
|---|---|
| Conversation titles and links visible in the ChatGPT sidebar, and the titles, URLs and conversation IDs of open ChatGPT tabs | Create and deduplicate bubbles, show which conversations are open, and focus or reopen the selected conversation |
| Names and notes you enter, group membership, group names and colors | Label conversations and organize work |
| Bubble and group positions, map center and zoom, panel size, position and collapsed state | Restore the layout and keep open ChatGPT tabs in the same browser profile in sync |
| Previous chat IDs, addresses, titles, replacement timestamps and the ID of the current chat for a star (1.2.0) | Reopen older conversations, restore a previous destination and avoid duplicate stars |
| IDs of conversations removed from the map | Prevent automatic rediscovery until you choose to restore hidden conversations |

**Storage and sharing.** Orbit keeps this information in the extension’s local storage in your Chrome profile. The developer does not receive or sell map data. Orbit uses no developer backend, advertising or analytics. Version 1.0.1 stores its map locally. Versions 1.1.0, 1.1.1 and 1.2.0 default to local use and offer optional Chrome Sync. Since version 1.1.1, Orbit asks once on first use if no choice has been recorded. Each installation saves your preference locally. You can change it in settings. When you open a conversation, Chrome accesses its chatgpt.com URL. ChatGPT’s own data handling is governed by its service policies.

**Optional Chrome Sync.** Enabling map sync submits current and previous conversation IDs, chat URLs, titles, replacement times and associations, custom labels and notes, group names, colors, membership, coordinates, hidden IDs and revision metadata to Chrome’s sync storage. With Chrome Sync enabled, Google processes this data to synchronize the workspace across devices signed in to the same Chrome account. Chrome may deliver a stored copy to the same extension ID on other synced browsers. Orbit only applies those changes after you enable the feature locally. Open-tab status, panel geometry, zoom, viewport and backup snapshots remain on the device. Turning off Orbit sync stops this installation from applying or publishing changes. It does not erase copies already stored in Chrome Sync or on other devices.

**Backups.** Before enabling sync, replacing a conversation or merging a file, Orbit saves one local snapshot, replacing the previous snapshot. You can download, restore or delete it in settings. A downloaded JSON file contains your map, including conversation history links, replacement dates, titles, notes and hidden IDs. You control where the file is saved and who can access it. Imported data becomes part of your map and will sync if enabled.

**Scope.** Orbit reads conversation links and titles. It does not collect message bodies, cookies, passwords or browsing history from other sites. Notes contain whatever you enter. Switching ChatGPT accounts in the same Chrome profile retains the same local map.

**Removal.** Removing a bubble removes its contents from the active map and places the current and previous conversation IDs on the hidden list. The Inbox restore action clears the hidden list. Sync may retain IDs and revision markers for removed or restored items to prevent stale devices from reversing those changes. Previous backups may include removed contents until replaced or deleted. Eligible conversations may then be rediscovered. Uninstalling Orbit clears its extension-local data for that profile. Map actions do not delete ChatGPT conversations.

**Limited use.** Information obtained from Chrome APIs is used only for the conversation map and tab navigation, in accordance with the Chrome Web Store User Data Policy, including its Limited Use requirements.

**Contact.** Use the Issues tab of this repository or the developer contact on the published store listing. Please replace private URLs, conversation titles and notes with sample values in public reports.
