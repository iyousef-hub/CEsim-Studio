CEsim Studio 1.48.0 adds a ready DC motor PI speed-control example (circuit, breadboard and System model) and the Hall encoder part it needs.

## Downloads

| System | File |
|---|---|
| macOS (Apple Silicon) | `CEsim-Studio-1.48.0-arm64.dmg` |
| macOS (Intel) | `CEsim-Studio-1.48.0-Intel-x64.dmg` |
| Windows 10 and 11 (64-bit) | `CEsim-Studio-1.48.0-Windows-x64-Setup.exe` (installer) or `CEsim-Studio-1.48.0-Windows-x64-Portable.zip` |
| Linux (64-bit) | `CEsim-Studio-1.48.0-Linux-x86_64.AppImage` or `CEsim-Studio-1.48.0-Linux-amd64.deb` |
| Web browser, iPad | https://iyousef-hub.github.io/CEsim-Studio/ |

## New
- **DC motor PI speed control example (Control Engineering project):** Arduino Uno + L298N + JGA25-370 gear motor with a Hall encoder, 12 V supply. Open it from System model, Examples, then use Breadboard, Circuit or Diagram. The Uno sketch has the PI loop with anti-windup, a 20 ms sample time and Serial CSV output.
- **New part Hall encoder for JGA25-370** (Sensors): quadrature A and B outputs, 5 V. It is wired in the circuit, breadboard and System model, but its pulses are not simulated yet (like the KY-040), so the closed loop cannot run inside the simulator.

## First launch

- **macOS:** choose the arm64 file for Apple Silicon (M1 and later) and the Intel-x64 file for Intel Macs. Right-click the app, choose Open, then Open again. If macOS says the app is damaged, run `xattr -cr "/Applications/CEsim Studio.app"` once in Terminal.
- **Windows:** if SmartScreen appears, choose More info, then Run anyway. The installer does not need administrator rights.
- **Linux:** make the AppImage executable (`chmod +x`) and run it, or install the `.deb`.
