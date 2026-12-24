# Second Look: Product Requirements

Status: v1 scope, December 2026.

## Problem

AI answers read as confident whether or not they are right. People tend to accept them without checking, a pattern known as automation bias. The parts most worth checking (citations, statistics, broad claims) look exactly like the safe ones.

## Goal

Make doubt visible. The reader should see, without reading any explanation, which parts of an answer have not earned trust.

Second Look does not decide what is true. It points at what to check and leaves the decision to the reader.

## Users

People who act on AI answers in study or work: students, writers, analysts, developers.

## The idea

Focus stands for trust. The whole answer starts blurred and sharpens over three seconds. Doubtful parts stay blurred until the reader opens them.

This does three jobs with one effect: it forces a short pause, it shows where the doubt is, and it asks for an action on exactly those parts.

## User flow

1. Select an AI answer on any page, right-click, choose **Second Look**.
2. The answer opens blurred in the side panel while the model reads it, then comes into focus over three seconds.
3. Open a blurred part. It sharpens, the rest steps back, and one sentence says why it is in doubt.
4. **Look for it** searches for that part: Google Scholar for citations, Google for the rest.

## Requirements

| # | Requirement | Status |
|---|---|---|
| R1 | Open from the context menu on selected text and start without another click | Done |
| R2 | Run on the device with Chrome's built-in Gemini Nano. No account or API key | Done |
| R3 | Blur medium and high risk claims in place, at most four | Done |
| R4 | List a claim under the text when its quote cannot be found in it | Done |
| R5 | One sentence and one search link per claim | Done |
| R6 | Never state that an answer is correct, also when nothing stands out | Done |
| R7 | If the check fails, dim the text and say it was not checked | Done |
| R8 | Work by keyboard and screen reader, and respect reduced motion | Done, not tested with a screen reader |
| R9 | An example that works without the model | Done |
| R10 | Run in desktop Chrome with the real Gemini Nano model | To verify |

## Privacy

- The check runs on the device. The extension makes no network requests of its own.
- **Look for it** opens a normal web search with that part of the text, only when clicked.
- The selected text is kept in memory for the browser session. Nothing is written to disk.

## Success criteria

- Someone who has never seen it can say what the blur means after one use.
- They open at least one blurred part without being told to.

No usage data is collected, so these are checked by hand with a few people.

## Decided against

- **Asking for a trust rating before and after, with a log.** Built and removed. It measured changes of mind, but it added questions, buttons and reading to a product about looking.
- **Cloud model.** It needs an account, a key and a backend, and weakens the privacy promise.
- **Risk labels.** The blur already says it.

## Out of scope for v1

Source-backed checking, automatic scanning of pages, accounts, sync, and languages other than English.

## Known limits

- The model can miss a wrong claim or blur a correct one.
- The check only works on machines that can run Gemini Nano.
- Only the first 6,000 characters are checked, and the panel says so.
