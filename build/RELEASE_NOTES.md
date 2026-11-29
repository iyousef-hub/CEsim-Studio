CEsim Studio 1.41.0 adds the parts for a full field rover and keeps big projects tidy: neat breadboard wiring, a schematic that grows to fit, and new motor driver and power models that run in the simulation.

## Downloads

| System | File |
|---|---|
| macOS (Apple Silicon) | `CEsim-Studio-1.41.0-arm64.dmg` |
| macOS (Intel) | `CEsim-Studio-1.41.0-Intel-x64.dmg` |
| Windows 10 and 11 (64-bit) | `CEsim-Studio-1.41.0-Windows-x64-Setup.exe` (installer) or `CEsim-Studio-1.41.0-Windows-x64-Portable.zip` |
| Linux (64-bit) | `CEsim-Studio-1.41.0-Linux-x86_64.AppImage` or `CEsim-Studio-1.41.0-Linux-amd64.deb` |
| Web browser, iPad | https://iyousef-hub.github.io/CEsim-Studio/ |

## New

- **Rover parts:**
  - LiFePO4 12.8 V 20 Ah battery
  - Fuse box with a 100 A main switch and 6 outputs
  - 5 V 10 A and 6 V 5 A buck converters
  - BTS7960 43 A motor driver
  - JGB37-520 12 V gear motor with encoder
  - MG996R metal-gear servo
  - JSN-SR04T waterproof ultrasonic sensor
  - Contact microphone
  - Wire junction (solder dot)
- **They work in the simulation:**
  - The BTS7960 drives its motor from the two PWM pins once both enable pins are high.
  - Each buck converter gives a steady 5 V or 6 V from the battery.
  - The JGB37-520 has its own motor model.
- **Raspberry Pi 5 and Camera Module 3 in the System model:** the Pi 5 is a companion computer that talks to the main board over serial, and the camera connects to it with its CSI ribbon. Both appear in the block diagram and in 3D.
- **Tidy breadboard for big projects:** when the System model sends a project with many modules to the Breadboard, each module stands in one row and the wires run in straight, separate lanes.
  - Power, ground and shared signals run as buses, with a junction at each tap so they really connect.
  - Wire colours follow their job: ground black, power red, 3.3 V orange.
- **Schematic that grows to fit:** a big project is laid out in columns (sensors, computers, main board, drivers, motors, power), each with a heading. The sheet grows so nothing falls outside it, and the sheet size is saved in the file.
- **Fuse box in the System model:** the fuse box feeds every part that runs from the battery through its own output. The buck converters feed the board, the Pi and the servo.
- **Clearer pin roles:** a buck output shows as "regulated out".

## First launch

- **macOS:** choose the arm64 file for Apple Silicon (M1 and later) and the Intel-x64 file for Intel Macs. Right-click the app, choose Open, then Open again. If macOS says the app is damaged, run `xattr -cr "/Applications/CEsim Studio.app"` once in Terminal.
- **Windows:** if SmartScreen appears, choose More info, then Run anyway. The installer does not need administrator rights.
- **Linux:** make the AppImage executable with `chmod +x CEsim-Studio-1.41.0-Linux-x86_64.AppImage` and run it, or install the package with `sudo apt install ./CEsim-Studio-1.41.0-Linux-amd64.deb`.

BY. YOUSEF A.ALGHAMDI
