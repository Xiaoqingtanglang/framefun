using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
class Icons {
 static void Main(){
  foreach(int size in new[]{192,512})using(var b=new Bitmap(size,size))using(var g=Graphics.FromImage(b)){
   g.SmoothingMode=SmoothingMode.AntiAlias;g.ScaleTransform(size/100f,size/100f);g.Clear(Color.FromArgb(103,67,237));
   g.TranslateTransform(50,50);g.RotateTransform(-8);g.TranslateTransform(-50,-50);
   var p=new Pen(Color.White,8);p.StartCap=p.EndCap=LineCap.Round;
   g.DrawLine(p,33,36,33,43);g.DrawLine(p,64,36,64,43);
   g.DrawBezier(p,29,60,38,74,60,78,72,59);
   g.FillPolygon(new SolidBrush(Color.FromArgb(220,250,132)),new Point[]{new Point(83,11),new Point(86,21),new Point(95,24),new Point(86,27),new Point(83,37),new Point(80,27),new Point(70,24),new Point(80,21)});
   b.Save("site/icon"+size+".png",ImageFormat.Png);
  }
 }
}
