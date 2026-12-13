# 0.7.2_r7 piano canvas regression

Scope: only piano MIDI visual note lifetime, cache URLs and release labels. No layout, styling, audio engine, creator or other feature changes.

Provided file: 追光者(1).mid. SHA256: 4819e2920c3570bd52b21d969aa503b5634df6d3e0c4ff5ca94ac10df256bf24.

The 686-note, 170008.613 ms file holds CC64 on both channels through the end. Previously the parser merged key release and pedal release into one duration, so 665 notes visually remained for over ten seconds. The first note's key duration is 373.264 ms, while its sustained sound lasts to 170008.613 ms. Clearing canvas pixels alone cannot help because those old notes are redrawn each frame.

Record keyDuration at Note Off and all-notes-off separately. Use this for falling bar length, key highlights and playback/seek visual state. Keep duration for the existing audio scheduler. A comparison against r6 confirms every sound duration, velocity, program, channel, controller and metadata field remains identical after excluding the new keyDuration field.

Validation round one: synthetic held pedal regression covers key release, bars, pause/resume, stop/replay; 51 targeted checks passed. Actual browser loaded the provided MIDI, played at 0:00 and 0:12 with only current notes highlighted, then paused, sought to end and stopped. Screenshots confirmed separated short bars and a blank canvas with zero highlighted keys at stop.

Validation round two: the provided MIDI ran through two entire simulated timelines at 100 ms intervals (3422 sampled frames). Every highlighted-key count matched the original Note Off timings; completion and stop cleared all bars and highlights. Original-file harness was temporary and was removed; the supplied MIDI is not published. Existing regression suite and build were run before packaging.
