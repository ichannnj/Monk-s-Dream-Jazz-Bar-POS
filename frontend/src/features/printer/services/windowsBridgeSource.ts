/**
 * Self-contained C# (.NET Framework 4.x) source for the Monk's Dream Windows Print Service.
 * Compiled locally on the counter PC via built-in csc.exe into an invisible WinForms
 * System Tray executable (%LOCALAPPDATA%\MonksDream\MonksDreamPrintBridge.exe).
 *
 * Uses System.Net.Sockets.TcpListener on 127.0.0.1:12111 (no http.sys / no Admin UAC)
 * and winspool.Drv Unicode RAW printing (OpenPrinterW / StartDocPrinterW).
 */

export function buildWindowsBridgeCSharpSource(): string {
  return `using System;
using System.Collections.Generic;
using System.Drawing;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Windows.Forms;
using System.Web.Script.Serialization;

namespace MonksDreamPrintBridge {
  public class PrinterEntry {
    public string name;
    public string portName;
    public string driverName;
    public bool isDefault;
    public bool isThermal;
    public bool isOnline;
  }

  public static class RawPrinterHelper {
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    public class DOCINFOW {
      [MarshalAs(UnmanagedType.LPWStr)] public string pDocName;
      [MarshalAs(UnmanagedType.LPWStr)] public string pOutputFile;
      [MarshalAs(UnmanagedType.LPWStr)] public string pDataType;
    }

    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    public struct PRINTER_INFO_2 {
      public string pServerName;
      public string pPrinterName;
      public string pShareName;
      public string pPortName;
      public string pDriverName;
      public string pComment;
      public string pLocation;
      public IntPtr pDevMode;
      public string pSepFile;
      public string pPrintProcessor;
      public string pDatatype;
      public string pParameters;
      public IntPtr pSecurityDescriptor;
      public uint Attributes;
      public uint Priority;
      public uint DefaultPriority;
      public uint StartTime;
      public uint UntilTime;
      public uint Status;
      public uint cJobs;
      public uint AveragePPM;
    }

    [DllImport("winspool.Drv", EntryPoint = "OpenPrinterW", SetLastError = true, CharSet = CharSet.Unicode, ExactSpelling = true)]
    public static extern bool OpenPrinter(string szPrinter, out IntPtr hPrinter, IntPtr pd);

    [DllImport("winspool.Drv", EntryPoint = "ClosePrinter", SetLastError = true, ExactSpelling = true)]
    public static extern bool ClosePrinter(IntPtr hPrinter);

    [DllImport("winspool.Drv", EntryPoint = "StartDocPrinterW", SetLastError = true, CharSet = CharSet.Unicode, ExactSpelling = true)]
    public static extern bool StartDocPrinter(IntPtr hPrinter, Int32 level, [In, MarshalAs(UnmanagedType.LPStruct)] DOCINFOW di);

    [DllImport("winspool.Drv", EntryPoint = "EndDocPrinter", SetLastError = true, ExactSpelling = true)]
    public static extern bool EndDocPrinter(IntPtr hPrinter);

    [DllImport("winspool.Drv", EntryPoint = "StartPagePrinter", SetLastError = true, ExactSpelling = true)]
    public static extern bool StartPagePrinter(IntPtr hPrinter);

    [DllImport("winspool.Drv", EntryPoint = "EndPagePrinter", SetLastError = true, ExactSpelling = true)]
    public static extern bool EndPagePrinter(IntPtr hPrinter);

    [DllImport("winspool.Drv", EntryPoint = "WritePrinter", SetLastError = true, ExactSpelling = true)]
    public static extern bool WritePrinter(IntPtr hPrinter, IntPtr pBytes, Int32 dwCount, out Int32 dwWritten);

    [DllImport("winspool.Drv", EntryPoint = "EnumPrintersW", SetLastError = true, CharSet = CharSet.Unicode, ExactSpelling = true)]
    public static extern bool EnumPrinters(uint Flags, string Name, uint Level, IntPtr pPrinterEnum, uint cbBuf, out uint pcbNeeded, out uint pcReturned);

    [DllImport("winspool.Drv", EntryPoint = "GetDefaultPrinterW", SetLastError = true, CharSet = CharSet.Unicode, ExactSpelling = true)]
    public static extern bool GetDefaultPrinter(StringBuilder pszBuffer, ref int pcchBuffer);

    private const uint PRINTER_ENUM_LOCAL = 0x00000002;
    private const uint PRINTER_ENUM_CONNECTIONS = 0x00000004;
    private const uint PRINTER_ATTRIBUTE_WORK_OFFLINE = 0x00000400;

    private static readonly Regex VirtualNameRegex = new Regex(
      @"(Microsoft Print to PDF|Microsoft XPS Document Writer|Fax|OneNote|Send To OneNote|Adobe PDF|Foxit|CutePDF|Bullzip|Nitro PDF|AnyDesk|PDFCreator|PDF24)",
      RegexOptions.IgnoreCase | RegexOptions.Compiled
    );

    private static readonly Regex VirtualPortRegex = new Regex(
      @"^(PORTPROMPT:|FILE:|SHRFAX:|XPSPort:|NUL:)",
      RegexOptions.IgnoreCase | RegexOptions.Compiled
    );

    private static readonly Regex ThermalRegex = new Regex(
      @"(POS|80|58|57|Thermal|Receipt|Xprinter|XP-|Epson|TM-|Rongta|Star|Bixolon|Munbyn|Gprinter|Sewoo|Citizen|HPRT|Zywell|Generic / Text Only)",
      RegexOptions.IgnoreCase | RegexOptions.Compiled
    );

    public static string GetDefaultPrinterName() {
      int len = 0;
      GetDefaultPrinter(null, ref len);
      if (len <= 0) return null;
      StringBuilder sb = new StringBuilder(len);
      if (GetDefaultPrinter(sb, ref len)) return sb.ToString();
      return null;
    }

    public static List<PrinterEntry> ListPhysicalPrinters() {
      List<PrinterEntry> list = new List<PrinterEntry>();
      string defaultName = GetDefaultPrinterName() ?? "";
      uint flags = PRINTER_ENUM_LOCAL | PRINTER_ENUM_CONNECTIONS;
      uint cbNeeded = 0;
      uint cReturned = 0;

      EnumPrinters(flags, null, 2, IntPtr.Zero, 0, out cbNeeded, out cReturned);
      if (cbNeeded == 0) return list;

      IntPtr pAddr = Marshal.AllocHGlobal((int)cbNeeded);
      try {
        if (EnumPrinters(flags, null, 2, pAddr, cbNeeded, out cbNeeded, out cReturned)) {
          int offset = pAddr.ToInt32();
          long addr64 = pAddr.ToInt64();
          int size = Marshal.SizeOf(typeof(PRINTER_INFO_2));
          for (int i = 0; i < cReturned; i++) {
            IntPtr itemPtr = new IntPtr(addr64 + (long)i * size);
            PRINTER_INFO_2 info = (PRINTER_INFO_2)Marshal.PtrToStructure(itemPtr, typeof(PRINTER_INFO_2));
            string name = info.pPrinterName ?? "";
            string port = info.pPortName ?? "";
            if (string.IsNullOrWhiteSpace(name)) continue;
            if (VirtualNameRegex.IsMatch(name) || VirtualPortRegex.IsMatch(port)) continue;

            bool isThermal = ThermalRegex.IsMatch(name) ||
              port.StartsWith("USB", StringComparison.OrdinalIgnoreCase) ||
              port.StartsWith("ESDPRT", StringComparison.OrdinalIgnoreCase) ||
              port.StartsWith("TMUSB", StringComparison.OrdinalIgnoreCase) ||
              port.StartsWith("COM", StringComparison.OrdinalIgnoreCase);

            bool isOffline = (info.Attributes & PRINTER_ATTRIBUTE_WORK_OFFLINE) != 0;
            list.Add(new PrinterEntry {
              name = name,
              portName = port,
              driverName = info.pDriverName ?? "",
              isDefault = string.Equals(name, defaultName, StringComparison.OrdinalIgnoreCase),
              isThermal = isThermal,
              isOnline = !isOffline
            });
          }
        }
      } finally {
        Marshal.FreeHGlobal(pAddr);
      }

      list.Sort((a, b) => {
        int t = b.isThermal.CompareTo(a.isThermal);
        if (t != 0) return t;
        int d = b.isDefault.CompareTo(a.isDefault);
        if (d != 0) return d;
        return string.Compare(a.name, b.name, StringComparison.OrdinalIgnoreCase);
      });
      return list;
    }

    public static void SendBytes(string szPrinterName, byte[] bytes) {
      if (bytes == null || bytes.Length == 0) return;
      IntPtr pUnmanagedBytes = Marshal.AllocCoTaskMem(bytes.Length);
      Marshal.Copy(bytes, 0, pUnmanagedBytes, bytes.Length);
      IntPtr hPrinter = IntPtr.Zero;
      DOCINFOW di = new DOCINFOW();
      di.pDocName = "Monks Dream ESC/POS Job";
      di.pDataType = "RAW";
      try {
        if (!OpenPrinter(szPrinterName.Normalize(), out hPrinter, IntPtr.Zero)) {
          throw new Exception("OpenPrinter failed (" + Marshal.GetLastWin32Error() + ") for " + szPrinterName);
        }
        if (!StartDocPrinter(hPrinter, 1, di)) {
          throw new Exception("StartDocPrinter failed (" + Marshal.GetLastWin32Error() + ")");
        }
        if (!StartPagePrinter(hPrinter)) {
          throw new Exception("StartPagePrinter failed (" + Marshal.GetLastWin32Error() + ")");
        }
        int written = 0;
        if (!WritePrinter(hPrinter, pUnmanagedBytes, bytes.Length, out written)) {
          throw new Exception("WritePrinter failed (" + Marshal.GetLastWin32Error() + ")");
        }
        EndPagePrinter(hPrinter);
        EndDocPrinter(hPrinter);
      } finally {
        if (hPrinter != IntPtr.Zero) ClosePrinter(hPrinter);
        Marshal.FreeCoTaskMem(pUnmanagedBytes);
      }
    }
  }

  public class BridgeApp : ApplicationContext {
    private static readonly string AppDir = Path.Combine(
      Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
      "MonksDream"
    );
    private static readonly string ConfigPath = Path.Combine(AppDir, "printer.config");
    private readonly NotifyIcon trayIcon;
    private readonly TcpListener listener;
    private readonly JavaScriptSerializer json = new JavaScriptSerializer();
    private volatile bool running = true;
    private string selectedPrinter = null;

    public BridgeApp() {
      Directory.CreateDirectory(AppDir);
      selectedPrinter = LoadSavedPrinter();
      ResolveSelectedPrinter();

      trayIcon = new NotifyIcon();
      trayIcon.Icon = SystemIcons.Application;
      trayIcon.Visible = true;
      UpdateTrayMenu();

      listener = new TcpListener(IPAddress.Loopback, 12111);
      listener.Start();

      Thread serverThread = new Thread(AcceptLoop);
      serverThread.IsBackground = true;
      serverThread.Start();
    }

    private string LoadSavedPrinter() {
      try {
        if (File.Exists(ConfigPath)) {
          string val = File.ReadAllText(ConfigPath, Encoding.UTF8).Trim();
          return string.IsNullOrEmpty(val) ? null : val;
        }
      } catch {}
      return null;
    }

    private void SaveSelectedPrinter(string name) {
      try {
        File.WriteAllText(ConfigPath, name ?? "", Encoding.UTF8);
      } catch {}
    }

    private string ResolveSelectedPrinter() {
      List<PrinterEntry> printers = RawPrinterHelper.ListPhysicalPrinters();
      if (printers.Count == 0) {
        selectedPrinter = null;
        return null;
      }
      if (!string.IsNullOrEmpty(selectedPrinter)) {
        foreach (PrinterEntry p in printers) {
          if (string.Equals(p.name, selectedPrinter, StringComparison.OrdinalIgnoreCase)) {
            selectedPrinter = p.name;
            return selectedPrinter;
          }
        }
      }
      selectedPrinter = printers[0].name;
      return selectedPrinter;
    }

    private void UpdateTrayMenu() {
      if (trayIcon == null) return;
      string activeLabel = string.IsNullOrEmpty(selectedPrinter) ? "No Printer Detected" : selectedPrinter;
      trayIcon.Text = ("Monk's Dream Print (" + activeLabel + ")").Substring(0, Math.Min(63, ("Monk's Dream Print (" + activeLabel + ")").Length));

      ContextMenu menu = new ContextMenu();
      MenuItem header = new MenuItem("Monk's Dream Print Service (127.0.0.1:12111)");
      header.Enabled = false;
      menu.MenuItems.Add(header);

      MenuItem activeItem = new MenuItem("Active: " + activeLabel);
      activeItem.Enabled = false;
      menu.MenuItems.Add(activeItem);
      menu.MenuItems.Add("-");

      MenuItem switchMenu = new MenuItem("Switch Printer");
      List<PrinterEntry> printers = RawPrinterHelper.ListPhysicalPrinters();
      if (printers.Count == 0) {
        MenuItem none = new MenuItem("(No physical printers found)");
        none.Enabled = false;
        switchMenu.MenuItems.Add(none);
      } else {
        foreach (PrinterEntry p in printers) {
          string pName = p.name;
          MenuItem mi = new MenuItem(pName + (p.isThermal ? " [Thermal]" : ""));
          mi.Checked = string.Equals(pName, selectedPrinter, StringComparison.OrdinalIgnoreCase);
          mi.Click += (s, e) => {
            selectedPrinter = pName;
            SaveSelectedPrinter(pName);
            UpdateTrayMenu();
          };
          switchMenu.MenuItems.Add(mi);
        }
      }
      menu.MenuItems.Add(switchMenu);

      MenuItem kickItem = new MenuItem("Test Cash Drawer Kick");
      kickItem.Click += (s, e) => {
        try {
          string target = ResolveSelectedPrinter();
          if (!string.IsNullOrEmpty(target)) {
            RawPrinterHelper.SendBytes(target, new byte[] { 0x1B, 0x70, 0x00, 0x3C, 0xFF, 0x1B, 0x70, 0x01, 0x3C, 0xFF });
          }
        } catch {}
      };
      menu.MenuItems.Add(kickItem);

      MenuItem refreshItem = new MenuItem("Refresh Printers");
      refreshItem.Click += (s, e) => {
        ResolveSelectedPrinter();
        UpdateTrayMenu();
      };
      menu.MenuItems.Add(refreshItem);
      menu.MenuItems.Add("-");

      MenuItem exitItem = new MenuItem("Exit Print Service");
      exitItem.Click += (s, e) => {
        running = false;
        try { listener.Stop(); } catch {}
        trayIcon.Visible = false;
        Application.Exit();
      };
      menu.MenuItems.Add(exitItem);

      trayIcon.ContextMenu = menu;
    }

    private void AcceptLoop() {
      while (running) {
        try {
          TcpClient client = listener.AcceptTcpClient();
          ThreadPool.QueueUserWorkItem(HandleClient, client);
        } catch {
          if (!running) break;
        }
      }
    }

    private void HandleClient(object state) {
      using (TcpClient client = (TcpClient)state) {
        try {
          client.ReceiveTimeout = 5000;
          client.SendTimeout = 5000;
          NetworkStream stream = client.GetStream();

          MemoryStream headerBuf = new MemoryStream();
          byte[] one = new byte[1];
          int matchState = 0;
          while (headerBuf.Length < 16384) {
            int n = stream.Read(one, 0, 1);
            if (n <= 0) return;
            headerBuf.WriteByte(one[0]);
            byte b = one[0];
            if ((matchState == 0 || matchState == 2) && b == 13) matchState++;
            else if ((matchState == 1 || matchState == 3) && b == 10) matchState++;
            else if (b == 13) matchState = 1;
            else matchState = 0;
            if (matchState == 4) break;
          }

          string headerText = Encoding.ASCII.GetString(headerBuf.ToArray());
          string[] lines = headerText.Split(new string[] { "\\r\\n" }, StringSplitOptions.None);
          if (lines.Length == 0) return;
          string[] reqParts = lines[0].Split(' ');
          if (reqParts.Length < 2) return;

          string method = reqParts[0].ToUpperInvariant();
          string path = reqParts[1].Split('?')[0];
          int contentLength = 0;
          string headerPrinter = null;

          for (int i = 1; i < lines.Length; i++) {
            int colon = lines[i].IndexOf(':');
            if (colon <= 0) continue;
            string k = lines[i].Substring(0, colon).Trim();
            string v = lines[i].Substring(colon + 1).Trim();
            if (string.Equals(k, "Content-Length", StringComparison.OrdinalIgnoreCase)) {
              int.TryParse(v, out contentLength);
            } else if (string.Equals(k, "X-Printer-Name", StringComparison.OrdinalIgnoreCase)) {
              headerPrinter = Uri.UnescapeDataString(v);
            }
          }

          byte[] body = new byte[contentLength];
          int totalRead = 0;
          while (totalRead < contentLength) {
            int read = stream.Read(body, totalRead, contentLength - totalRead);
            if (read <= 0) break;
            totalRead += read;
          }

          if (method == "OPTIONS") {
            WriteResponse(stream, 204, "No Content", "text/plain", new byte[0]);
            return;
          }

          if (method == "GET" && path == "/status") {
            List<PrinterEntry> printers = RawPrinterHelper.ListPhysicalPrinters();
            string target = ResolveSelectedPrinter();
            var payload = new {
              status = string.IsNullOrEmpty(target) ? "NO_PRINTER" : "CONNECTED",
              device = target ?? "No Physical Printer Detected",
              selectedPrinter = target,
              printers = printers,
              autoSelected = !File.Exists(ConfigPath),
              platform = "win32",
              version = "2.0.0"
            };
            WriteJson(stream, 200, "OK", json.Serialize(payload));
            return;
          }

          if (method == "GET" && path == "/printers") {
            List<PrinterEntry> printers = RawPrinterHelper.ListPhysicalPrinters();
            string target = ResolveSelectedPrinter();
            WriteJson(stream, 200, "OK", json.Serialize(new { printers = printers, selectedPrinter = target }));
            return;
          }

          if (method == "POST" && path == "/select-printer") {
            string bodyText = Encoding.UTF8.GetString(body);
            Dictionary<string, object> data = json.Deserialize<Dictionary<string, object>>(bodyText);
            string requested = (data != null && data.ContainsKey("printerName")) ? Convert.ToString(data["printerName"]) : null;
            List<PrinterEntry> printers = RawPrinterHelper.ListPhysicalPrinters();
            string matched = null;
            foreach (PrinterEntry p in printers) {
              if (string.Equals(p.name, requested, StringComparison.OrdinalIgnoreCase)) {
                matched = p.name;
                break;
              }
            }
            if (string.IsNullOrEmpty(matched)) {
              WriteJson(stream, 404, "Not Found", json.Serialize(new { success = false, error = "Printer not found" }));
              return;
            }
            selectedPrinter = matched;
            SaveSelectedPrinter(matched);
            UpdateTrayMenu();
            WriteJson(stream, 200, "OK", json.Serialize(new { success = true, selectedPrinter = matched }));
            return;
          }

          if (method == "POST" && path == "/print") {
            string target = !string.IsNullOrEmpty(headerPrinter) ? headerPrinter : ResolveSelectedPrinter();
            if (string.IsNullOrEmpty(target)) {
              WriteJson(stream, 500, "Internal Server Error", json.Serialize(new { success = false, error = "No Windows thermal printer detected." }));
              return;
            }
            RawPrinterHelper.SendBytes(target, body);
            WriteJson(stream, 200, "OK", "{\\"success\\":true}");
            return;
          }

          if (method == "POST" && path == "/kick") {
            string target = !string.IsNullOrEmpty(headerPrinter) ? headerPrinter : ResolveSelectedPrinter();
            if (string.IsNullOrEmpty(target)) {
              WriteJson(stream, 500, "Internal Server Error", json.Serialize(new { success = false, error = "No Windows thermal printer detected." }));
              return;
            }
            byte[] kick = new byte[] { 0x1B, 0x70, 0x00, 0x3C, 0xFF, 0x1B, 0x70, 0x01, 0x3C, 0xFF };
            RawPrinterHelper.SendBytes(target, kick);
            WriteJson(stream, 200, "OK", "{\\"success\\":true,\\"kicked\\":true}");
            return;
          }

          WriteJson(stream, 404, "Not Found", "{\\"error\\":\\"Not found\\"}");
        } catch (Exception ex) {
          try {
            WriteJson(client.GetStream(), 500, "Internal Server Error", json.Serialize(new { success = false, error = ex.Message }));
          } catch {}
        }
      }
    }

    private static void WriteJson(NetworkStream stream, int code, string reason, string jsonBody) {
      WriteResponse(stream, code, reason, "application/json; charset=utf-8", Encoding.UTF8.GetBytes(jsonBody));
    }

    private static void WriteResponse(NetworkStream stream, int code, string reason, string contentType, byte[] body) {
      string headers =
        "HTTP/1.1 " + code + " " + reason + "\\r\\n" +
        "Content-Type: " + contentType + "\\r\\n" +
        "Content-Length: " + body.Length + "\\r\\n" +
        "Access-Control-Allow-Origin: *\\r\\n" +
        "Access-Control-Allow-Methods: GET, POST, OPTIONS\\r\\n" +
        "Access-Control-Allow-Headers: Content-Type, Access-Control-Request-Private-Network, X-Printer-Name\\r\\n" +
        "Access-Control-Allow-Private-Network: true\\r\\n" +
        "Cache-Control: no-store\\r\\n" +
        "Connection: close\\r\\n\\r\\n";
      byte[] headerBytes = Encoding.ASCII.GetBytes(headers);
      stream.Write(headerBytes, 0, headerBytes.Length);
      if (body.Length > 0) stream.Write(body, 0, body.Length);
      stream.Flush();
    }

    [STAThread]
    public static void Main() {
      bool createdNew = false;
      using (Mutex mutex = new Mutex(true, "Local\\\\MonksDreamPrintBridge_v2", out createdNew)) {
        if (!createdNew) return;
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new BridgeApp());
      }
    }
  }
}
`;
}
