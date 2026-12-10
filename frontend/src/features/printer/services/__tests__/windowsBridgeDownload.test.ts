import { describe, it, expect } from 'vitest';
import { buildWindowsBridgeInstallerCmd } from '../windowsBridgeDownload';

describe('buildWindowsBridgeInstallerCmd', () => {
  it('generates a self-contained .cmd installer with path-safe $env:MONKS_INSTALLER and HKCU auto-start', () => {
    const cmd = buildWindowsBridgeInstallerCmd();

    expect(cmd).toContain('set "MONKS_INSTALLER=%~f0"');
    expect(cmd).toContain('$env:MONKS_INSTALLER');
    expect(cmd).toContain('Framework64\\v4.0.30319\\csc.exe');
    expect(cmd).toContain('Framework\\v4.0.30319\\csc.exe');
    expect(cmd).toContain('/target:winexe');
    expect(cmd).toContain('HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run');
    expect(cmd).toContain('MonksDreamPrintBridge.exe');
  });

  it('includes TcpListener on 127.0.0.1:12111, PNA CORS headers, virtual printer exclusion, and OpenPrinterW RAW', () => {
    const cmd = buildWindowsBridgeInstallerCmd();

    expect(cmd).toContain('new TcpListener(IPAddress.Loopback, 12111)');
    expect(cmd).toContain('Access-Control-Allow-Private-Network: true');
    expect(cmd).toContain('Access-Control-Request-Private-Network');
    expect(cmd).toContain('Microsoft Print to PDF');
    expect(cmd).toContain('PORTPROMPT:');
    expect(cmd).toContain('OpenPrinterW');
    expect(cmd).toContain('StartDocPrinterW');
    expect(cmd).toContain('0x1B, 0x70, 0x00, 0x3C, 0xFF');
    expect(cmd).toContain('/printers');
    expect(cmd).toContain('/select-printer');
    expect(cmd).toContain('28d78fad-5a12-11d1-ae5b-0000f803a8c2');
    expect(cmd).toContain('SetupDiGetClassDevsW');
    expect(cmd).toContain('CreateFileW');
    expect(cmd).toContain('WriteFile');
    expect(cmd).toContain('PRINTER_STATUS_OFFLINE');
    expect(cmd).toContain('2.1.1');
    expect(cmd).toContain('tokenRequired = true');
    expect(cmd).toContain('Copy Bridge Token');
    expect(cmd).toContain('WriteJson(stream, 200, "OK", json.Serialize(payload), origin);');
    expect(cmd).toContain('WriteJson(stream, 200, "OK", "{\\"success\\":true}", origin);');
    expect(cmd).not.toContain('pAddr.ToInt32()');

    // Regression: origin must be in scope for the catch block in HandleClient
    const handleClientStart = cmd.indexOf('private void HandleClient(object state)');
    const tryStart = cmd.indexOf('try {', handleClientStart);
    const originDecl = cmd.indexOf('string origin = null;', handleClientStart);
    expect(handleClientStart).toBeGreaterThan(-1);
    expect(originDecl).toBeGreaterThan(handleClientStart);
    expect(originDecl).toBeLessThan(tryStart);
  });
});
