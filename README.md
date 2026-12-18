# Codex Chats List

English · [简体中文](README.zh-CN.md)

Browse Codex conversations by project, then continue in the official Codex sidebar. The native VS Code tree supports project groups and title search.

## Install and browse

1. Install and sign in to the [official Codex extension](https://marketplace.visualstudio.com/items?itemName=openai.chatgpt).
2. Search `@id:pujie.codex-chats-list` in VS Code to install **Codex Chats List**, or choose **Extensions → … → Install from VSIX** for a local package.
3. Open a project folder and select **Codex Chats List** in the Activity Bar. You can also run **Codex Chats List: Open Project Chats** from the Command Palette.
4. Expand a project and select a conversation to open the official Codex sidebar. To use an editor tab, right-click the conversation and choose **Open in Codex Editor**.

[Marketplace listing](https://marketplace.visualstudio.com/items?itemName=pujie.codex-chats-list) · [Report a problem](https://github.com/jaypume/vscode-codex-chats-list/issues)

| Action | How it works |
| --- | --- |
| Switch the scope | Click the filter button in the view toolbar to switch between **Current project** and **All projects**. |
| Group and filter | Use **Group Conversations** to select **By Repository** or **By Folder**. The view menu has **Toggle Non-Git Folders**. |
| Search titles | Select the magnifier and type a title keyword. Use the button in the search box to switch between the latest configured number per project and all indexed conversations within **Current project** or **All projects**. Enter keeps the filter and Escape restores the previous results. |
| See details | A project's right-hand badge shows its conversation count, capped at `99`, followed by the age of its latest conversation. Activity ages use days, weeks, months, or years. Ages longer than two characters appear after the title. Hover for the exact count, timestamp, or path. |
| Sort all projects | In **All projects**, open the view's **…** menu and choose **Sort Projects**. Sort by name or by the most recent conversation. |
| Pin a project or conversation | Right-click a project group or conversation and choose **Pin** or **Unpin**. Pinned groups come first. Pinned conversations come first within their group. |
| Hide or restore items | Right-click a project group or conversation and choose **Hide**. Use **… → Toggle Hidden Items View** to find hidden items and right-click **Unhide** to restore them. |
| Assign a conversation | Right-click a conversation and choose **Move to Repository…**. Workspace repositories appear first with ➡️. Press Enter to pick the first one, or choose another repository or Git folder. Use **Restore Automatic Grouping** to undo the move. |
| Rename a conversation | Right-click a conversation and choose **Rename Conversation…**. Enter a title to update the conversation in Codex and in the project list. |
| Start a conversation in a folder | Right-click a project group or an Explorer folder and choose **New Codex Conversation Here**. If the recorded directory is unavailable, choose a folder. The conversation takes its title from the Git repository or folder and opens in the official Codex sidebar. |
| Delete conversations | Right-click a conversation or project group and choose **Delete Conversations…**. Confirm permanent deletion in Codex. Project deletion covers all indexed conversations in the group, including those excluded by the current filters. |
| Load and refresh | Each project initially shows up to 20 conversations. Change this in **Conversations Per Project** (`codexChatsList.conversationsPerProject`). Use **Load more conversations** at the bottom of a project to show more from the index. **Reset Conversation List Lengths** or restarting VS Code restores the configured limit. **Refresh Conversations** checks recent activity. |

**By Repository** shows the Git repository for each workspace folder, even when it has no conversations. Right-click a repository marked **0** to start a conversation there. Empty non-Git folders are skipped.

The current scope matches either `origin` or `upstream`. Opening the same repository from another workspace or a subfolder shows the same conversations. Linked worktrees share a Git directory. After you add a remote, choose **Refresh Conversations** to include earlier local conversations and manual assignments in the same group. Repositories with the same name stay separate unless their identities match.

GitHub repository IDs also group conversations across repository renames. Repository details prefer a matching checkout in the current workspace, followed by the most recent verified checkout. Conversation tooltips show the original path. GitHub metadata is cached locally. The extension uses an existing GitHub CLI login for private repositories and can look up public repositories without signing in.

Ordinary folders use their directory names and remain distinct by path. If the folder is missing and Codex saved no Git identity, the group shows **Source unknown**. The folder filter hides only confirmed non-Git folders. **By Folder** keeps separate working-directory groups and matches exact workspace paths for **Current project**.

The first scan builds the index in the background while the view is visible. Older conversations become available to load and search as the index fills. Windows with the same VS Code profile, extension host, and Codex source share the index. After a restart, the view shows cached results and resumes from the saved cursor. Scope, grouping, and title search use the cached results.

The index stores conversation IDs and the metadata needed for the list, such as titles, paths, timestamps, and sanitized repository keys. Codex manages conversation contents. Background updates check recent activity while the view is visible. Selecting a cached conversation checks its metadata with Codex before opening. Older renames or archives may appear stale until that conversation is selected. Hosts without Node SQLite use an in-memory index.

The sort order is saved per workspace. Pins and hidden items are shared by windows on the same VS Code profile and extension host.

In a multi-root workspace, the active file’s repository comes first, followed by the other repositories in workspace order. Manual assignments apply to both Current and All in **By Repository** and are shared by windows using the same Codex source. Folder grouping and conversation tooltips retain the original working directory. Opening an assigned conversation resumes the same Codex thread.

## Preview

The native VS Code sidebar below uses synthetic data. [Chinese previews](README.zh-CN.md#界面预览) show the same controls in Simplified Chinese.

| Current project | All projects |
| --- | --- |
| ![Current project conversation tree](https://raw.githubusercontent.com/jaypume/vscode-codex-chats-list/main/docs/images/current-project-en.png) | ![Native tree with projects grouped by path](https://raw.githubusercontent.com/jaypume/vscode-codex-chats-list/main/docs/images/all-projects-en.png) |

![Native tooltip showing title, recent conversation time and path](https://raw.githubusercontent.com/jaypume/vscode-codex-chats-list/main/docs/images/hover-details-en.png)

## Compatibility and privacy

The manifest requires VS Code 1.100 or newer. The extension follows the VS Code display language, with Simplified Chinese for Chinese locales and English otherwise. Conversation titles and paths retain their original text.

| Situation | Guidance |
| --- | --- |
| Empty current-project tree | Try **By Repository** for conversations from another checkout or worktree. **All projects** shows other indexed directories too. |
| Codex binary unavailable | Enable the official extension or set `codexChatsList.cliPath` to an absolute executable path on the current host. |
| Opening a conversation fails | Retry or open the conversation from official Codex history. Include both extension versions when reporting the issue. |
| WSL, SSH, or a container | Install both extensions in the remote workspace. History stays on each host. For Windows with Codex running in WSL, open the project in a WSL window. |

The extension reads conversation IDs, titles, working directories, recent conversation times, and available Git remote metadata from the local bundled `codex app-server`. It uses `thread/list` with `useStateDbOnly`. When a title is missing, the server's first-message preview can supply the label. The official executable manages its internal state and logs. Sidebar requests use VS Code's active window routing, and the editor opens through the initiating window's editor service.

Codex Chats List 1.2.1 can run alongside Codex Project Chats. When `codexChatsList.cliPath` is unset, the fork reads the previous `codexProjectChats.cliPath` value. Set the new key to an empty string to use the official extension's bundled executable. If you assigned a shortcut to the fork's open or refresh command, update it to `codexChatsList.open` or `codexChatsList.refresh`. You can move the new activity bar entry to your preferred position.

## Development and support

Use Node.js 24.18.0 and pnpm 12.15.0 as declared in `.nvmrc` and `packageManager`.

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run lint
pnpm run format:check
pnpm test
pnpm run package
```

The host compiles to `dist/extension/`. The VSIX contains compiled host code, icons, language resources, and public documentation. The package is generated as `release-artifact/codex-chats-list-<version>.vsix`. See [contributing](https://github.com/jaypume/vscode-codex-chats-list/blob/main/CONTRIBUTING.md) and the [release procedure](https://github.com/jaypume/vscode-codex-chats-list/blob/main/docs/releasing.md).

Report bugs in [Issues](https://github.com/jaypume/vscode-codex-chats-list/issues), and use the [security policy](https://github.com/jaypume/vscode-codex-chats-list/blob/main/SECURITY.md) for private vulnerability reports. The extension is independently maintained under the MIT license as a fork of [Codex Project Chats](https://github.com/cixiangtao/codex-project-chats).
