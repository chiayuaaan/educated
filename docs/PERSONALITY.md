# Notable-person personality match

## Scope and entry points

The original executive summary, page 5, calls for a personality-style quiz with a notable-person match, matching traits, further information and a shareable result. This implementation adds:

- `/personality`: introduction and 16-question quiz.
- `/personality/results`: a separate final page with an illustrated match, explanations, four percentage pairs, related learning content and sharing.
- A **Find your match** entry in the People world and the desktop world navigation. On phones, the People entry remains available without crowding the top navigation.

The questions, dimensions and historical archetypes are new editorial content. The brief does not prescribe a validated personality instrument. This is a playful learning-style reflection, not official MBTI, a psychological assessment, a diagnosis, or a measure of a historical person's actual personality. It does not infer political affiliation or endorsement of a person's beliefs.

## Content and scoring

`content/personality.ts` owns the questions, answer labels, axis labels, editorial archetypes, factual anchors, source links and recommendations. `lib/personality.ts` contains pure validation and scoring functions.

There are four dimensions, each with four questions:

| Dimension   | Left pole    | Right pole  |
| ----------- | ------------ | ----------- |
| Exploration | Imaginative  | Practical   |
| Attention   | People-first | Idea-first  |
| Work rhythm | Deliberate   | Spontaneous |
| Expression  | Reflective   | Expressive  |

Each dimension has two positively keyed questions and two reverse-keyed questions. Neither pole is presented as a better answer. The five choices have values -2, -1, 0, 1 and 2. Multiply each answer by the item's direction, sum the four answers for an axis, and add 8. The resulting integer bin is between 0 and 16.

The exact left percentage is `bin / 16 * 100`. Displayed percentages are rounded to whole numbers, and the right percentage is `100 - displayedLeft`, so each pair totals 100. A 50/50 pair is labelled balanced. Percentages describe the balance of these answers, not confidence, clinical strength, or the percentage of a historical person someone is.

Eight equally weighted editorial learning archetypes are available: Marie Curie, Albert Einstein, Isaac Newton, Nelson Mandela, Frida Kahlo, Vincent van Gogh, Leonardo da Vinci and Hypatia. Their target vectors are authored associations inspired by public work; the historical people were not tested or assigned real MBTI types. A smallest mean squared distance across the four exact percentages selects the closest vector. Stable ID ordering resolves exact ties. A close second match is disclosed when the normalized distance gap is below 0.005. If every axis is within 12.5 points of the midpoint, a balanced-result note tempers the headline.

Three explanations combine the user's actual axis insights with editorial connections to the matched person's public work. The result also offers two other nearby minds, a small activity and two existing learning routes. These are curated links, not AI-generated recommendations. No unsupported individual profile routes are linked.

## Factual anchors and images

Institutional sources support short public-work descriptions, **not psychological scores**:

- [Nobel Prize: Marie and Pierre Curie, polonium and radium](https://www.nobelprize.org/prizes/lists/marie-and-pierre-curie-and-the-discovery-of-polonium-and-radium/)
- [Max Planck Society: Albert Einstein](https://www.nobel.mpg.de/en/albert-einstein)
- [Royal Society: Newton's Principia](https://royalsociety.org/news/2012/the-fishy-blunder-that-nearly-prevented-newtons-masterpiece-from-being-published/)
- [Nelson Mandela Foundation: biography](https://www.nelsonmandela.org/biography)
- [National Museum of Women in the Arts: Frida Kahlo](https://nmwa.org/art/artists/frida-kahlo/)
- [Van Gogh Museum: Vincent's life](https://www.vangoghmuseum.nl/en/art-and-stories/vincents-life-1853-1890)
- [The Metropolitan Museum of Art: Leonardo da Vinci, Master Draftsman](https://www.metmuseum.org/exhibitions/listings/2003/leonardo-da-vinci)
- [University of St Andrews: Hypatia](https://mathshistory.st-andrews.ac.uk/Biographies/Hypatia/)

The result shows its relevant source link. Keep the limited historical record around Hypatia clear; do not invent surviving first-person writings or private personality facts.

Portraits reuse the site's existing illustrated assets through `DiscussionPortrait`. No new bitmap images were generated for this feature. Scoped portrait positioning avoids importing or changing the roundtable layout. New decorative marks are code-native SVG/CSS. The interface uses cobalt, lilac, yellow and warm white rather than green, while preserving original portrait colours.

## Persistence and sharing

`PersonalityProvider` retains answers and results across the quiz/results routes. Draft and result data are validated before use. Progress and results are stored in `sessionStorage`, under versioned `educated:personality:*:v1` keys. They remain in the current browser tab, not an account. Invalid data safely falls back to a new quiz. With storage blocked, the current visit still works in memory. Closing the tab may remove saved progress.

There is no personality API endpoint, OpenAI call, backend storage or analytics added by this feature. Individual answers are not sent to a server.

Sharing is an explicit button action that creates a link such as `/personality/results?v=1&p=12.4.14.10`. It contains only the four exact score bins, not the sixteen individual responses or a name. Anyone with the link can read the score profile. As with other URLs, a shared URL may be visible in browser history, hosting logs or to the service where the user posts it. The application does not post the link automatically. A shared result does not overwrite the viewer's local quiz. Clipboard failures leave a selectable link and an explanatory message.

Malformed, repeated, unsupported-version or out-of-range score parameters are rejected rather than silently replaced by the viewer's own result. There are no trusted result/person IDs in the URL. Results request no search indexing. Change the version and storage keys if axes, scoring or archetype semantics change; old links must not silently acquire new meanings.

## Interaction and accessibility

- Native labelled radio inputs and keyboard-operable controls.
- Explicit Next/Previous rather than automatic advance on selection.
- Next disabled until the current question is answered; completion requires all sixteen answers, including valid neutral answers.
- Progress reports answered count and percentage through an accessible progress bar.
- Question headings receive focus after moving between questions.
- Two-sided bars have accessible labels containing both percentages.
- Visible focus states, reduced-motion support and responsive, naturally scrollable phone layouts.
- Retake clears only this quiz's draft and result, not other learning histories.

`tests/personality.test.ts` covers keyed questions, both extremes, neutral answers, percentage rounding, incomplete and malformed input, all eight reachable archetypes, tie determinism, validated share links and corrupted drafts. `tests/personality-flow.test.tsx` covers the full interaction, previous-answer editing, persistence, storage failure, sharing and invalid/missing-result states. Browser QA additionally checks the real desktop/phone flow and portrait crops.
