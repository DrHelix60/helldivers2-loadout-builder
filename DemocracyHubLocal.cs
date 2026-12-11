using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Text;
using System.Threading;

class DemocracyHubLocal
{
    static string RootDir;
    static string BuilderDir;
    static string DataDir;
    static string CacheDir;
    const string RemoteBase = "https://democracy-hub.net";

    static void Main(string[] args)
    {
        ServicePointManager.SecurityProtocol = (SecurityProtocolType)3072 | SecurityProtocolType.Tls12;
        RootDir = AppDomain.CurrentDomain.BaseDirectory.TrimEnd('\\', '/');
        BuilderDir = Path.Combine(RootDir, "builder");
        DataDir = Path.Combine(BuilderDir, "data");
        CacheDir = Path.Combine(RootDir, "cache");
        Directory.CreateDirectory(CacheDir);

        HttpListener listener = null;
        int port = 8787;
        for (int p = 8787; p <= 8800; p++)
        {
            var tryListener = new HttpListener();
            tryListener.Prefixes.Add("http://127.0.0.1:" + p + "/");
            try
            {
                tryListener.Start();
                listener = tryListener;
                port = p;
                break;
            }
            catch
            {
                try { tryListener.Close(); } catch { }
            }
        }

        if (listener == null)
        {
            Console.WriteLine("Could not bind any port between 8787 and 8800.");
            Console.WriteLine("Press Enter to exit...");
            Console.ReadLine();
            return;
        }

        string url = "http://127.0.0.1:" + port + "/builder/";
        Console.Title = "Helldivers 2 Local Hub (Port " + port + ")";
        Console.WriteLine("============================================================");
        Console.WriteLine("  HELLDIVERS 2 LOCAL HUB & LOADOUT BUILDER");
        Console.WriteLine("============================================================");
        Console.WriteLine("  URL:      " + url);
        Console.WriteLine("  Enemies:  http://127.0.0.1:" + port + "/enemies/enemies.php");
        Console.WriteLine();
        Console.WriteLine("  Keep this window open while using the web app.");
        Console.WriteLine("  Close this window or press Ctrl+C to stop.");
        Console.WriteLine("============================================================");

        try { Process.Start(new ProcessStartInfo(url) { UseShellExecute = true }); } catch { }

        while (listener.IsListening)
        {
            try
            {
                var ctx = listener.GetContext();
                ThreadPool.QueueUserWorkItem(_ => HandleRequest(ctx));
            }
            catch
            {
                break;
            }
        }
    }

    static void HandleRequest(HttpListenerContext ctx)
    {
        var req = ctx.Request;
        var resp = ctx.Response;
        try
        {
            string rawPath = req.Url.AbsolutePath;

            if (rawPath == "/" || rawPath == "/index.php")
            {
                string home = Path.Combine(RootDir, "index.php");
                if (!File.Exists(home)) home = Path.Combine(BuilderDir, "index.html");
                SendBytes(resp, 200, "text/html; charset=utf-8", File.ReadAllBytes(home), true);
                return;
            }

            if (rawPath == "/builder" || rawPath == "/builder/" || rawPath == "/builder/builder.php")
            {
                string idx = Path.Combine(BuilderDir, "index.html");
                SendBytes(resp, 200, "text/html; charset=utf-8", File.ReadAllBytes(idx), true);
                return;
            }

            if (rawPath == "/builder/fetch_builder.php")
            {
                string faction = (req.QueryString["faction"] ?? "bugs").ToLowerInvariant();
                if (faction != "bugs" && faction != "bots" && faction != "squids") faction = "bugs";
                string jf = Path.Combine(DataDir, faction + ".json");
                if (File.Exists(jf)) SendBytes(resp, 200, "application/json; charset=utf-8", File.ReadAllBytes(jf), true);
                else SendBytes(resp, 404, "application/json; charset=utf-8", Encoding.UTF8.GetBytes("{}"), true);
                return;
            }

            if (rawPath == "/rankings/fetch_rankings.php")
            {
                string rf = Path.Combine(RootDir, "rankings", "rankings_data.json");
                SendBytes(resp, File.Exists(rf) ? 200 : 404, "application/json; charset=utf-8",
                    File.Exists(rf) ? File.ReadAllBytes(rf) : Encoding.UTF8.GetBytes("{}"), true);
                return;
            }

            if (rawPath == "/featured/fetch_loadouts.php")
            {
                string ff = Path.Combine(RootDir, "featured", "loadouts_data.json");
                SendBytes(resp, File.Exists(ff) ? 200 : 404, "application/json; charset=utf-8",
                    File.Exists(ff) ? File.ReadAllBytes(ff) : Encoding.UTF8.GetBytes("[]"), true);
                return;
            }

            if (rawPath == "/stats/fetch_stats.php")
            {
                string action = req.QueryString["action"] ?? "";
                string faction = (req.QueryString["faction"] ?? "bugs").ToLowerInvariant();
                if (faction != "bugs" && faction != "bots" && faction != "squids") faction = "bugs";
                string sf = null;
                switch (action)
                {
                    case "enemy_stats": sf = Path.Combine(RootDir, "stats", "data", "enemy_stats.json"); break;
                    case "noise_data": sf = Path.Combine(RootDir, "stats", "data", "noise_data.json"); break;
                    case "enemy_hearing": sf = Path.Combine(RootDir, "stats", "data", "enemy_hearing.json"); break;
                    case "all_items": sf = Path.Combine(RootDir, "stats", "data", "all_items.json"); break;
                    case "demolition_stats": sf = Path.Combine(RootDir, "stats", "data", "demolition_stats.json"); break;
                    case "armour_passives": sf = Path.Combine(RootDir, "stats", "data", "armour_passives.json"); break;
                    case "field_stats": sf = Path.Combine(RootDir, "stats", "data", "field_stats_" + faction + ".json"); break;
                }
                if (sf != null && File.Exists(sf)) SendBytes(resp, 200, "application/json; charset=utf-8", File.ReadAllBytes(sf), true);
                else SendBytes(resp, 200, "application/json; charset=utf-8", Encoding.UTF8.GetBytes("[]"), true);
                return;
            }

            if (rawPath == "/simulator/simulator_fetch.php")
            {
                string faction = (req.QueryString["faction"] ?? "").ToLowerInvariant();
                string simFile = string.IsNullOrEmpty(faction)
                    ? Path.Combine(RootDir, "simulator", "data", "default.json")
                    : Path.Combine(RootDir, "simulator", "data", (faction == "bugs" || faction == "bots" || faction == "squids" ? faction : "default") + ".json");
                if (File.Exists(simFile)) SendBytes(resp, 200, "application/json; charset=utf-8", File.ReadAllBytes(simFile), true);
                else SendBytes(resp, 404, "application/json; charset=utf-8", Encoding.UTF8.GetBytes("{}"), true);
                return;
            }

            string rel = rawPath.TrimStart('/').Replace('/', Path.DirectorySeparatorChar);
            if (rel.Contains(".."))
            {
                SendBytes(resp, 403, "text/plain", Encoding.UTF8.GetBytes("Forbidden"), false);
                return;
            }

            string localFile = Path.Combine(RootDir, rel);
            if (File.Exists(localFile))
            {
                bool noCache = rel.EndsWith(".jsx", StringComparison.OrdinalIgnoreCase)
                            || rel.EndsWith(".html", StringComparison.OrdinalIgnoreCase)
                            || rel.EndsWith(".php", StringComparison.OrdinalIgnoreCase)
                            || rel.EndsWith(".js", StringComparison.OrdinalIgnoreCase);
                SendBytes(resp, 200, GetContentType(localFile), File.ReadAllBytes(localFile), noCache);
                return;
            }

            string cacheFile = Path.Combine(CacheDir, rel);
            if (File.Exists(cacheFile))
            {
                SendBytes(resp, 200, GetContentType(cacheFile), File.ReadAllBytes(cacheFile), false);
                return;
            }

            string ext = Path.GetExtension(rel).ToLowerInvariant();
            if (ext == ".png" || ext == ".jpg" || ext == ".jpeg" || ext == ".webp" || ext == ".gif" || ext == ".svg" || ext == ".ico" || ext == ".woff" || ext == ".woff2" || ext == ".ttf")
            {
                try
                {
                    Directory.CreateDirectory(Path.GetDirectoryName(cacheFile));
                    using (var wc = new WebClient())
                    {
                        wc.Headers.Add("User-Agent", "Mozilla/5.0");
                        wc.DownloadFile(RemoteBase + rawPath, cacheFile);
                    }
                    SendBytes(resp, 200, GetContentType(cacheFile), File.ReadAllBytes(cacheFile), false);
                    return;
                }
                catch { }
            }

            SendBytes(resp, 404, "text/plain", Encoding.UTF8.GetBytes("Not Found: " + rawPath), false);
        }
        catch
        {
            try { SendBytes(resp, 500, "text/plain", Encoding.UTF8.GetBytes("Server Error"), false); } catch { }
        }
    }

    static void SendBytes(HttpListenerResponse resp, int code, string contentType, byte[] bytes, bool noCache)
    {
        resp.StatusCode = code;
        resp.ContentType = contentType;
        if (noCache) resp.Headers["Cache-Control"] = "no-store, no-cache, must-revalidate";
        resp.ContentLength64 = bytes.Length;
        resp.OutputStream.Write(bytes, 0, bytes.Length);
        resp.OutputStream.Close();
    }

    static string GetContentType(string path)
    {
        switch (Path.GetExtension(path).ToLowerInvariant())
        {
            case ".html":
            case ".htm":
            case ".php": return "text/html; charset=utf-8";
            case ".js": return "application/javascript; charset=utf-8";
            case ".jsx": return "text/babel; charset=utf-8";
            case ".css": return "text/css; charset=utf-8";
            case ".json": return "application/json; charset=utf-8";
            case ".png": return "image/png";
            case ".jpg":
            case ".jpeg": return "image/jpeg";
            case ".webp": return "image/webp";
            case ".glb": return "model/gltf-binary";
            case ".gltf": return "model/gltf+json";
            case ".mp4": return "video/mp4";
            case ".gif": return "image/gif";
            case ".svg": return "image/svg+xml";
            case ".ico": return "image/x-icon";
            case ".woff2": return "font/woff2";
            case ".woff": return "font/woff";
            case ".ttf": return "font/ttf";
            default: return "application/octet-stream";
        }
    }
}
