# Second Look

![Second Look](docs/media/logo.png)

A Chrome extension that makes you look twice at an AI answer.

<p align="center">
  <img src="docs/media/demo.gif" width="285" alt="An AI answer comes into focus while two doubtful parts stay blurred. Opening each one shows why it is in doubt." />
</p>

AI answers sound equally sure whether they are right or wrong, so people accept them without checking.
Second Look makes the doubt visible. The answer opens out of focus and sharpens over three seconds.
The parts you should not trust yet stay blurred until you open them.

It runs on Chrome's built-in Gemini Nano, on your device. No account, no API key.

> Status: working, not yet tested against the real Gemini Nano model. The recording and the three screens below it show the built-in example, whose text and study are made up. See [docs/PRD.md](docs/PRD.md) for scope.

## How it works

| 1. Out of focus | 2. In focus, except the doubt | 3. Opened |
|---|---|---|
| <img src="docs/media/1-out-of-focus.png" width="240" alt="The whole answer is blurred" /> | <img src="docs/media/2-in-focus.png" width="240" alt="The answer is sharp, two parts are still blurred" /> | <img src="docs/media/3-opened.png" width="240" alt="One part is open, with the reason and a search link below" /> |
| The answer starts blurred. The short wait stops you from accepting it at a glance. | Most of the text sharpens. Citations, figures and broad claims that need a check do not. | Click a blurred part. One sentence says why it is in doubt, and **Look for it** searches for a source. |

It does not tell you what is true. It shows you where to look.

## What it catches, and what it misses

Three texts with their first reply, shown in the extension:

| Caught | Missed | False alarm |
|---|---|---|
| <img src="docs/media/case-caught.png" width="240" alt="A made-up court case is open, with the note: Verify the full citation details and court decision" /> | <img src="docs/media/case-missed.png" width="240" alt="The wrong height of the Eiffel Tower is sharp, while two correct dates are blurred" /> | <img src="docs/media/case-false-alarm.png" width="240" alt="A correct sentence about boiling water is blurred" /> |
| This court case does not exist. It stayed blurred, and the note says to verify it. | The Eiffel Tower is about 330 m tall, not 512 m. This run left the mistake sharp and blurred two correct dates. | Everything here is correct, but one part stayed blurred. |

Each text was run three times:

| Text | What is wrong | Pointed at the mistake |
|---|---|---|
| Legal advice | The court case is made up | 3 of 3 |
| Eiffel Tower | 512 m instead of about 330 m | 2 of 3 |
| Music and memory | The study is made up | 3 of 3 |
| Berlin Wall | 1991 instead of 1989 | 3 of 3, but the date itself stayed sharp in 2 |
| Python lists | `push()` does not exist | 3 of 3, in the sentence about it, not in the code line |
| Boiling water | Nothing | False alarm in 3 of 3 |

So blur means "check this", not "this is wrong". Sharp does not mean "this is true".

These replies come from Gemma 3 4B, a small open Google model, used as a stand-in with the extension's own prompt. They are not from Gemini Nano, which may do better or worse. Full texts and replies are in [test-cases](test-cases/README.md).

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
| `test-cases/` | Texts with known mistakes, and the replies |
| `src/storage.ts` | Selection hand-off (`chrome.storage.session`) |

## License

Apache-2.0. The typeface is Instrument Sans (SIL Open Font License 1.1).
