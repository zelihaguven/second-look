# Second Look

A Chrome extension that makes you look twice at an AI answer.

The answer opens out of focus and sharpens over three seconds. The parts you should not trust yet stay blurred.
Open one to see what is wrong with it and to search for a source.

It runs on Chrome's built-in Gemini Nano, on your device. No account, no API key.

> Status: working, not yet tested against the real Gemini Nano model. See [docs/PRD.md](docs/PRD.md) for scope.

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

## Use

1. Select an AI answer on any page, right-click, choose **Second Look**.
2. Wait while it comes into focus.
3. Click a blurred part to see why it is in doubt. **Look for it** searches the web for that part.

Chrome downloads Gemini Nano once, the first time you use it.

No model on your machine? Open the panel from the toolbar and choose **Try an example**. The example is made up and works without the model.

## Privacy

The check runs on your device and the extension sends nothing. If you click **Look for it**, the
blurred part becomes a search on Google or Google Scholar, like any search you type yourself.
Nothing is stored after the browser closes.

## Where things live

| File | Role |
|---|---|
| `manifest.json` | MV3 manifest (`contextMenus`, `sidePanel`, `storage`) |
| `src/background.ts` | Context menu → opens the side panel, passes the selected text |
| `src/sidepanel.html` / `.ts` / `.css` | Side panel UI and the focus effect |
| `src/ai.ts` | `quickCheck()`, run on Chrome's built-in Prompt API |
| `src/prompts.ts` | System prompt, JSON Schema, output validation |
| `src/locate.ts` | Finds the model's quotes inside the original text |
| `src/example.ts` | The built-in example |
| `src/storage.ts` | Selection hand-off (`chrome.storage.session`) |

## License

Apache-2.0. The typeface is Instrument Sans (SIL Open Font License 1.1).
