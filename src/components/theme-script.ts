/**
 * Returns an inline JavaScript string that runs synchronously in <head> before first paint.
 * Ensures data-theme and dark class are applied before CSS renders, eliminating FOUC.
 * This file does NOT contain "use client" so it can be called from Server Components like RootLayout.
 */
export function getThemeInlineScript(): string {
  return `(function(){try{
var d=document.documentElement;
var c=null;
try{
  var cookies=document.cookie?document.cookie.split(';'):[];
  for(var i=0;i<cookies.length;i++){
    var p=cookies[i].trim().split('=');
    if(p[0]==='vab_theme'&&p.length>1){
      try{
        var val=decodeURIComponent(p.slice(1).join('='));
        if(val==='light'||val==='dark'||val==='system'){c=val;break;}
      }catch(_){}
    }
  }
}catch(_){}

var l=null;
try{
  var rawL=localStorage.getItem('vab_theme');
  if(rawL==='light'||rawL==='dark'||rawL==='system'){l=rawL;}
}catch(_){}

var t=c||l||'system';
if(t!=='light'&&t!=='dark'&&t!=='system'){t='system';}

if(c&&l!==c){
  try{localStorage.setItem('vab_theme',c);}catch(_){}
}else if(!c&&l){
  try{document.cookie='vab_theme='+encodeURIComponent(l)+'; path=/; max-age=31536000; SameSite=Lax';}catch(_){}
}

var isDark=t==='dark'||(t==='system'&&window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches);
if(isDark){d.classList.add('dark');d.setAttribute('data-theme','dark');}
else{d.classList.remove('dark');d.setAttribute('data-theme','light');}
d.setAttribute('data-color-scheme',t);
try{window.__vabPrePaint={dataTheme:isDark?'dark':'light',isDark:isDark,colorScheme:t,t:Date.now()};}catch(_){}
}catch(_){}})();`;
}
