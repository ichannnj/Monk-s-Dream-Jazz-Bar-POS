/**
 * Generates and downloads a 1-click Windows installer (.cmd) that compiles and installs
 * the silent Monk's Dream System Tray Print Service (%LOCALAPPDATA%\MonksDream\MonksDreamPrintBridge.exe)
 * using built-in Windows .NET Framework 4.x (csc.exe) — zero Node.js, zero Admin UAC, no CMD window.
 */

import { buildWindowsBridgeCSharpSource } from './windowsBridgeSource';

export function buildWindowsBridgeInstallerCmd(): string {
  const csharpSource = buildWindowsBridgeCSharpSource();
  return [
    '@echo off',
    "title Monk's Dream POS - Windows Print Service Installer",
    'setlocal',
    'set "MONKS_INSTALLER=%~f0"',
    "echo Installing Monk's Dream Silent Windows Print Service...",
    "powershell -NoProfile -ExecutionPolicy Bypass -Command \"$raw = [System.IO.File]::ReadAllText($env:MONKS_INSTALLER); $marker = '# === CSHARP_SOURCE_START ==='; $idx = $raw.LastIndexOf($marker); $code = $raw.Substring($idx + $marker.Length).TrimStart(); $appDir = Join-Path $env:LOCALAPPDATA 'MonksDream'; New-Item -ItemType Directory -Force -Path $appDir | Out-Null; $csPath = Join-Path $appDir 'MonksDreamPrintBridge.cs'; $exePath = Join-Path $appDir 'MonksDreamPrintBridge.exe'; $errLog = Join-Path $appDir 'bridge-error.log'; Remove-Item $errLog -Force -ErrorAction SilentlyContinue; [System.IO.File]::WriteAllText($csPath, $code, [System.Text.Encoding]::UTF8); Stop-Process -Name 'MonksDreamPrintBridge' -Force -ErrorAction SilentlyContinue; Get-Process -Name 'MonksDreamPrintBridge' -ErrorAction SilentlyContinue | Wait-Process -Timeout 5 -ErrorAction SilentlyContinue; Start-Sleep -Milliseconds 400; $csc64 = Join-Path $env:WINDIR 'Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe'; $csc32 = Join-Path $env:WINDIR 'Microsoft.NET\\Framework\\v4.0.30319\\csc.exe'; $csc = if (Test-Path $csc64) { $csc64 } elseif (Test-Path $csc32) { $csc32 } else { throw 'Windows .NET Framework 4.x csc.exe not found.' }; & $csc /nologo /target:winexe /optimize+ /r:System.Drawing.dll /r:System.Windows.Forms.dll /r:System.Web.Extensions.dll /out:$exePath $csPath; if ($LASTEXITCODE -ne 0) { throw 'Compilation failed.' }; $runKey = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run'; Set-ItemProperty -Path $runKey -Name 'MonksDreamPrintBridge' -Value ([char]34 + $exePath + [char]34); Start-Process -FilePath $exePath -WindowStyle Hidden; $ok = $false; for ($i = 0; $i -lt 8; $i++) { Start-Sleep -Milliseconds 500; try { $resp = Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:12111/status' -TimeoutSec 2; if ($resp.StatusCode -eq 200) { $ok = $true; break } } catch {} }; if (-not $ok) { if (Test-Path $errLog) { Get-Content $errLog | Write-Host -ForegroundColor Red }; throw 'MonksDreamPrintBridge.exe did not start listening on 127.0.0.1:12111.' }; Write-Host 'Monks Dream Print Service installed and verified on 127.0.0.1:12111!' -ForegroundColor Green\"",
    'if %errorlevel% neq 0 (',
    '  echo.',
    '  echo Setup encountered an issue. Please check the message above.',
    '  pause',
    '  exit /b 1',
    ')',
    'timeout /t 2 /nobreak >nul',
    'exit /b 0',
    '',
    '# === CSHARP_SOURCE_START ===',
    csharpSource,
  ].join('\r\n');
}

export function downloadWindowsPrinterServiceInstaller(): boolean {
  if (typeof document === 'undefined' || typeof Blob === 'undefined') {
    return false;
  }
  const content = buildWindowsBridgeInstallerCmd();
  const blob = new Blob([content], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'install-monks-printer-service.cmd';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

/** @deprecated Use downloadWindowsPrinterServiceInstaller */
export const downloadWindowsPrinterBridgeBat = downloadWindowsPrinterServiceInstaller;
