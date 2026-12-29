# Layout check: opens the app at laptop, desktop, tablet and phone sizes and reports anything that runs off the screen.
# Run: (cd to a copy of the site with SHEET_API_FIXED blank) python3 -m http.server 8765  then  python3 tools/check_layout.py
from playwright.sync_api import sync_playwright
import sys, json
sizes=[(1920,1080),(1536,864),(1440,900),(1366,768),(1280,786),(1280,720),(1100,800),(1024,768),(960,540),(820,1180),(768,1024),(932,430),(844,390),(667,375),(600,900),(430,932),(390,844),(360,740)]
pages=['dash','job','chal','ven','sup']
tag=sys.argv[1] if len(sys.argv)>1 else 'x'
shots = len(sys.argv)>2
with sync_playwright() as p:
    b=p.chromium.launch()
    for w,h in sizes:
        pg=b.new_page(viewport={'width':w,'height':h})
        pg.goto('http://localhost:8765/index.html'); pg.wait_for_timeout(500)
        pg.evaluate("ROLE='owner'; showApp(); renderAll()")
        res=[]
        for pgname in pages:
            pg.evaluate("(function(n){var b=Array.from(document.querySelectorAll('[data-page='+n+']')).filter(function(x){return x.offsetParent})[0]; if(b) b.click();})(%r)"%pgname); pg.wait_for_timeout(250)
            m=pg.evaluate("""(function(){
              var de=document.documentElement, W=de.clientWidth;
              var over=[]; 
              Array.from(document.querySelectorAll('.topbar *, .main > .page.on > *, .nav *, .sh *')).forEach(function(e){var r=e.getBoundingClientRect(); if(r.width&&e.offsetParent&&(r.right>W+1||r.left<-1)){ over.push((e.className||e.tagName).toString().slice(0,24)+':'+Math.round(r.right)); }});
              return {docOver: de.scrollWidth-W, bodyOver: document.body.scrollWidth-W, over: over.slice(0,4)}})()""")
            res.append((pgname,m))
            if shots: pg.screenshot(path=f'/tmp/r_{tag}_{w}x{h}_{pgname}.png')
        bad=[(n,m['docOver'],m['over']) for n,m in res if m['docOver']>1 or m['over']]
        print(f'{w}x{h}', 'OK' if not bad else bad)
        pg.close()
    b.close()
