# Orbit privacy policy

Effective December 11, 2026 · Version 1.0.1

Orbit uses information from chatgpt.com to build a local map of conversations and open the conversation you select.

| Information | Purpose |
|---|---|
| Conversation titles and links visible in the ChatGPT sidebar, and the titles, URLs and conversation IDs of open ChatGPT tabs | Create and deduplicate bubbles, show which conversations are open, and focus or reopen the selected conversation |
| Names and notes you enter, group membership, group names and colors | Label conversations and organize work |
| Bubble and group positions, map center and zoom, panel size, position and collapsed state | Restore the layout and keep open ChatGPT tabs in the same browser profile in sync |
| IDs of conversations removed from the map | Prevent automatic rediscovery until you choose to restore hidden conversations |

**Storage and sharing.** Orbit keeps this information in the extension’s local storage in your Chrome profile. The developer does not receive or sell map data. Orbit uses no external backend, advertising, analytics or cross-device sync. When you open a conversation, Chrome accesses its chatgpt.com URL. ChatGPT’s own data handling is governed by its service policies.

**Scope.** Orbit reads conversation links and titles. It does not collect message bodies, cookies, passwords or browsing history from other sites. Notes contain whatever you enter. Switching ChatGPT accounts in the same Chrome profile retains the same local map.

**Removal.** Removing a bubble deletes its title, notes and position and leaves its ID on the hidden list. The restore action in the Inbox group editor clears that list. Eligible conversations may then be rediscovered. Uninstalling Orbit clears its extension-local data for that profile. Map actions do not delete ChatGPT conversations.

**Limited use.** Information obtained from Chrome APIs is used only for the conversation map and tab navigation, in accordance with the Chrome Web Store User Data Policy, including its Limited Use requirements.

**Contact.** Use the Issues tab of this repository or the developer contact on the published store listing. Please replace private URLs, conversation titles and notes with sample values in public reports.
