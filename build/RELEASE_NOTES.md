CEsim Studio 1.44.0 gives the Breadboard real wire types and thicknesses, so each wire can look like the cable you really use.

## Downloads

| System | File |
|---|---|
| macOS (Apple Silicon) | `CEsim-Studio-1.44.0-arm64.dmg` |
| macOS (Intel) | `CEsim-Studio-1.44.0-Intel-x64.dmg` |
| Windows 10 and 11 (64-bit) | `CEsim-Studio-1.44.0-Windows-x64-Setup.exe` (installer) or `CEsim-Studio-1.44.0-Windows-x64-Portable.zip` |
| Linux (64-bit) | `CEsim-Studio-1.44.0-Linux-x86_64.AppImage` or `CEsim-Studio-1.44.0-Linux-amd64.deb` |
| Web browser, iPad | https://iyousef-hub.github.io/CEsim-Studio/ |

## New

- **Wire types in the Breadboard:** jumper wire (solid core, the normal one), flexible silicone wire, Dupont jumper with plastic ends, heavy power cable with ring lugs, twisted pair, shielded cable, ribbon cable, fine wire and a dashed virtual link.
- **Wire width:** pick the thickness for new wires (or leave it automatic for the type), and change the type, width, colour and shape of any wire you select.
- Your choices are remembered. Wire shapes from 1.43.0 (straight, 90°, 45°, curved) still apply.

## First launch

- **macOS:** choose the arm64 file for Apple Silicon (M1 and later) and the Intel-x64 file for Intel Macs. Right-click the app, choose Open, then Open again. If macOS says the app is damaged, run `xattr -cr "/Applications/CEsim Studio.app"` once in Terminal.
- **Windows:** if SmartScreen appears, choose More info, then Run anyway. The installer does not need administrator rights.
- **Linux:** make the AppImage executable (`chmod +x`) and run it, or install the `.deb`.
