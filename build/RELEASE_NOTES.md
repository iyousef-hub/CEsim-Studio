CEsim Studio 1.43.0 adds a full toolset for 3D printing cases around real parts, a drawing sheet for printing, a video of every side, more export formats, and a choice of wire shapes in the Breadboard.

## Downloads

| System | File |
|---|---|
| macOS (Apple Silicon) | `CEsim-Studio-1.43.0-arm64.dmg` |
| macOS (Intel) | `CEsim-Studio-1.43.0-Intel-x64.dmg` |
| Windows 10 and 11 (64-bit) | `CEsim-Studio-1.43.0-Windows-x64-Setup.exe` (installer) or `CEsim-Studio-1.43.0-Windows-x64-Portable.zip` |
| Linux (64-bit) | `CEsim-Studio-1.43.0-Linux-x86_64.AppImage` or `CEsim-Studio-1.43.0-Linux-amd64.deb` |
| Web browser, iPad | https://iyousef-hub.github.io/CEsim-Studio/ |

## New

- **Import any part into 3D:** STL, OBJ, 3MF, GLB, glTF and PLY. A dialog sets the units (mm, cm, m, inch), the scale and which way is up, so the part has its real size. Mark it as an electronic part.
- **Holder / case for any part (Holder button):**
  - Full case with lid, tray with grip clips, or open frame.
  - Built to the real size of a board (Arduino, Raspberry Pi, ESP32 and the rest of the library) or of any imported part.
  - Openings are cut where connectors are (boards) or on the sides you tick; an optional window in the lid.
  - The holder takes the colour and material of your main body.
- **Print view:** hides the electronic parts so only the case or structure is printed and exported. Export has "Leave out electronic parts".
- **Helper structures (Helper button):** base plate, standoff posts, mounting ears with screw holes, guide rails, support ribs, support wall and cable clip.
- **Drawing sheet for printing:** exact front, right, top, back, left and bottom views plus a 3D view, with dimension lines in mm, scale (1:1 real size and others) and a title block. Print, save as PDF, SVG or PNG.
- **Video of all sides:** choose where it starts and which views to include; records front, right, back, left, top, bottom and a 3D view (MP4 or WebM).
- **More export formats:** PLY, glTF, DXF (front, top and right drawing), and a ZIP with STL, OBJ, PLY, 3MF, GLB, DXF.
- **Breadboard wire shapes (like Fritzing):** straight (default), 90° elbow, 45° bend or curved, for all wires or for one selected wire.
- **Diagram connectors:** label position along the line, double line (cable, rail) and an option to remove the white box behind labels.
- **Test script** now also tests import, holder, helper, print view, every export, the drawing sheet and the video.

## First launch

- **macOS:** choose the arm64 file for Apple Silicon (M1 and later) and the Intel-x64 file for Intel Macs. Right-click the app, choose Open, then Open again. If macOS says the app is damaged, run `xattr -cr "/Applications/CEsim Studio.app"` once in Terminal.
- **Windows:** if SmartScreen appears, choose More info, then Run anyway. The installer does not need administrator rights.
- **Linux:** make the AppImage executable (`chmod +x`) and run it, or install the `.deb`.
