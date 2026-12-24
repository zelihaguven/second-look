# Second Look: Product Requirements

Status: v1 scope, December 2026. Written from the existing code and README; it replaces an earlier draft that was not kept in this repository.

## Problem

AI answers read as confident whether or not they are right. People tend to accept them without checking, a pattern known as automation bias. The answers most worth checking (citations, statistics, exact dates) look the same as the safe ones.

## Goal

Put a short, deliberate pause between reading an AI answer and acting on it, and show the reader what to check.

Second Look does not decide what is true. It points at claims worth checking and leaves the decision to the reader.

## Users

People who use AI answers in study or work and act on them: students, writers, analysts, developers.

## User flow

1. The reader selects an AI answer on any page, right-clicks and chooses **Second Look**. The side panel opens with the text.
2. The panel asks for a first instinct: *Do you trust this?* Yes / Not sure / No. The answer starts the check.
3. The quick check lists up to six claims, each with a type, a risk level, why it might be wrong and how to verify it.
4. The decision buttons stay locked for three seconds.
5. The reader decides: **Use it**, **Verify first** or **Don’t use it**.
6. Both answers go to the trust log, which shows how often the check changed the reader's mind.

The first instinct comes before the result so that it cannot be adjusted in hindsight.

## Design

- **Two eyes carry the idea.** The first is open from the start. The second opens during the three-second pause, so the wait reads as looking again, not as loading.
- **Each answer colors one eye.** Green, yellow and red stand for yes, not sure and no. Two different eyes mean a change of mind. The trust log uses the same pairs, always with the words beside them.
- **One question per screen.** Both questions use the same three buttons in the same places.
- **No score.** Keeping an answer and changing it are treated as equally good. The goal is a deliberate choice, not a different one.

## Requirements

| # | Requirement | Status |
|---|---|---|
| R1 | Open from the context menu on selected text | Done |
| R2 | Quick check runs on the device, with Chrome's built-in Gemini Nano. No account or API key | Done |
| R3 | Say whether the model is ready, still to download, or not available | Done |
| R4 | At most six claims, each with type, risk, reason and a way to verify | Done |
| R5 | Never state that a claim is confirmed | Done, by prompt instruction |
| R6 | Ask for the first instinct before showing any result | Done |
| R7 | Lock the decision for three seconds after the result | Done |
| R8 | Log both answers locally, with a way to clear the log | Done |
| R9 | A practice round that works without the model and is not logged | Done |
| R10 | Run in desktop Chrome with the real Gemini Nano model | To verify |

## Privacy

- The selected text never leaves the device. The extension makes no network requests.
- The trust log stays in `chrome.storage.local`. It keeps the first 120 characters of the text, the two answers and the time, for the last 100 checks.

## Success criteria

- A reader can go from selecting text to a logged decision without instructions.
- The log answers one question at a glance: how often did a second look change my mind?

No usage data is collected, so these are checked by hand with a few people, not by analytics.

## Out of scope for v1

- **Deep check** (a longer, source-backed check). The quick check and the pause already cover the goal, and a deep check would have to send text to the cloud.
- **Cloud fallback.** It needs an account, a key and a backend, and it weakens the privacy promise.
- Automatic scanning of pages. The reader chooses what to check.
- Accounts, sync and export.
- Languages other than English.

## Known limits

- The model can miss a wrong claim or flag a correct one. Its output is a list of things to check, not a verdict.
- The check only works on machines that can run Gemini Nano. Elsewhere the panel says so and the check does not run.
- Input over 6,000 characters is cut, and the panel says so.
