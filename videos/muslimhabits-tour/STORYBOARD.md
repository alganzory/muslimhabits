---
format: 1080x1920
duration: 30s
message: "Keep your daily ibadah on track: one tap a day, and your streak shows it"
arc: Demo Loop — hook → product intro → demo (today · presets · custom schedule · streaks) → CTA
audience: Muslims who want a simple, private way to stay consistent with daily worship
music: none
mode: autonomous
---

## Video direction

- **Palette (from frame.md, re-grounded dark to match the product):** every frame sits on a full-bleed
  **ink #141414** ground clip. App surfaces use the app's own tokens: surface #2a2a29, border-soft
  #333331, border #474643, cream #f9f8f4 text, muted #7b7b74. **Clay #be5b3d = things you can act on**
  (buttons, the selected chip, the tap). **Sage #7f9166 / sage-soft #b9c7a4 = done** (checkmarks, rail
  marks, progress). Never clay for "done", never sage for "action". One clay moment per frame.
- **Type:** display = Newsreader 400, sentence case, tight negative tracking (headlines, habit titles,
  wordmark). Body/UI = Inter. Kicker = JetBrains Mono uppercase with the coral ✱ spike (2–4 words max).
  Wordmark is always `Muslim` cream + `Habits` clay, Newsreader.
- **The phone:** feature frames show the app inside one consistent, minimal phone silhouette (rounded
  ~64px slab, 1px border #333331, ink screen, no notch clutter, no status-bar icons beyond a tiny
  time), ~78% frame width, centered in the lower ~65% of the frame; a Newsreader headline + kicker sit
  in the upper third above it. The phone is the same size/position in frames 3, 4, 5 so push-slides
  feel like one device changing screens.
- **Motion grammar:** smooth long-tail `power3` settles everywhere; no bounce, no overshoot. Reveals are
  paced to the on-screen text cues (there is no voiceover; the headline IS the cue — it lands
  first, then the UI demonstrates it). Taps = cursor-free: a soft circular press ripple in clay on
  the target + `press-release-spring` compression. No infinite loops, no random, `fromTo` entrances.
- **Rhythm:** hook (frame 1) and intro (frame 2) are calm reads; frames 3–6 are the active demo run;
  frame 2 and frame 7 are held breathers. Frame 6's count-up is the energy peak.
- **Negative list:** no Arabic/RTL UI, no push-notification banners, no mosque/crescent clip-art,
  no stock photos, no purple/blue gradients, no bokeh, no glows except one soft clay bloom behind the
  final wordmark. No undo/uncheck gestures (completions are one-way). Never show completing a past or
  future day. No slideshow (front-load then freeze), no screensaver (independent floating), no lazy
  breathing, no back-half pans.
- **Caption band:** no captions (no narration), but keep the bottom ~12% clear of key content.

## Frame 1 — Consistency hook

- scene: A hadith on consistency builds line by line on a dark field
- voiceover: ""
- onscreen: "The most beloved deeds to Allah" / "are the most consistent," / "even if small." / cite: "— Sahih al-Bukhari"
- duration: 4s
- transition_in: cut
- status: animated
- src: compositions/frames/01-hook.html
- type: hook
- persuasion: Authority by association
- beat: aspiration + recognition
- blueprint: kinetic-type-beats (Adapt)
- asset_candidates:
- focal: typography
- roles: none (typography-only)
- sfx:

narrativeRole: Speak the viewer's own motivation before any product appears.
keyMessage: Small deeds, done consistently, are what matter.

Adapt: keep the statement building across beats onto a payoff; the payoff is the word "consistent" taking the clay accent rather than a spring pop.
Scene 1 (0.0–1.1s): ink ground; tiny ✱ kicker "A REMINDER" fades up top-left of the text block; line 1 "The most beloved deeds to Allah" arrives via per-word staggered reveal (`dynamic-content-sequencing`) — display Newsreader, left-aligned block centered vertically, ~84% width, cream.
Scene 2 (1.1–2.3s): line 2 "are the most consistent," reveals word-by-word below it; the word "consistent" settles in clay (`asr-keyword-glow`, restrained — color + tiny scale only, no bloom).
Scene 3 (2.3–3.2s): line 3 "even if small." reveals in Newsreader italic, cream.
Scene 4 (3.2–4.0s): cite "— Sahih al-Bukhari" fades up in Inter muted beneath; hold still.

## Frame 2 — Meet MuslimHabits

- scene: The wordmark resolves with a one-line promise
- voiceover: ""
- onscreen: "MuslimHabits" / "A habit tracker for your daily ibadah."
- duration: 3s
- transition_in: blur-crossfade
- status: animated
- src: compositions/frames/02-intro.html
- type: product_intro
- persuasion: Category announcement
- beat: clarity + calm
- blueprint: titlecard-reveal (Reproduce)
- asset_candidates:
- focal: wordmark
- roles: none (typography-only)
- sfx:

narrativeRole: Name the product as the answer to the hook.
keyMessage: This is the tool for staying consistent.

Scene 1 (0.0–1.2s): centered; wordmark "Muslim" (cream) + "Habits" (clay) in large Newsreader rises in with a single slide-up crossfade (`power3`), ~70% width — the ONE restrained move.
Scene 2 (1.2–2.2s): subline "A habit tracker for your daily ibadah." fades up beneath in Inter muted-cream; a 1px hairline rule draws between them (`svg-path-draw`).
Scene 3 (2.2–3.0s): held still read.

## Frame 3 — Today: one tap

- scene: The Today screen; tapping Morning Adhkar marks it done and the count ticks up
- voiceover: ""
- onscreen: kicker "✱ TODAY" / headline "One tap. Done for today."
- duration: 6s
- transition_in: zoom-through
- status: animated
- src: compositions/frames/03-today.html
- type: feature_showcase
- persuasion: Show-don't-tell proof
- beat: ease + satisfaction
- blueprint: device-surface-showcase (Adapt)
- asset_candidates:
- focal: phone Today screen (rebuilt UI)
- roles: phone = hero · headline = supporting
- sfx:

narrativeRole: Demonstrate the core loop — today's habits, one tap to complete.
keyMessage: Completing a habit is a single tap.

UI to rebuild (exact app copy): screen header kicker "TODAY" (Inter xs uppercase muted), date "Monday, 21 September" (Newsreader ~2xl cream), "1 of 3 done" (Inter sm muted, tabular). Top-right a small secondary pill button "Add habit". Three HabitCards (rounded-card 14px, surface #2a2a29, 1px border #333331): (a) "5:15 AM" / "Morning Adhkar" / outline button "Mark done" (clay-soft text, clay/45 border) / rail of 7 marks: 6 sage + today as the clay-ring open slot / "6 in a row". (b) "Any time" / "Read Qur'an" / done: sage-soft ✓ "5:42 AM" / rail 7 sage (today filled) / "12 in a row". (c) "Any time" / "Fast Monday & Thursday" / "Mark done" / rail 6 sage + today open / "6 in a row". Order: Morning Adhkar (5:15 AM) first, then the two "Any time" habits.
Adapt: keep the device held as hero while its screen changes state through the real flow (cursorless stepwise-flow variant); one state change, not a carousel.
Scene 1 (0.0–1.3s): kicker "✱ TODAY" then headline "One tap. Done for today." reveal per-word in the upper third (Newsreader, cream; "Done" stays cream — no clay here, clay is spent on the tap).
Scene 2 (0.6–2.4s): the phone rises into the lower 65% (`power3`); inside it, header then the three cards reveal in a short stagger top→bottom (`dynamic-content-sequencing`).
Scene 3 (2.4–3.6s): tap on Morning Adhkar's "Mark done": clay press ripple + button compression (`press-release-spring`; the ripple is a simple expanding clay circle, no visible cursor); button label flips to "Saving…" for ~0.4s.
Scene 4 (3.6–5.0s): the button is replaced by sage-soft ✓ "5:31 AM"; today's open clay-ring slot on that card's rail fills sage (`stat-bars-and-fills`); streak text ticks "6 in a row" → "7 in a row"; header count swaps "1 of 3 done" → "2 of 3 done" (`discrete-text-sequence`).
Scene 5 (5.0–6.0s): held read, still.

## Frame 4 — Start from presets

- scene: The five presets cascade in; Read Surah Al-Kahf is picked
- voiceover: ""
- onscreen: kicker "✱ ADD A HABIT" / headline "Start from a preset."
- duration: 5s
- transition_in: push-slide LEFT
- status: animated
- src: compositions/frames/04-presets.html
- type: feature_showcase
- persuasion: Friction reduction
- beat: ease + belonging
- blueprint: grid-card-assemble (Adapt)
- asset_candidates:
- focal: preset list inside the phone
- roles: phone = hero · headline = supporting
- sfx:

narrativeRole: Show that getting started takes no setup — the common acts of worship are ready.
keyMessage: The usual habits are one pick away.

UI to rebuild: inside the phone, screen title "New habit" (Newsreader), kicker "PRESETS". Five preset cards, single column (surface, border-soft, rounded-card), each: title (Newsreader lg cream), description (Inter sm muted), schedule label (Inter xs uppercase tracked muted): "Read Qur'an" / "A daily portion, however short." / "EVERY DAY" · "Morning Adhkar" / "Remembrance after Fajr, before the day starts." / "EVERY DAY" · "Evening Adhkar" / "Remembrance between Asr and Maghrib." / "EVERY DAY" · "Read Surah Al-Kahf" / "The Friday reading." / "FRIDAYS" · "Fast Monday & Thursday" / "The twice-weekly voluntary fast." / "MON · THU". Below: small muted link "Or create a custom habit".
Adapt: keep the staggered cascade assembling a vertical list and holding; the payoff is one card being picked instead of a zoom-out.
Scene 1 (0.0–1.0s): kicker + headline reveal in the upper third.
Scene 2 (0.5–2.6s): the five preset cards self-assemble top→bottom in a staggered cascade (`dynamic-content-sequencing`), each rising a short distance and settling (`power3`).
Scene 3 (2.8–3.8s): "Read Surah Al-Kahf" is tapped: its border turns clay and surface lifts to surface-hover (#34342f), clay press ripple (`press-release-spring`).
Scene 4 (3.8–5.0s): a compact confirmation pill slides up at the bottom of the phone screen: clay primary button "Add habit" with "Fridays" chip beside it; hold.

## Frame 5 — Your own schedule

- scene: A custom habit gets its own weekdays and a reminder time
- voiceover: ""
- onscreen: kicker "✱ CUSTOM" / headline "Your days. Your time."
- duration: 5s
- transition_in: push-slide LEFT
- status: animated
- src: compositions/frames/05-schedule.html
- type: feature_showcase
- persuasion: Control / personalization
- beat: control
- blueprint: panel-edit-live-sync (Adapt)
- asset_candidates:
- focal: the habit form inside the phone
- roles: phone = hero · headline = supporting
- sfx:

narrativeRole: Show it bends to the viewer's own routine, beyond the presets.
keyMessage: Any habit, any weekdays, with a reminder time.

UI to rebuild: form inside the phone. Field label "TITLE" (Inter xs uppercase muted) + input (ink bg, 1px border #474643, rounded 10px) where "Give sadaqah" types in. "REPEATS" legend + pill row: "Every day" · "Weekdays" · "Weekend" · "Custom days" (Custom days selected = clay fill, cream text; others ink bg, border, muted text). Below a 7-column weekday grid "Sun Mon Tue Wed Thu Fri Sat" (h-11, rounded 10px; selected = clay border + clay/15 fill + cream text). "REMINDER" row with a toggle (off = border track; on = clay track) and a time field "9:00 PM". Bottom: clay primary "Save habit".
Adapt: keep the coupled "change this, watch it change" — each control flip updates the live summary line under the title ("Mondays and Fridays · 9:00 PM"), which is the bound surface. No cursor; caret only.
Scene 1 (0.0–1.0s): kicker + headline reveal in upper third; phone form is already present (same device position as frame 4 — it arrived via push-slide).
Scene 2 (0.6–1.8s): "Give sadaqah" types into the title input with a caret (`discrete-text-sequence` + `context-sensitive-cursor`).
Scene 3 (1.8–3.2s): "Custom days" pill flips to selected (clay) — then "Mon" and "Fri" cells toggle on one after the other (clay/15); the summary line under the title updates live "Mondays" → "Mondays and Fridays" (`discrete-text-sequence`).
Scene 4 (3.2–4.3s): reminder toggle slides on (track turns clay, knob travels `power3`), the time field reveals "9:00 PM"; summary gains "· 9:00 PM".
Scene 5 (4.3–5.0s): hold still.

## Frame 6 — Watch it add up

- scene: A big occurrence rail fills mark by mark as the streak counts up
- voiceover: ""
- onscreen: kicker "✱ STREAKS" / headline "Watch it add up." / number "30" + unit "IN A ROW"
- duration: 4s
- transition_in: crossfade
- status: animated
- src: compositions/frames/06-streaks.html
- type: benefit_highlight
- persuasion: Future pacing
- beat: motivation + pride
- blueprint: dataviz-countup (Adapt)
- asset_candidates:
- focal: the enlarged occurrence rail + streak number
- roles: rail = hero · number = hero · headline = supporting
- sfx:

narrativeRole: Pay off the hook — consistency made visible over time.
keyMessage: Your consistency becomes something you can see.

Adapt: keep the count-up as hero, but the "chart" is the app's own OccurrenceRail blown up — a grid of 5 rows × 7 pill marks (35 days, a month of days); no camera push-through, the number grows with value (`counting-dynamic-scale`). No phone here — the app's rail is lifted out and enlarged.
Scene 1 (0.0–0.9s): kicker + headline reveal upper third.
Scene 2 (0.7–3.4s): centered: the 5×7 grid of pill marks appears as empty border-grey pills, then fills sage mark by mark left→right, row by row, accelerating (`stat-bars-and-fills`) — 30 marks fill; the last 5 stay grey EXCEPT the very next one which is the clay-ring "today" open slot; simultaneously the number beneath counts 0 → 30 in Newsreader (number-hero) with mono unit "IN A ROW" (`counting-dynamic-scale`).
Scene 3 (3.4–4.0s): settle; the number holds; subtle jitter at most.

## Frame 7 — Small deeds. Every day.

- scene: Wordmark lockup and tagline close the video
- voiceover: ""
- onscreen: "MuslimHabits" / "Small deeds. Every day."
- duration: 3s
- transition_in: zoom-through
- status: animated
- src: compositions/frames/07-outro.html
- type: branding
- persuasion: Value restatement
- beat: peace of mind
- blueprint: logo-assemble-lockup (Adapt)
- asset_candidates:
- focal: wordmark
- roles: none (typography-only)
- sfx:

narrativeRole: Leave the viewer with the name and the promise.
keyMessage: MuslimHabits — small deeds, every day.

Adapt: keep a lockup coming to exist on a cleared stage; build it from the rail — seven sage pill marks sweep into a line and collapse into the underline beneath the wordmark, then the wordmark resolves above.
Scene 1 (0.0–1.0s): seven small sage pills slide in as a centered row and contract into a single short sage underline (`scale-swap-transition`).
Scene 2 (0.8–1.9s): wordmark "Muslim" cream + "Habits" clay reveals above the line (per-letter fade-up, `power3`); one soft clay bloom behind it (`ambient-glow-bloom`, low).
Scene 3 (1.9–2.6s): tagline "Small deeds. Every day." fades up beneath in Newsreader italic cream.
Scene 4 (2.6–3.0s): hold; final frame's exit = fade to ink over the last ~0.3s.
