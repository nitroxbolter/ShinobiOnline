using System;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Windows.Forms;

internal static class ServerToggle
{
    private const uint CreateNoWindow = 0x08000000;
    private const uint StartfUseStdHandles = 0x00000100;
    private const uint FileAppendData = 0x00000004;
    private const uint GenericRead = 0x80000000;
    private const uint FileShareRead = 0x00000001;
    private const uint FileShareWrite = 0x00000002;
    private const uint OpenAlways = 4;
    private const uint OpenExisting = 3;
    private const uint FileAttributeNormal = 0x00000080;

    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    private struct StartupInfo
    {
        public int cb;
        public string lpReserved;
        public string lpDesktop;
        public string lpTitle;
        public int dwX, dwY, dwXSize, dwYSize, dwXCountChars, dwYCountChars;
        public int dwFillAttribute;
        public uint dwFlags;
        public short wShowWindow;
        public short cbReserved2;
        public IntPtr lpReserved2, hStdInput, hStdOutput, hStdError;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct ProcessInformation
    {
        public IntPtr hProcess, hThread;
        public int dwProcessId, dwThreadId;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct SecurityAttributes
    {
        public int nLength;
        public IntPtr lpSecurityDescriptor;
        [MarshalAs(UnmanagedType.Bool)] public bool bInheritHandle;
    }

    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    private static extern IntPtr CreateFile(string name, uint access, uint share, ref SecurityAttributes security,
        uint creation, uint flags, IntPtr template);

    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool CreateProcess(string application, StringBuilder commandLine, IntPtr processAttributes,
        IntPtr threadAttributes, bool inheritHandles, uint creationFlags, IntPtr environment,
        string currentDirectory, ref StartupInfo startupInfo, out ProcessInformation processInformation);

    [DllImport("kernel32.dll", SetLastError = true)]
    [return: MarshalAs(UnmanagedType.Bool)]
    private static extern bool CloseHandle(IntPtr handle);

    [STAThread]
    private static void Main()
    {
        string root = Path.GetDirectoryName(Assembly.GetExecutingAssembly().Location);
        string serverFile = Path.Combine(root, "server.js");
        if (!File.Exists(serverFile))
        {
            MessageBox.Show("Não encontrei o arquivo server.js. Deixe este executável na pasta do projeto.",
                "Servidor Shinobi", MessageBoxButtons.OK, MessageBoxIcon.Error);
            return;
        }

        string local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
        string appData = Path.Combine(local, "ShinobiOnline");
        Directory.CreateDirectory(appData);
        string key = Hash(root.ToLowerInvariant());
        string stateFile = Path.Combine(appData, key + ".pid");
        string logFile = Path.Combine(appData, key + ".log");

        using (Mutex mutex = new Mutex(false, "Local\\ShinobiOnline-" + key))
        {
            bool locked = false;
            try
            {
                try { locked = mutex.WaitOne(TimeSpan.FromSeconds(10)); }
                catch (AbandonedMutexException) { locked = true; }
                if (!locked)
                {
                    MessageBox.Show("O iniciador já está ocupado. Tente novamente.", "Servidor Shinobi",
                        MessageBoxButtons.OK, MessageBoxIcon.Information);
                    return;
                }

                if (StopIfRunning(stateFile))
                {
                    MessageBox.Show("Servidor encerrado.", "Servidor Shinobi",
                        MessageBoxButtons.OK, MessageBoxIcon.Information);
                    return;
                }

                if (ShinobiAlreadyRunning())
                {
                    Process.Start(new ProcessStartInfo("http://localhost:3000/") { UseShellExecute = true });
                    MessageBox.Show("O servidor Shinobi já está aberto. O jogo foi aberto no navegador.\n\nPara encerrá-lo, feche o processo que iniciou o servidor.",
                        "Servidor Shinobi", MessageBoxButtons.OK, MessageBoxIcon.Information);
                    return;
                }

                string node = FindNode();
                if (node == null)
                {
                    MessageBox.Show("Não encontrei o Node.js. Instale o Node.js 18 ou mais recente e tente novamente.",
                        "Servidor Shinobi", MessageBoxButtons.OK, MessageBoxIcon.Error);
                    return;
                }

                int pid = StartNode(node, serverFile, root, logFile);
                long startTicks;
                using (Process process = Process.GetProcessById(pid))
                    startTicks = process.StartTime.ToUniversalTime().Ticks;
                File.WriteAllText(stateFile, pid + Environment.NewLine + startTicks, new UTF8Encoding(false));

                Thread.Sleep(1000);
                try
                {
                    using (Process check = Process.GetProcessById(pid))
                    {
                        if (check.HasExited) throw new InvalidOperationException("O processo do servidor foi encerrado.");
                    }
                }
                catch (Exception)
                {
                    if (File.Exists(stateFile)) File.Delete(stateFile);
                    string details = "";
                    try
                    {
                        if (File.Exists(logFile))
                        {
                            string[] lines = File.ReadAllLines(logFile);
                            int first = Math.Max(0, lines.Length - 8);
                            details = "\n\n" + String.Join(Environment.NewLine, lines, first, lines.Length - first);
                        }
                    }
                    catch { }
                    MessageBox.Show("O servidor não conseguiu iniciar. Verifique se o MySQL do XAMPP está ligado e se a porta 3000 já está em uso." + details,
                        "Servidor Shinobi", MessageBoxButtons.OK, MessageBoxIcon.Error);
                    return;
                }
                Process.Start(new ProcessStartInfo("http://localhost:3000/") { UseShellExecute = true });
                MessageBox.Show("Servidor iniciado. O jogo está em http://localhost:3000\n\nClique neste executável novamente para encerrar o servidor.",
                    "Servidor Shinobi", MessageBoxButtons.OK, MessageBoxIcon.Information);
            }
            catch (Exception ex)
            {
                MessageBox.Show("Não foi possível controlar o servidor.\n\n" + ex.Message,
                    "Servidor Shinobi", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
            finally
            {
                if (locked) mutex.ReleaseMutex();
            }
        }
    }

    private static bool StopIfRunning(string stateFile)
    {
        if (!File.Exists(stateFile)) return false;
        string[] values = File.ReadAllLines(stateFile);
        int pid;
        long ticks;
        if (values.Length < 2 || !Int32.TryParse(values[0], out pid) || !Int64.TryParse(values[1], out ticks))
        {
            File.Delete(stateFile);
            return false;
        }

        try
        {
            using (Process process = Process.GetProcessById(pid))
            {
                if (process.StartTime.ToUniversalTime().Ticks != ticks)
                {
                    File.Delete(stateFile);
                    return false;
                }
            }

            using (Process process = Process.GetProcessById(pid))
            {
                process.Kill();
                process.WaitForExit(10000);
            }
        }
        catch (ArgumentException) { return false; }
        catch (InvalidOperationException) { return false; }
        catch (System.ComponentModel.Win32Exception) { return false; }
        finally
        {
            if (File.Exists(stateFile)) File.Delete(stateFile);
        }
        return true;
    }

    private static bool ShinobiAlreadyRunning()
    {
        try
        {
            HttpWebRequest request = (HttpWebRequest)WebRequest.Create("http://127.0.0.1:3000/api/profile");
            request.Method = "GET";
            request.Timeout = 1500;
            request.ReadWriteTimeout = 1500;
            using (HttpWebResponse response = (HttpWebResponse)request.GetResponse())
            using (StreamReader reader = new StreamReader(response.GetResponseStream()))
            {
                if (response.StatusCode != HttpStatusCode.OK) return false;
                string body = reader.ReadToEnd();
                return body.Contains("\"profile\"") && body.Contains("\"stats\"");
            }
        }
        catch (WebException) { return false; }
        catch (IOException) { return false; }
    }

    private static int StartNode(string node, string serverFile, string root, string logFile)
    {
        SecurityAttributes security = new SecurityAttributes();
        security.nLength = Marshal.SizeOf(typeof(SecurityAttributes));
        security.bInheritHandle = true;
        IntPtr logHandle = CreateFile(logFile, FileAppendData, FileShareRead | FileShareWrite,
            ref security, OpenAlways, FileAttributeNormal, IntPtr.Zero);
        if (logHandle == new IntPtr(-1))
            throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error(), "Não foi possível abrir o log do servidor.");
        IntPtr inputHandle = CreateFile("NUL", GenericRead, FileShareRead | FileShareWrite,
            ref security, OpenExisting, FileAttributeNormal, IntPtr.Zero);
        if (inputHandle == new IntPtr(-1))
        {
            CloseHandle(logHandle);
            throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error(), "Não foi possível preparar a entrada do Node.js.");
        }

        try
        {
            StartupInfo startup = new StartupInfo();
            startup.cb = Marshal.SizeOf(typeof(StartupInfo));
            startup.dwFlags = StartfUseStdHandles;
            startup.hStdInput = inputHandle;
            startup.hStdOutput = logHandle;
            startup.hStdError = logHandle;
            ProcessInformation process;
            string command = "\"" + node + "\" \"" + serverFile + "\"";
            if (!CreateProcess(node, new StringBuilder(command), IntPtr.Zero, IntPtr.Zero, true,
                CreateNoWindow, IntPtr.Zero, root, ref startup, out process))
                throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error(), "Não foi possível iniciar o Node.js.");

            int pid = process.dwProcessId;
            CloseHandle(process.hThread);
            CloseHandle(process.hProcess);
            return pid;
        }
        finally
        {
            CloseHandle(inputHandle);
            CloseHandle(logHandle);
        }
    }

    private static string FindNode()
    {
        string path = Environment.GetEnvironmentVariable("PATH") ?? "";
        foreach (string directory in path.Split(Path.PathSeparator))
        {
            try
            {
                string candidate = Path.Combine(directory.Trim().Trim('"'), "node.exe");
                if (File.Exists(candidate)) return candidate;
            }
            catch { }
        }
        return null;
    }

    private static string Hash(string value)
    {
        using (SHA256 sha = SHA256.Create())
        {
            byte[] bytes = sha.ComputeHash(Encoding.UTF8.GetBytes(value));
            StringBuilder result = new StringBuilder();
            for (int i = 0; i < 8; i++) result.Append(bytes[i].ToString("x2"));
            return result.ToString();
        }
    }
}
