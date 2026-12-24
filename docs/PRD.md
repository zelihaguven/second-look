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

## Requirements

| # | Requirement | Status |
|---|---|---|
| R1 | Open from the context menu on selected text | Done |
| R2 | Quick check runs on-device first (Gemini Nano), with a cloud fallback | Done |
| R3 | Show which engine ran, and say so when the text left the device | Done |
| R4 | At most six claims, each with type, risk, reason and a way to verify | Done |
| R5 | Never state that a claim is confirmed | Done, by prompt instruction |
| R6 | Ask for the first instinct before showing any result | Done |
| R7 | Lock the decision for three seconds after the result | Done |
| R8 | Log both answers locally, with a way to clear the log | Done |
| R9 | Run on a real Chrome profile with a configured Firebase project | To verify |

## Privacy

- On-device checks keep the text in the browser.
- Cloud checks send the selected text to the Gemini API through Firebase. The panel says so each time.
- The trust log stays in `chrome.storage.local`. It keeps the first 120 characters of the text, the two answers and the time, for the last 100 checks.

## Success criteria

- A reader can go from selecting text to a logged decision without instructions.
- The log answers one question at a glance: how often did a second look change my mind?

No usage data is collected, so these are checked by hand with a few people, not by analytics.

## Out of scope for v1

- **Deep check** (a longer, source-backed check). The quick check and the pause already cover the goal, and a deep check would always send text to the cloud.
- Automatic scanning of pages. The reader chooses what to check.
- Accounts, sync and export.
- Languages other than English for the on-device model.

## Known limits

- The model can miss a wrong claim or flag a correct one. Its output is a list of things to check, not a verdict.
- App Check uses the debug provider, because reCAPTCHA providers load a remote script and Manifest V3 forbids that. This suits local use. A Chrome Web Store release needs a different setup.
- Input over 6,000 characters is cut, and the panel says so.
