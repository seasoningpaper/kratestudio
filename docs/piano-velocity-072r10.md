# 0.7.2_r10 MIDI velocity

Scope: MIDI playback dynamics only. No layout, mapping, timing, sustain, preset, manual touch calibration, master volume or limiter changes.

Provided 未命名7.mid: 9036 notes, 293141.671 ms, 69 distinct Note On velocity levels, range 10–127. Parser and scheduler already retained velocity; all 9036 velocities were verified to reach the audio scheduler unchanged. CC2 is constant 80 in this file, so it does not explain changing per-note dynamics and was not remapped.

The amplitude stage previously used normalized velocity linearly. Quiet notes were too loud relative to strong notes. Scheduled MIDI now explicitly requests a quadratic amplitude response v², retaining full-scale amplitude. This is a simple nonlinear dynamics response inspired by SoundFont velocity attenuation, not a claim of complete SoundFont modulator/layer emulation. Manual touch calibration remains linear and unchanged. Source references: https://github.com/FluidSynth/fluidsynth/blob/master/src/synth/fluid_synth.c (default velocity-to-attenuation modulator), https://github.com/FluidSynth/fluidsynth/blob/master/src/synth/fluid_mod.c (nonlinear mapping).

Browser OfflineAudioContext rendered actual sample buffers through the unchanged output limiter, in two rounds. Same piano pitch with velocities 20, 80 and 127 gave RMS:

| Velocity | Before | After |
| --- | --- | --- |
|20|0.003946029|0.000621424|
|80|0.015784105|0.009942745|
|127|0.025057266|0.025057266|

Amplitude ratio 80/20: 4 before, 16 after. Very low velocities are not raised to the former fixed gain floor. Unit tests cover scheduled playback propagation, soft-note response, maximum-level preservation and unchanged manual gain.

Three-second original-file excerpts at 0, 90 and 240 seconds were rendered using automatic instruments. After-fix peaks: 0.406301, 0.467801 and 0.838777, respectively. All PCM values finite and nonzero; second round agrees within floating-point tolerance. These are measured audio output results, not a claim of subjective listening on the user's device. Original MIDI and scratch QA harness are not published.

Actual player UI also imported the provided file (4:53), advanced to 0:05 with no status error, and passed pause/resume/stop with zero highlighted keys at 0:00. Full test run: 202 portal and 40 editor tests passed; Worker build valid.
