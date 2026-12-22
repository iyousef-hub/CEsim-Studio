CEsim Studio 1.47.0 adds a goBILDA parts library for the 3D tool and the complete FTC StarterBot drawn from the assembly instructions.

## Downloads

| System | File |
|---|---|
| macOS (Apple Silicon) | `CEsim-Studio-1.47.0-arm64.dmg` |
| macOS (Intel) | `CEsim-Studio-1.47.0-Intel-x64.dmg` |
| Windows 10 and 11 (64-bit) | `CEsim-Studio-1.47.0-Windows-x64-Setup.exe` (installer) or `CEsim-Studio-1.47.0-Windows-x64-Portable.zip` |
| Linux (64-bit) | `CEsim-Studio-1.47.0-Linux-x86_64.AppImage` or `CEsim-Studio-1.47.0-Linux-amd64.deb` |
| Web browser, iPad | https://iyousef-hub.github.io/CEsim-Studio/ |

## New
- **goBILDA group in the 3D tool (Boards and modules):** 8 mm-grid U-channels 1120 (1, 2, 3, 5, 8, 10 and 15 holes) and low-side 1121 (1, 3, 5 and 10 holes), the eight polycarbonate gridplate cuts used by the StarterBot (5x12, 5x7, 5x11, 5x19, 11x33, 11x9, 11x35, 22x27), Yellow Jacket motors (19.2:1, 50.9:1, 1:1), the 2000-series servo, Compact ServoBlock, Quad and Dual Block Mounts, Hyper and Sonic Hubs, Hogback, Omni and Gecko (48 and 72 mm) wheels, intake roller, REX shafts (80, 240 and 264 mm), 20T, 30T and 100T gears, 10T sprocket, 46-link chain loop, REX bearing, collar, standoff, drop-center bearing plate, battery, battery mount and zip tie.
- **FTC StarterBot (assembled):** one 3D model of the whole robot from the goBILDA assembly instructions: six-wheel chain drive with motors and gears, battery in its mount, front intake with the Gecko wheel bank and roller bank, the two speed servos with 72 mm Gecko wheels, the vertical channels with the 1:1 motor and wheel, the Windmill servo with the Quad Block Mount, the gridplate panels and the large top plate. Add it from Boards and modules, goBILDA.
- Hole patterns, motors, wheels and gears use goBILDA's published sizes; small details such as screw heads, nuts and the exact cut of each plate are simplified.

## First launch

- **macOS:** choose the arm64 file for Apple Silicon (M1 and later) and the Intel-x64 file for Intel Macs. Right-click the app, choose Open, then Open again. If macOS says the app is damaged, run `xattr -cr "/Applications/CEsim Studio.app"` once in Terminal.
- **Windows:** if SmartScreen appears, choose More info, then Run anyway. The installer does not need administrator rights.
- **Linux:** make the AppImage executable (`chmod +x`) and run it, or install the `.deb`.
