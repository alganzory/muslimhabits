---
workflow: product-launch-video
flow: automation
storyboard: no
message: "Keep your daily ibadah on track: one tap a day, and your streak shows it"
destination: shorts
aspect: 1080x1920
language: en
length: 30s
angle: feature-walkthrough
narration: no
---

## Intent

A show-it tour of MuslimHabits, a habit tracker for Muslims: a walkthrough of its features.
User's words: "Just a walkthrough the features"; on scope: "do what you deem fit".

## Customizations

- Features, in order: Today (tap to complete, progress fills); add from presets
  (Qur'an, Morning/Evening Adhkar, Al-Kahf on Friday, Fasting Mon & Thu); custom
  weekly schedule + reminder time; streaks & history rail.
- Visuals: rebuild the app UI from the repo's real design tokens (styles/tokens.css)
  and component layouts, with no site capture. The user chose this explicitly over capturing
  the running app.
- Audio: none. Fully silent, on-screen text only (user: "no music!").

## Notes

- Do NOT show Arabic/RTL or push notifications; neither is built yet.
- Completions are one-way (no undo); show only today being completed, never past/future days.
- Brand: dark ink #141414, cream #f9f8f4, clay #be5b3d (action), sage #7f9166 (done), Newsreader display + Inter body.
