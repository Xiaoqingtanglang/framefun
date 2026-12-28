package io.github.xiaoqingtanglang.framefun;
import android.app.*;
import android.os.*;
import android.content.*;
import android.webkit.*;
import android.net.Uri;
import android.view.*;
import android.util.Base64;
import java.io.*;
import java.util.*;
public class MainActivity extends Activity {
 static final String HOME="https://appassets.androidplatform.net/index.html";
 WebView view;
 ValueCallback<Uri[]> files;
 OutputStream writer;
 boolean saving;
 protected void onCreate(Bundle state){
  super.onCreate(state);
  view=new WebView(this);
  view.setOnApplyWindowInsetsListener((v,i)->{
    v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());return i;
  });
  getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
  setContentView(view);
  WebSettings s=view.getSettings();s.setJavaScriptEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setDomStorageEnabled(true);
  view.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return true;}
   public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest r){
    try{if(HOME.equals(r.getUrl().toString()))return new WebResourceResponse("text/html","UTF-8",getAssets().open("index.html"));}catch(IOException ignored){}
    return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));
   }
  });
  view.setWebChromeClient(new WebChromeClient(){
   public boolean onShowFileChooser(WebView w,ValueCallback<Uri[]> reply,FileChooserParams params){
    if(files!=null)files.onReceiveValue(null);files=reply;
    Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE);
    boolean multi=params.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE;
    i.setType(multi?"*/*":"video/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE,multi);
    if(multi)i.putExtra(Intent.EXTRA_MIME_TYPES,new String[]{"video/*","image/*"});
    try{startActivityForResult(i,1);}catch(Exception e){files=null;reply.onReceiveValue(null);}
    return true;
   }
  });
  view.addJavascriptInterface(new Export(),"FrameSave");
  view.loadUrl(HOME);
 }
 void signal(int code){runOnUiThread(()->{if(view!=null)view.evaluateJavascript("window.nativeResult("+code+")",null);});}
 public class Export {
  @JavascriptInterface public void choose(String name,String type){
   runOnUiThread(()->{
    if(saving||!Arrays.asList("image/gif","image/png","application/zip").contains(type)){signal(-1);return;}
    saving=true;
    try{startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(type).putExtra(Intent.EXTRA_TITLE,name),2);}
    catch(Exception e){saving=false;signal(-1);}
   });
  }
  @JavascriptInterface public boolean part(String data){
   synchronized(MainActivity.this){try{writer.write(Base64.decode(data,Base64.NO_WRAP));return true;}catch(Exception e){return false;}}
  }
  @JavascriptInterface public boolean finishFile(){return closeOutput();}
 }
 synchronized boolean closeOutput(){
  try{if(writer==null)return false;writer.close();return true;}catch(IOException e){return false;}finally{writer=null;saving=false;}
 }
 protected void onActivityResult(int code,int result,Intent data){
  super.onActivityResult(code,result,data);
  boolean ok=result==RESULT_OK&&data!=null;
  if(code==1&&files!=null){
   List<Uri> list=new ArrayList<>();
   if(ok){
    ClipData clip=data.getClipData();
    if(clip!=null){for(int i=0;i<clip.getItemCount();i++)list.add(clip.getItemAt(i).getUri());}
    else list.add(data.getData());
    list.removeIf(uri->uri==null||!"content".equals(uri.getScheme())||getPackageName().equals(uri.getAuthority()));
   }
   files.onReceiveValue(list.isEmpty()?null:list.toArray(new Uri[0]));files=null;
  }else if(code==2){
   if(!ok){saving=false;signal(0);return;}
   try{
    if(!"content".equals(data.getData().getScheme()))throw new IOException();
    synchronized(this){writer=getContentResolver().openOutputStream(data.getData(),"wt");if(writer==null)throw new IOException();}
    signal(1);
   }catch(Exception e){saving=false;signal(-1);}
  }
 }
 public void onBackPressed(){new AlertDialog.Builder(this).setMessage("退出FrameFun？未保存的表情会丢失。").setNegativeButton("继续制作",null).setPositiveButton("退出",(a,b)->finish()).show();}
 protected void onDestroy(){closeOutput();view.destroy();view=null;super.onDestroy();}
}
