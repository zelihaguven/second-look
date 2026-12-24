# Second Look

A Chrome extension that slows you down for three seconds before you trust an AI answer.
It runs on Chrome's built-in Gemini Nano, so your text never leaves your device.
No account, no API key.

> Status: quick check, trust flow and trust log are in place. See [docs/PRD.md](docs/PRD.md) for scope and what is left.

## Setup

Requires Node 20+ and desktop Chrome 139+ on a machine that can run Gemini Nano:

- Windows 10 or 11, macOS 13+, Linux, or a Chromebook Plus
- at least 22 GB of free space on the drive that holds your Chrome profile
- more than 4 GB of GPU memory, or 16 GB of RAM and 4 CPU cores
- an unmetered connection for the first download

See the [Prompt API docs](https://developer.chrome.com/docs/ai/prompt-api) for the current list.

```bash
npm install
npm run build
```

Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and pick `dist/`.
Use `npm run dev` to rebuild on change (reload the extension after each build).

Chrome downloads Gemini Nano once, on the first check. The line at the bottom of the first screen
says whether the model is ready, still to download, or not available on your device.

## Use

To see how it works first, open the side panel from the toolbar and choose **Try an example**.
The example is a fixed, made-up answer. It runs without the model and is not logged.

1. Select text on any page, right-click, choose **Second Look**.
2. Answer the first question: do you trust it? Your answer starts the quick check.
3. Read the claims while the second eye opens. The decision buttons unlock after three seconds.
4. Choose **Use it**, **Verify first** or **Don’t use it**. The choice goes to your trust log.

The trust log stays in `chrome.storage.local` on your device. It keeps the first 120 characters
of the text and your two answers, for the last 100 checks.

## Where things live

| File | Role |
|---|---|
| `manifest.json` | MV3 manifest (`contextMenus`, `sidePanel`, `storage`) |
| `src/background.ts` | Context menu → opens the side panel, passes the selected text |
| `src/sidepanel.html` / `.ts` / `.css` | Side panel UI |
| `src/ai.ts` | `quickCheck()`, run on Chrome's built-in Prompt API |
| `src/eyes.ts` | Pointer tracking and blinking for the two eyes |
| `src/example.ts` | The practice round |
| `src/prompts.ts` | System prompt, JSON Schema, output validation |
| `src/trustLog.ts` | Trust log: entries, limits, `chrome.storage.local` |
| `src/storage.ts` | Selection hand-off (`chrome.storage.session`) |

## License

Apache-2.0. The typeface is Bricolage Grotesque (SIL Open Font License 1.1).
