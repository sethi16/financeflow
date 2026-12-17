"""Generates the placeholder artwork in frontend/public/assets/.

These are simple vector placeholders drawn from code (no image model, no external files).
Replace any file with your own artwork using the same file name, or edit this script
and run:  python tools/generate_placeholders.py
"""
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "frontend" / "public" / "assets"
INK, GREEN, RED, GOLD, MIST, LINE = "#14313B", "#1B8A6B", "#C2410C", "#D9A441", "#E8EEF2", "#DDE4E7"


def write(rel, svg):
    path = OUT / rel
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(svg.strip() + "\n", encoding="utf-8")


def icon(body):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="48" height="48" fill="none" '
            f'stroke="{INK}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">{body}</svg>')


CATEGORIES = {
    "food": '<path d="M9 24h30a15 15 0 0 1-30 0z"/><path d="M18 14c0 3-2 3-2 6M25 12c0 3-2 3-2 6M32 14c0 3-2 3-2 6"/>',
    "rent": '<path d="M7 23 24 9l17 14"/><path d="M12 20v19h24V20"/><path d="M20 39V28h8v11"/>',
    "transport": '<rect x="9" y="10" width="30" height="24" rx="5"/><path d="M9 24h30"/><circle cx="17" cy="38" r="3"/><circle cx="31" cy="38" r="3"/>',
    "shopping": '<path d="M10 16h28l-2 24H12z"/><path d="M18 20v-4a6 6 0 0 1 12 0v4"/>',
    "health": '<path d="M19 8h10v11h11v10H29v11H19V29H8V19h11z"/>',
    "education": '<path d="M4 18 24 9l20 9-20 9z"/><path d="M12 23v9c0 3 5 6 12 6s12-3 12-6v-9"/><path d="M44 18v12"/>',
    "entertainment": '<circle cx="24" cy="24" r="16"/><path d="M20 16v16l13-8z"/>',
    "salary": '<ellipse cx="24" cy="14" rx="14" ry="5"/><path d="M10 14v10c0 3 6 5 14 5s14-2 14-5V14"/><path d="M10 24v10c0 3 6 5 14 5s14-2 14-5V24"/>',
    "other": '<circle cx="12" cy="24" r="2.5"/><circle cx="24" cy="24" r="2.5"/><circle cx="36" cy="24" r="2.5"/>',
}
for name, body in CATEGORIES.items():
    write(f"categories/{name}.svg", icon(body))

# ---- logo, favicon, avatar
MARK = (f'<rect width="64" height="64" rx="16" fill="{INK}"/>'
        f'<path d="M14 40c8 0 8-16 18-16s10 16 18 16" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>'
        f'<circle cx="46" cy="20" r="5" fill="{GREEN}"/>')
write("logo.svg", f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">{MARK}</svg>')
write("favicon.svg", f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">{MARK}</svg>')
write("avatar-placeholder.svg",
      f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96">'
      f'<circle cx="48" cy="48" r="48" fill="{MIST}"/><circle cx="48" cy="38" r="15" fill="#9AA9AE"/>'
      f'<path d="M18 82c4-16 18-24 30-24s26 8 30 24a48 48 0 0 1-60 0z" fill="#9AA9AE"/></svg>')


# ---- empty-state illustrations (240 x 160)
def scene(motif):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 160" width="240" height="160">'
            f'<ellipse cx="120" cy="140" rx="86" ry="10" fill="{MIST}"/>'
            f'<rect x="30" y="14" width="180" height="116" rx="14" fill="{MIST}"/>{motif}</svg>')


def row(y, w, color):
    return (f'<rect x="48" y="{y}" width="144" height="22" rx="6" fill="#fff" stroke="{LINE}"/>'
            f'<circle cx="62" cy="{y + 11}" r="6" fill="{color}"/>'
            f'<rect x="76" y="{y + 7}" width="{w}" height="8" rx="4" fill="{LINE}"/>'
            f'<rect x="164" y="{y + 7}" width="16" height="8" rx="4" fill="{color}" opacity=".6"/>')


EMPTY = {
    "transactions": row(30, 52, GREEN) + row(58, 40, RED) + row(86, 60, INK),
    "budgets": "".join(
        f'<rect x="52" y="{y}" width="136" height="12" rx="6" fill="#fff" stroke="{LINE}"/>'
        f'<rect x="52" y="{y}" width="{w}" height="12" rx="6" fill="{c}"/>'
        for y, w, c in ((36, 96, GREEN), (62, 120, GOLD), (88, 136, RED))),
    "goals": (f'<circle cx="120" cy="76" r="40" fill="#fff" stroke="{LINE}"/>'
              f'<circle cx="120" cy="76" r="26" fill="none" stroke="{GREEN}" stroke-width="6"/>'
              f'<circle cx="120" cy="76" r="10" fill="{INK}"/>'),
    "accounts": (f'<rect x="56" y="38" width="128" height="76" rx="12" fill="{INK}"/>'
                 f'<rect x="56" y="56" width="128" height="14" fill="#fff" opacity=".18"/>'
                 f'<rect x="70" y="90" width="44" height="8" rx="4" fill="#fff" opacity=".7"/>'
                 f'<circle cx="164" cy="94" r="9" fill="{GOLD}"/>'),
    "reports": "".join(
        f'<rect x="{x}" y="{110 - h}" width="22" height="{h}" rx="4" fill="{c}"/>'
        for x, h, c in ((56, 30, LINE), (86, 56, GREEN), (116, 42, INK), (146, 70, GREEN), (176 - 2, 24, LINE))),
}
for name, motif in EMPTY.items():
    write(f"empty/{name}.svg", scene(motif))

# ---- login / register illustration (480 x 360)
write("hero-dashboard.svg", f'''
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 360" width="480" height="360">
  <rect width="480" height="360" rx="24" fill="{MIST}"/>
  <rect x="36" y="36" width="408" height="288" rx="16" fill="#fff" stroke="{LINE}"/>
  <rect x="56" y="58" width="110" height="64" rx="10" fill="{INK}"/>
  <rect x="178" y="58" width="110" height="64" rx="10" fill="#fff" stroke="{LINE}"/>
  <rect x="300" y="58" width="124" height="64" rx="10" fill="#fff" stroke="{LINE}"/>
  <rect x="68" y="74" width="48" height="8" rx="4" fill="#fff" opacity=".6"/>
  <rect x="68" y="92" width="74" height="14" rx="5" fill="#fff"/>
  <rect x="190" y="74" width="40" height="8" rx="4" fill="{LINE}"/>
  <rect x="190" y="92" width="64" height="14" rx="5" fill="{GREEN}"/>
  <rect x="312" y="74" width="40" height="8" rx="4" fill="{LINE}"/>
  <rect x="312" y="92" width="70" height="14" rx="5" fill="{RED}"/>
  <rect x="56" y="140" width="210" height="164" rx="10" fill="{MIST}"/>
  <rect x="76" y="238" width="22" height="46" rx="4" fill="{GREEN}"/>
  <rect x="108" y="212" width="22" height="72" rx="4" fill="{RED}"/>
  <rect x="140" y="226" width="22" height="58" rx="4" fill="{GREEN}"/>
  <rect x="172" y="190" width="22" height="94" rx="4" fill="{INK}"/>
  <rect x="204" y="206" width="22" height="78" rx="4" fill="{GREEN}"/>
  <circle cx="352" cy="222" r="56" fill="none" stroke="{INK}" stroke-width="24"/>
  <circle cx="352" cy="222" r="56" fill="none" stroke="{GREEN}" stroke-width="24" stroke-dasharray="120 352" transform="rotate(-90 352 222)"/>
  <circle cx="352" cy="222" r="56" fill="none" stroke="{GOLD}" stroke-width="24" stroke-dasharray="70 352" stroke-dashoffset="-120" transform="rotate(-90 352 222)"/>
</svg>''')

readme = """# Placeholder assets

Vector placeholders drawn from code (not photos, not output of an image model).
Swap any file for your own artwork; keep the same file name and the app picks it up.

- `logo.svg`, `favicon.svg`  brand mark
- `avatar-placeholder.svg`  default profile picture
- `hero-dashboard.svg`  illustration beside the login and sign up forms
- `empty/`  empty-state pictures: transactions, budgets, goals, accounts, reports
- `categories/`  category icons: food, rent, transport, shopping, health, education, entertainment, salary, other

Regenerate everything with `python tools/generate_placeholders.py` from the project root.
"""
(OUT / "README.md").write_text(readme, encoding="utf-8")
print("assets written:", sum(1 for _ in OUT.rglob("*.svg")), "svg files")
