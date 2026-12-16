#!/usr/bin/env python3
"""Pack web/ into one self-contained demo page with invented projects. Run: python3 demo/build.py"""
import pathlib
R = pathlib.Path(__file__).resolve().parent.parent
web = lambda n: (R / "web" / n).read_text()

def swap(src, old, new):
    assert src.count(old) == 1, f"demo/build.py: expected one {old!r}, found {src.count(old)}"
    return src.replace(old, new)

app = web("app.js")
app = swap(app, "const pic=(f,size)=>`/${size||'t'}/${f.i}`+(f.m?'?'+f.m:'');", "const pic=f=>ART[f.i];")
app = swap(app, "m.src='/f/'+f.i;", "m.src=ART[f.i];")

html = web("index.html")
html = swap(html, '<link rel="stylesheet" href="app.css">', "<style>" + web("app.css") + """
#drives,#film,#gear{display:none}
#scrub{bottom:56px!important}
@media(max-width:700px){#top>.grp:nth-child(2),#top>.grp:nth-child(3),#scrub{display:none!important}#demo{white-space:nowrap}}
#demo{position:fixed;left:50%;transform:translateX(-50%);bottom:10px;white-space:nowrap;z-index:5;padding:9px 14px;border-radius:99px;background:#111;color:#fff;font:600 13px -apple-system,system-ui,sans-serif;text-decoration:none;box-shadow:0 6px 20px #0004}
</style>""")
html = swap(html, '<script src="views.js"></script><!--extra--><script src="app.js"></script>',
    '<a id="demo" href="https://github.com/DareDev256/visualogical" target="_blank" rel="noopener">Sample work. Get the Mac app on GitHub →</a>\n'
    "<script>" + (R / "demo" / "sample.js").read_text() + "</script>\n<script>" + web("views.js") + "</script><script>" + app + "</script>")
html = swap(html, "<title>Visualogical</title>", '<title>Visualogical: everything you made, by day</title><meta name="claude:search" content="A playable demo of Visualogical, a timeline of everything you made, day by day. Drag, zoom and open stacks of work across five views. All projects and pictures are invented samples.">')
out = R / "demo" / "visualogical-demo.html"
out.write_text(html)
print(out, len(html), "bytes")
