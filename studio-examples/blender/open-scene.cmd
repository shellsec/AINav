@echo off
setlocal
rem Double click from the AINav workspace. No downloads or system configuration.
set "BLENDER=%TEMP%\ainav-product\blender\blender-4.5.18-windows-x64\blender.exe"
if not exist "%BLENDER%" (
  echo The local Blender 4.5 portable copy was not found.
  echo Open scene.blend with Blender 4.5 or later.
  pause
  exit /b 1
)
if not exist "%~dp0scene.blend" (
  echo Place this launcher next to scene.blend.
  pause
  exit /b 1
)
powershell.exe -NoProfile -NonInteractive -Command "if ((Get-FileHash -LiteralPath $env:BLENDER -Algorithm SHA256 -ErrorAction Stop).Hash -ne '8959B9801E03F57181DF777B851119C82259820BC765E43754BFFB0468B4254F') { exit 1 }"
if errorlevel 1 (
  echo Blender has changed. Please open scene.blend with a trusted Blender installation.
  pause
  exit /b 1
)
"%BLENDER%" --disable-autoexec "%~dp0scene.blend"
