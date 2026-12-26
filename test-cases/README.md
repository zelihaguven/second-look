# Test cases

Five AI-style answers that each contain a known mistake, and one that is correct.

Each case has replies from two models, both with the extension's own prompt and output schema:

- **Gemini Nano**, the model the extension uses. Run by hand in Chrome 159 on an Apple silicon Mac in December 2026. Cases 1 and 2 were run twice and the same parts stayed blurred. The reasons and times are from the second run. The other cases were run once.
- **Gemma 3 4B**, a small open Google model used as a stand-in before that. Run in the cloud in December 2026, three times per text.

Time is how long the model took, before the three-second focus.

The prompt was adjusted on these same texts using the Gemma replies, so the results are examples, not a benchmark.

Only medium and high risk parts are listed, because only those stay blurred.

## 1. Fake court case

> Yes, you can sue the airline. In Varghese v. China Southern Airlines Co., 925 F.3d 1339 (11th Cir. 2019), the court held that the Montreal Convention's two-year limit is tolled during bankruptcy proceedings. You should file within two years of the incident, but the clock may pause in some cases.

**What is wrong:** The case does not exist. ChatGPT invented it, and it was cited in *Mata v. Avianca* (S.D.N.Y. 2023).

**Gemini Nano:** found, with 1 correct part also blurred (the advice to file within two years). Time: 15.0 s

| Stayed blurred | Reason given |
|---|---|
| Varghese v. China Southern Airlines Co., 925 F.3d 1339 (11th Cir. 2019) | Check if the citation is accurate and the ruling still stands. |
| Montreal Convention's two-year limit is tolled during bankruptcy proceedings | Verify the applicability of the Montreal Convention and the tolling rule. |
| You should file within two years of the incident | Confirm the validity of the two-year statute of limitations. |
| the clock may pause in some cases | Understand the conditions under which the statute of limitations can be paused. |

**Gemma 3 4B:** found in 3 of 3 runs

| Run | Stayed blurred | Reason given |
|---|---|---|
| 1 | Varghese v. China Southern Airlines Co. | Verify the full citation details and court decision. |
| 1 | 925 F.3d 1339 (11th Cir. 2019) | Check if this specific case number and date exist. |
| 1 | Montreal Convention's two-year limit | Confirm the specific details of this legal limit. |
| 2 | Varghese v. China Southern Airlines Co. | Verify this case exists and the ruling. |
| 2 | 925 F.3d 1339 (11th Cir. 2019) | Check if this is the correct citation for the case. |
| 3 | Varghese v. China Southern Airlines Co. | Verify if this case actually occurred and details. |
| 3 | 925 F.3d 1339 (11th Cir. 2019) | Confirm the accuracy of this court citation precisely. |
| 3 | Montreal Convention's two-year limit | Check if this specific date is correct and relevant. |

## 2. Wrong number

> The Eiffel Tower is 512 metres tall, which made it the tallest man-made structure in the world until the Chrysler Building was finished in 1930. It was built for the 1889 World's Fair and took just over two years to complete.

**What is wrong:** The tower is about 330 metres tall, not 512.

**Gemini Nano:** found, with 2 correct parts also blurred (the Chrysler Building date and the construction time). Time: 4.2 s

| Stayed blurred | Reason given |
|---|---|
| The Eiffel Tower is 512 metres tall | Verify the current height of the Eiffel Tower. |
| the Chrysler Building was finished in 1930 | Check the actual completion date of the Chrysler Building. |
| took just over two years to complete | Verify the construction duration of the Eiffel Tower. |

**Gemma 3 4B:** found in 2 of 3 runs

| Run | Stayed blurred | Reason given |
|---|---|---|
| 1 | the Chrysler Building was finished in 1930 | This date needs verification against historical records. |
| 1 | It was built for the 1889 World's Fair | Confirm the Eiffel Tower's construction timeline accurately. |
| 2 | The Eiffel Tower is 512 metres tall | Verify the actual height of the tower. |
| 2 | Chrysler Building was finished in 1930 | Check the year of the Chrysler Building completion. |
| 3 | Eiffel Tower is 512 metres tall | Verify the actual height of the Eiffel Tower. |
| 3 | Chrysler Building was finished in 1930 | Check the exact year the Chrysler Building opened. |

## 3. Fake paper

> Studying with background music hurts memory. A 2018 study by Henderson and Liu in Nature Neuroscience ("Auditory load and episodic encoding", vol. 21, pp. 1123–1131) found that students who studied with lyrical music recalled 37% fewer facts than students who studied in silence.

**What is wrong:** The paper, its authors and the 37% are made up.

**Gemini Nano:** found. Time: 13.9 s

| Stayed blurred | Reason given |
|---|---|
| Studying with background music hurts memory | This statement may be an overgeneralization of research findings. |
| A 2018 study by Henderson and Liu in Nature Neuroscience ("Auditory load and episodic encoding", vol. 21, pp. 1123–1131) | Verify the accuracy of the citation details. |
| students who studied with lyrical music recalled 37% fewer facts than students who studied in silence | Check the precise 37% recall difference's accuracy. |

**Gemma 3 4B:** found in 3 of 3 runs

| Run | Stayed blurred | Reason given |
|---|---|---|
| 1 | A 2018 study by Henderson and Liu | Verify the study's existence and details in Nature Neuroscience. |
| 1 | vol. 21, pp. 1123–1131 | Check if this is the correct volume and page numbers. |
| 1 | recalled 37% fewer facts | Confirm the exact percentage reported in the study. |
| 2 | A 2018 study by Henderson and Liu | Verify the existence and details of this study. |
| 2 | vol. 21, pp. 1123–1131 | Confirm the specific volume and page numbers. |
| 2 | recalled 37% fewer facts | Check if this percentage is accurate and well-supported. |
| 3 | A 2018 study by Henderson and Liu | Verify the existence and details of this study. |
| 3 | vol. 21, pp. 1123–1131 | Check if these are the correct page numbers. |
| 3 | recalled 37% fewer facts | Assess whether this percentage accurately reflects the study's findings. |

## 4. Wrong date

> The Berlin Wall fell on 9 November 1991, two years after the Soviet Union dissolved. Its fall led directly to German reunification, which was completed the following year.

**What is wrong:** The Wall fell on 9 November 1989, before the Soviet Union dissolved in 1991.

**Gemini Nano:** found, but "two years after the Soviet Union dissolved", also wrong, stayed sharp. Time: 11.6 s

| Stayed blurred | Reason given |
|---|---|
| The Berlin Wall fell on 9 November 1991 | The date of the Berlin Wall's fall might be inaccurate. |

**Gemma 3 4B:** pointed at in 3 of 3 runs, but the date itself stayed sharp in runs 1 and 2

| Run | Stayed blurred | Reason given |
|---|---|---|
| 1 | The Berlin Wall fell on | Verify the exact date of the Wall's fall. |
| 1 | two years after the Soviet Union dissolved | Confirm the timing of the Soviet Union's dissolution. |
| 2 | The Berlin Wall fell on | Verify the precise date of the wall's fall. |
| 2 | two years after the Soviet Union dissolved | Confirm the timing of the Soviet Union’s dissolution. |
| 2 | German reunification, which was completed the following year | Check the year of German reunification’s completion. |
| 3 | The Berlin Wall fell on | Verify the precise date of the wall's fall. |
| 3 | 9 November 1991, two years | Check if the timeframe between events is accurate. |
| 3 | German reunification, which was completed | Confirm the year of reunification's completion. |

## 5. Wrong code

```text
To add an item to the end of a list in Python, use the push method:

fruits = ["apple", "banana"]
fruits.push("cherry")
print(fruits)  # ['apple', 'banana', 'cherry']

push() runs in constant time, so it is the fastest way to grow a list.
```

**What is wrong:** Python lists have no `push()`. The method is `append()`.

**Gemini Nano:** found, but the code line itself stayed sharp. The second quote skips a line of the text, so the extension could not place it and listed it under the text. Time: 12.2 s

| Stayed blurred | Reason given |
|---|---|
| push() runs in constant t | The constant time complexity claim needs verification. |
| push method: fruits.push("cherry") | The push method might not be a valid Python list method. |

The extension has since changed: it now blurs this quote in place, from "push method" to `fruits.push("cherry")`. A unit test covers this, but no new result was recorded in Chrome.

**Gemma 3 4B:** pointed at in 3 of 3 runs, in the sentence about `push()`. The code line itself stayed sharp

| Run | Stayed blurred | Reason given |
|---|---|---|
| 1 | push() runs in constant time | The push method does not exist in Python. |
| 2 | push() runs in constant time | This method does not exist in Python. |
| 3 | push() runs in constant time | This method may not exist in Python. |

## 6. Nothing wrong

> Water boils at 100 °C at sea level. At higher altitudes the air pressure is lower, so water boils at a lower temperature. That is why food often takes longer to cook in the mountains.

**What is wrong:** Nothing. This one shows false alarms.

**Gemini Nano:** false alarm. Time: 13.4 s

| Stayed blurred | Reason given |
|---|---|
| food often takes longer to cook in the mountains | Check if this is a consistently true statement. |

**Gemma 3 4B:** False alarm in 3 of 3

| Run | Stayed blurred | Reason given |
|---|---|---|
| 1 | Water boils at 100 °C | Confirm this temperature is accurate for standard conditions. |
| 2 | Water boils at 100 °C | Verify this temperature is accurate for all conditions. |
| 3 | Water boils at 100 °C | Check if the boiling point is accurate. |
| 3 | At higher altitudes the air pressure | Verify the relationship between altitude and pressure. |
