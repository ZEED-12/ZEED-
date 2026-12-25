"""يدمج الخطوط والصورة والشعارين في ملف واحد: scoreboard.html
ضع الشعارين في assets باسم nassr.svg|png و hilal.svg|png ثم: python3 build.py"""
import base64, pathlib, re
root = pathlib.Path(__file__).parent
A = root / "assets"
MIME = {".woff2": "font/woff2", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml"}

def uri(p):
    return f"data:{MIME[p.suffix]};base64," + base64.b64encode(p.read_bytes()).decode()

def logo(name):
    for ext in (".svg", ".png"):
        p = A / (name + ext)
        if p.exists():
            return uri(p)
    ph = ("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><circle cx='50' cy='50' r='46' fill='none' "
          "stroke='#888' stroke-width='4' stroke-dasharray='9 7'/><text x='50' y='58' font-size='22' "
          "text-anchor='middle' fill='#666' font-family='sans-serif'>شعار</text></svg>")
    print("تنبيه: الشعار ناقص:", name)
    return "data:image/svg+xml;base64," + base64.b64encode(ph.encode()).decode()

html = (root / "template.html").read_text()
html = re.sub(r"\{\{([^}]+)\}\}",
              lambda m: logo(m[1]) if m[1] in ("nassr", "hilal") else uri(A / m[1]), html)
(root / "scoreboard.html").write_text(html)
