CEsim Studio 1.46.0 adds the CareWatch example (a complete elderly fall-detection project drawn in 3D and planned in the System model) and the new parts it needed.

## Downloads

| System | File |
|---|---|
| macOS (Apple Silicon) | `CEsim-Studio-1.46.0-arm64.dmg` |
| macOS (Intel) | `CEsim-Studio-1.46.0-Intel-x64.dmg` |
| Windows 10 and 11 (64-bit) | `CEsim-Studio-1.46.0-Windows-x64-Setup.exe` (installer) or `CEsim-Studio-1.46.0-Windows-x64-Portable.zip` |
| Linux (64-bit) | `CEsim-Studio-1.46.0-Linux-x86_64.AppImage` or `CEsim-Studio-1.46.0-Linux-amd64.deb` |
| Web browser, iPad | https://iyousef-hub.github.io/CEsim-Studio/ |

## New

- **CareWatch example:** open the System model tool, choose **Examples** and pick **CareWatch**. It is the Taif University capstone project (camera unit with Raspberry Pi 5 and AI HAT+ 2, plus a wristband with an XIAO ESP32-C3), with every part joined: I2C sensors on D4/D5, the "I am OK" button on D3, the status LED, the battery through the ON/OFF switch to the BAT pads, and the Pi cables (USB-C power, USB 3 camera and SSD, PCIe HAT, cooler fan, microSD). It opens as a breadboard, a circuit, a block diagram and a 3D scene.
- **3D scene of CareWatch:** the camera unit (Pi 5 with the Active Cooler and the AI HAT+ 2 stacked on it, microSD, power supply, SSD, wall bracket and the ELP camera) and the wristband (assembled and exploded: lid with sensor window, MAX30102, LiPo, XIAO ESP32-C3, IMU, antenna, button, LED, switch and the 3D-printed case with the strap).
- **New board:** Seeed XIAO ESP32-C3 (breadboard, System model, 3D, sketch with `D0` to `D10` names).
- **New parts (with breadboard art, System model pins and 3D models):** ICM-42688-P six-axis IMU, DFRobot Fermion MAX30102 V2.0, Raspberry Pi 5 (16 GB, real 3D model), Raspberry Pi AI HAT+ 2 (Hailo-10H), ELP USB 3.0 camera (Sony IMX678), Raspberry Pi Active Cooler, official Pi USB-C power supply, external USB 3 SSD, microSD card, "I am OK" push button, status LED with resistor, ON/OFF slide switch, BLE antenna (u.FL), LiPo 1S 800 mAh, wristband enclosure, lid and strap, and a camera wall bracket. A new **Mechanical** group in the System model lists the enclosure parts.
- The System model tool now has an **Examples** list.
- **DEBUG polish (from 1.45.1):** a loaded `.COM` program sits in the same segment as a fresh DEBUG session, like the real DEBUG, so the lab screens match.

## First launch

- **macOS:** choose the arm64 file for Apple Silicon (M1 and later) and the Intel-x64 file for Intel Macs. Right-click the app, choose Open, then Open again. If macOS says the app is damaged, run `xattr -cr "/Applications/CEsim Studio.app"` once in Terminal.
- **Windows:** if SmartScreen appears, choose More info, then Run anyway. The installer does not need administrator rights.
- **Linux:** make the AppImage executable (`chmod +x`) and run it, or install the `.deb`.
