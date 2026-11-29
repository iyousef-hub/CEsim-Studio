CEsim Studio 1.42.0 makes the 3D tool much more exact and gives it ten virtual worlds, explains every part and every error in the Breadboard, and adds 36 new modules.

## Downloads

| System | File |
|---|---|
| macOS (Apple Silicon) | `CEsim-Studio-1.42.0-arm64.dmg` |
| macOS (Intel) | `CEsim-Studio-1.42.0-Intel-x64.dmg` |
| Windows 10 and 11 (64-bit) | `CEsim-Studio-1.42.0-Windows-x64-Setup.exe` (installer) or `CEsim-Studio-1.42.0-Windows-x64-Portable.zip` |
| Linux (64-bit) | `CEsim-Studio-1.42.0-Linux-x86_64.AppImage` or `CEsim-Studio-1.42.0-Linux-amd64.deb` |
| Web browser, iPad | https://iyousef-hub.github.io/CEsim-Studio/ |

## New

- **3D drawing that is smooth and exact:**
  - Soft shadows, realistic light and reflections, crisp edge lines and smooth curved surfaces: no more blocky look.
  - 7 materials (plastic, matte, glossy, metal, brushed metal, rubber, glass) and a 32-colour palette.
  - 16 new shapes: capsule, dome, elbow, octahedron, icosahedron, dodecahedron, triangular prism, spring, star, heart, arrow, cross, L-bracket, gear, stairs and arch.
  - A smoothness setting for round shapes, up to 256 sides.
- **10 virtual environments in 3D** (toolbar: Environment):
  - Sky, Town, Farm, Desert (بر), Space, Sea, **Forest, Snow mountains, Mars base and Workshop lab**.
  - You control the sun and the time of day (or let it run), the scenery size, brightness and shadows.
  - Clouds: amount, size, height, thickness, density, wind speed and direction. Click the sky to add a cloud, drag to move it, Shift-click to remove it.
  - The environment is saved inside the project.
- **Every part is explained in the Breadboard:** pick a part to see what it is, what it is used for, the best parts to pair it with, tips, and what goes wrong with the fix. Part buttons show a short description.
- **Errors explain themselves:** each simulator problem (burnt LED, short circuit, wrong polarity, low supply, missing signal and more) now says why it happened and how to fix it.
- **Circuit check:** warns about an LED with no resistor, an LED with no power, or a sketch error.
- **36 new Breadboard modules:** OLED, LCD 1602, TM1637, MAX7219, TFT, relay boards, rotary encoder, IR receiver, MAX30102, MAX6675, VL53L0X, APDS, TCS, ADXL, MPU-9250, BME680, CCS811, SGP30, PN532, fingerprint, AS5600, microphone, DFPlayer, PAM8403, A4988, ULN2003, ESP-01, LoRa, SIM800, HC-12, LM2596, MT3608, solar panel, USB-PD and ESP32-CAM.
- **Better Breadboard drawing:** recessed holes with light and shadow, board screws and label, and the view fits the board when you open it.
- **Test script:** `build/smoke_tools.py` opens every tool and every 3D environment and fails on any script error.

## First launch

- **macOS:** choose the arm64 file for Apple Silicon (M1 and later) and the Intel-x64 file for Intel Macs. Right-click the app, choose Open, then Open again. If macOS says the app is damaged, run `xattr -cr "/Applications/CEsim Studio.app"` once in Terminal.
- **Windows:** if SmartScreen appears, choose More info, then Run anyway. The installer does not need administrator rights.
- **Linux:** make the AppImage executable (`chmod +x`) and run it, or install the `.deb`.
