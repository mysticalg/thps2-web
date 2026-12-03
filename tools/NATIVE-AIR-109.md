# Native ordinary-air frame: 0.2.109

dist/air-frame-kernel.js now owns the verified pitch-input, integer rotation,
matrix multiplication, pivot and sideways-upright kernels. The reference
module re-exports these kernels so retail capture checks cover runtime math.
NativeAirFrame retains the takeoff matrix from ground or guide exit. Its
committed native state advances at30Hz with pitch, local yaw and then sideways
upright using the pre-pitch cached Front/Up. Quaternion/position previews span
the120Hz simulation without feeding normalized floats into native matrices.

Traditional Up/Down and vertical analogue input request native pitch only in
ordinary flight, suppressed while flip/grab is held. 720 pointing does not
become native pitch. Guided airs retain their guide owner and cannot be
cancelled by airborne forward input. Yaw uses the existing profile steering
adapter; this is not a claim of full native contact/state parity.

Pitch body shifts convert into wheel coordinates before landing/wall queries.
Ordinary-air landing Front, render orientation/root Up and camera support now
consume the retained frame. Active ground/grind/lip/wallride/guide states seed
their existing owned frame; bail/respawn clear ordinary-air state. Airborne
fakie rotates both committed and preview frames. Replay snapshots preserve
matrices, cached vectors, clock and pending preview. Multiplayer sends the
actual rendered root/orientation through its existing pose format.

A body-height sweep catches a rising bank when a fast grounded step would
otherwise pass beyond the vertical support query. It requires an incoming
skateable bank at/above the old wheel seat and does not bridge unconnected
downward drops. Charged Marseille airs, shallow diagonal airs, roll-in/out,
bank contact, camera recovery, partial-tick replay and actual game rendering
have focused regressions. The diagonal Front check allows native matrix
precision rather than requiring exact floating projection equality.

See native-air-frame-cpu-0.2.109.json and benchmark_native_air_frame.mjs for the
bounded CPU comparison. It excludes GPU/rendering/texture uploads, shadows,
audio and networking and does not establish device FPS. No physical controller
test or live native whole-scene trace is claimed. Ground smoothing and contact/
guide solvers remain browser adapters. The broad gameplay/HD/performance goal
stays open. AIR-FRAME.md records source arithmetic and coordinate calibration.

## 0.2.110: continuous 720 aim

720 pointing applies its actual yaw change continuously, including to the
pending native-frame preview, rather than extrapolating a small correction
across an entire 30 Hz tick. A fractional remainder preserves integer yaw
precision. The sideways-upright owner still advances at 30 Hz; Traditional
yaw and pitch retain their native tick path. Short positive/negative aim
corrections stop correctly at 30/60/120 Hz, and partial-frame replay includes
the yaw remainder. See native-air-frame-cpu-0.2.110.json for the updated CPU
receipt; the same GPU and physical-controller limitations apply.
