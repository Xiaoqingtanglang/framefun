using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using System.Reflection;
using System.Text;
using System.Threading;
class LocalLink {
 static byte[] app, page;
 static string key;
 static IPAddress lan;
 static int port;
 static byte[] Resource(string id){
  using(var f=Assembly.GetExecutingAssembly().GetManifestResourceStream(id))
  using(var m=new MemoryStream()){f.CopyTo(m);return m.ToArray();}
 }
 static bool Private(IPAddress address) {
  byte[] a=address.GetAddressBytes();
  return a.Length==4&&(a[0]==10||a[0]==192&&a[1]==168||a[0]==172&&a[1]>=16&&a[1]<32);
 }
 static string Address(){return "http://"+lan+":"+port+"/"+key+"/";}
 static void Serve(object socket){
  using(TcpClient c=(TcpClient)socket)try{
   IPAddress ip=((IPEndPoint)c.Client.RemoteEndPoint).Address;
   if(!IPAddress.IsLoopback(ip)&&!Private(ip))return;
   c.ReceiveTimeout=3500;c.SendTimeout=30000;
   using(NetworkStream stream=c.GetStream()){
    int i=0;string req="";byte[] h=new byte[8192];
    while(i<h.Length){int n=stream.Read(h,i,h.Length-i);if(n==0)return;i+=n;req=Encoding.ASCII.GetString(h,0,i);if(req.Contains("\r\n\r\n"))break;}
    string path="/"+key+"/";
    byte[] payload=null;
    if(req.StartsWith("GET "+path+" HTTP/1."))payload=app;
    if(req.StartsWith("GET "+path+"connect HTTP/1.")&&IPAddress.IsLoopback(ip))payload=page;
    byte[] header=Encoding.ASCII.GetBytes("HTTP/1.1 "+(payload==null?"404 Not Found":"200 OK")+"\r\nContent-Type: text/html; charset=utf-8\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nReferrer-Policy: no-referrer\r\nConnection: close\r\nContent-Length: "+(payload==null?0:payload.Length)+"\r\n\r\n");
    stream.Write(header,0,header.Length);if(payload!=null)stream.Write(payload,0,payload.Length);
   }
  }catch(IOException){}catch(SocketException){}
 }
 static void Main(string[] args){
  try{
   bool test=args.Length>0&&args[0]=="--selftest";
   app=Resource("app");key=Guid.NewGuid().ToString("N");lan=IPAddress.Loopback;
   if(!test){
    Console.Title="FrameFun · 手机连接";
    Console.WriteLine("仅在可信家庭 Wi-Fi 中使用。程序只提供应用文件，不接收手机素材。");
    var choices=new List<IPAddress>();
    foreach(var nic in NetworkInterface.GetAllNetworkInterfaces()){
     if(nic.OperationalStatus!=OperationalStatus.Up)continue;
     var properties=nic.GetIPProperties();
     if(properties.GatewayAddresses.Count==0)continue;
     foreach(var unicast in properties.UnicastAddresses)if(Private(unicast.Address)){
      choices.Add(unicast.Address);Console.WriteLine(choices.Count+"   "+nic.Name+"   "+unicast.Address);
     }
    }
    if(choices.Count==0)throw new Exception("没有找到可用的家庭网络，请检查 Wi-Fi 连接。");
    int choice=1;
    if(choices.Count>1){Console.Write("请输入手机所在网络的编号并回车：");if(!int.TryParse(Console.ReadLine(),out choice)||choice<1||choice>choices.Count)return;}
    lan=choices[choice-1];
   }
   var local=new TcpListener(IPAddress.Loopback,0);local.Start(8);
   port=((IPEndPoint)local.LocalEndpoint).Port;
   var remote=test?null:new TcpListener(lan,port);if(remote!=null)remote.Start(8);
   page=Encoding.UTF8.GetBytes("<!doctype html><html lang=zh-CN><meta charset=utf-8><title>FrameFun · 手机连接</title><style>body{text-align:center;margin:10vh auto;font:16px/1.7 Microsoft YaHei,sans-serif;background:#f6f5fa;color:#242036}img{display:block;margin:auto;border-radius:16px}b{color:#6540e7}p{max-width:570px;margin:12px auto}</style><h1>FrameFun · 手机连接</h1><p>手机和电脑连接同一个可信 Wi-Fi，用手机浏览器扫描下方二维码。</p><div id=code></div><b>"+Address()+"</b><p>手机打开制作页后可关闭电脑上的连接窗口。素材仅在手机上处理。地址将在 10 分钟后失效。</p><script>"+Encoding.UTF8.GetString(Resource("qr"))+"\nvar q=qrcode(0,'M');q.addData('"+Address()+"');q.make();document.getElementById('code').innerHTML=q.createImgTag(7,28);</script></html>");
   string host="http://127.0.0.1:"+port+"/"+key+"/";
   if(test){
    var t=new Thread(()=>{for(int i=0;i<3;i++)Serve(local.AcceptTcpClient());});t.IsBackground=true;t.Start();
    using(var w=new WebClient()){
     w.Proxy=null;
     if(w.DownloadData(host).Length!=app.Length||w.DownloadData(host+"connect").Length<10000)throw new Exception("Invalid package");
     try{w.DownloadData(host+"unknown");throw new Exception("Unexpected path");}catch(WebException ex){if(((HttpWebResponse)ex.Response).StatusCode!=HttpStatusCode.NotFound)throw;}
    }
    Console.WriteLine("PASS "+app.Length);local.Stop();return;
   }
   Console.WriteLine("请用手机浏览器打开 "+Address());
   Console.WriteLine("电脑扫码页 "+host+"connect");
   Console.WriteLine("关闭本窗口即停止连接，最多开放 10 分钟。");
   try{Process.Start(new ProcessStartInfo(host+"connect"){UseShellExecute=true});}catch{}
   var timer=Stopwatch.StartNew();
   while(timer.Elapsed.TotalMinutes<10){
    if(local.Pending())ThreadPool.QueueUserWorkItem(Serve,local.AcceptTcpClient());
    if(remote.Pending())ThreadPool.QueueUserWorkItem(Serve,remote.AcceptTcpClient());Thread.Sleep(50);
   }
   local.Stop();remote.Stop();
  }catch(Exception ex){Console.WriteLine(ex.Message);Environment.ExitCode=1;if(args.Length==0)Console.ReadLine();}
 }
}
