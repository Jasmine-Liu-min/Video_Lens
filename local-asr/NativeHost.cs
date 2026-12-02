// Fixed-function Chrome Native Messaging host. No shell, arbitrary commands or input paths.
using System;
using System.IO;
using System.Text;
using System.Diagnostics;
using System.Text.RegularExpressions;
class NativeHost {
    static Stream input = Console.OpenStandardInput(), output = Console.OpenStandardOutput();
    static Process child;
    static readonly object logLock = new object();
    static string logPath = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "asr.log");
    static void Log(string s) { try { lock(logLock) { File.AppendAllText(logPath, DateTime.Now.ToString("s")+" "+s+Environment.NewLine, Encoding.UTF8); } } catch {} }
    static bool ReadExact(byte[] b) { int at=0; while(at<b.Length) { int n=input.Read(b,at,b.Length-at); if(n==0) return false; at+=n; } return true; }
    static string Receive() { byte[] head=new byte[4]; if(!ReadExact(head)) return null; uint len=BitConverter.ToUInt32(head,0); if(len==0 || len>4096) throw new IOException("Invalid message length"); byte[] data=new byte[(int)len]; if(!ReadExact(data)) throw new EndOfStreamException(); return Encoding.UTF8.GetString(data); }
    static void Send(string json) { byte[] data=Encoding.UTF8.GetBytes(json); byte[] head=BitConverter.GetBytes(data.Length); output.Write(head,0,4); output.Write(data,0,data.Length); output.Flush(); }
    static void Start(string origin) {
        if(child!=null && !child.HasExited) return;
        if(child!=null) child.Dispose();
        string dir=AppDomain.CurrentDomain.BaseDirectory;
        string python=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"VideoLens","asr-venv","Scripts","python.exe");
        string server=Path.Combine(dir,"server.py");
        if(!File.Exists(python)||!File.Exists(server)) throw new IOException("Python environment or server missing. Re-run setup.");
        var si=new ProcessStartInfo(python,"-u \""+server+"\"");
        si.WorkingDirectory=dir; si.UseShellExecute=false; si.CreateNoWindow=true; si.RedirectStandardOutput=true; si.RedirectStandardError=true;
        si.EnvironmentVariables["PYTHONUTF8"]="1"; si.EnvironmentVariables["VIDEO_LENS_ORIGIN"]=origin.TrimEnd('/');
        try { if(File.Exists(logPath) && new FileInfo(logPath).Length>2000000) File.Delete(logPath); } catch {}
        child=new Process(); child.StartInfo=si; child.OutputDataReceived+=(o,e)=>{if(e.Data!=null)Log(e.Data);}; child.ErrorDataReceived+=(o,e)=>{if(e.Data!=null)Log(e.Data);};
        if(!child.Start())throw new IOException("Failed to start local ASR"); child.BeginOutputReadLine(); child.BeginErrorReadLine();
    }
    static int Main(string[] args) {
        try {
            if(args.Length<1 || !Regex.IsMatch(args[0],@"\Achrome-extension://[a-p]{32}/?\z")) return 2;
            string allowed=File.ReadAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"allowed-origin.txt")).Trim();
            if(args[0].TrimEnd('/')!=allowed.TrimEnd('/')) return 2;
            string msg; while((msg=Receive())!=null) {
                if(!Regex.IsMatch(msg,@"\A\s*\{\s*""op""\s*:\s*""start""\s*\}\s*\z")){Send("{\"ok\":false,\"error\":\"Unsupported operation\"}");continue;}
                try { Start(allowed); Send("{\"ok\":true}"); }
                catch(Exception e) { Log(e.ToString()); Send("{\"ok\":false,\"error\":\"Local ASR startup failed. Check asr.log or re-run setup.\"}"); }
            }
            return 0;
        } catch(Exception e) {Log(e.ToString());return 1;}
        finally { if(child!=null){try{if(!child.HasExited){child.Kill();child.WaitForExit(3000);}}catch{}child.Dispose();} }
    }
}
