CEsim Studio 1.45.1 polishes the DEBUG command of the 8086 DOS prompt: a loaded .COM program now sits in the same segment as a fresh DEBUG session (like the real DEBUG), so the lab screens match.

## Downloads

| System | File |
|---|---|
| macOS (Apple Silicon) | `CEsim-Studio-1.45.1-arm64.dmg` |
| macOS (Intel) | `CEsim-Studio-1.45.1-Intel-x64.dmg` |
| Windows 10 and 11 (64-bit) | `CEsim-Studio-1.45.1-Windows-x64-Setup.exe` (installer) or `CEsim-Studio-1.45.1-Windows-x64-Portable.zip` |
| Linux (64-bit) | `CEsim-Studio-1.45.1-Linux-x86_64.AppImage` or `CEsim-Studio-1.45.1-Linux-amd64.deb` |
| Web browser, iPad | https://iyousef-hub.github.io/CEsim-Studio/ |

## New

- **DEBUG in the DOS prompt (8086 tool):** type `DEBUG` (or `DEBUG NAME.COM` / `DEBUG NAME.EXE`) and use the same commands as the lab: `R` and `RF` (registers and flags, with the `:` prompt to change them), `D` (dump), `E` (enter bytes, with the one-by-one prompt), `F` (fill), `S` (search), `C` (compare), `M` (move), `H` (hex add and subtract), `A` (assemble line by line), `U` (unassemble), `T` (trace), `P` (proceed), `G` (go, with breakpoints), `N`, `L` and `W` (name, load and write a file on drive C), `?` (help) and `Q` (quit). Numbers are hexadecimal like in the real DEBUG, and the screens look the same, including `Program terminated normally`.
- **Pasting works:** paste a whole DEBUG script and every line runs in order, including the lines for the `A`, `E` and `R` prompts.
- **Programs you make with `A` and `W` run:** write a `.COM` file from DEBUG, leave, and type its name at the DOS prompt.
- **Lab programs ready to open:** the microprocessor lab programs (addressing modes, adding and subtracting bytes and words, moving a block, multiply, divide, shift, rotate, count the ones, AND/OR/XOR/NOT) are in the Examples menu and in the folder `C:\LABS` of the DOS prompt.
- `MASM` and `ASM` both assemble a file, so the lab commands work as written.

## First launch

- **macOS:** choose the arm64 file for Apple Silicon (M1 and later) and the Intel-x64 file for Intel Macs. Right-click the app, choose Open, then Open again. If macOS says the app is damaged, run `xattr -cr "/Applications/CEsim Studio.app"` once in Terminal.
- **Windows:** if SmartScreen appears, choose More info, then Run anyway. The installer does not need administrator rights.
- **Linux:** make the AppImage executable (`chmod +x`) and run it, or install the `.deb`.
