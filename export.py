import asyncio
import json
import os
import tempfile
from pathlib import Path
from playwright.async_api import async_playwright

SUBDIVISIONS = {
    "8th notes":     {"beats": 4, "subs": 2, "labels": ["1","+","2","+","3","+","4","+"]},
    "16th notes":    {"beats": 4, "subs": 4, "labels": ["1","e","+","a","2","e","+","a","3","e","+","a","4","e","+","a"]},
    "Triplets":      {"beats": 4, "subs": 3, "labels": ["1","t","a","2","t","a","3","t","a","4","t","a"]},
    "8th notes 3/4": {"beats": 3, "subs": 2, "labels": ["1","+","2","+","3","+"]},
    "8th notes 6/8": {"beats": 6, "subs": 2, "labels": ["1","+","2","+","3","+","4","+","5","+","6","+"]},
}

GLYPH = {"rest": "", "down": "↓", "up": "↑", "mute": "×"}
CELL_BG = {
    "rest":  ("#f5f5f3", "#e8e8e4"),
    "down":  ("#ddeef9", "#b5d4f4"),
    "up":    ("#e8f4d8", "#c0dd97"),
    "mute":  ("#fdf0d8", "#fac775"),
}


def render_sheet_html(title, patterns):
    cells_css = []
    for state, (bg, border) in CELL_BG.items():
        cells_css.append(f".cell-{state} {{ background:{bg}; border-color:{border}; }}")

    pattern_blocks = []
    for pat in patterns:
        info = SUBDIVISIONS.get(pat.subdiv, SUBDIVISIONS["8th notes"])
        labels = info["labels"]
        beats = info["beats"]
        subs = info["subs"]

        measure_rows = []
        for mi, measure in enumerate(pat.measures):
            measure_num = f'<div class="measure-num">{mi+1}</div>' if len(pat.measures) > 1 else '<div class="measure-num"></div>'
            cells_html = []
            for b in range(beats):
                if b > 0:
                    cells_html.append('<div class="beat-sep"></div>')
                for s in range(subs):
                    idx = b * subs + s
                    state = measure[idx] if idx < len(measure) else "rest"
                    glyph = GLYPH.get(state, "")
                    label = labels[idx] if idx < len(labels) else ""
                    cells_html.append(f'''
                        <div class="cell">
                            <div class="cell-arrow cell-{state}">{glyph}</div>
                            <div class="cell-label">{label}</div>
                        </div>''')
            measure_rows.append(f'''
                <div class="measure-row">
                    {measure_num}
                    <div class="beat-grid">{"".join(cells_html)}</div>
                </div>''')

        label_html = f'<div class="pattern-label">{pat.label}</div>' if pat.label else ''
        subdiv_html = f'<div class="pattern-subdiv">{pat.subdiv}</div>'
        pattern_blocks.append(f'''
            <div class="pattern-block">
                <div class="pattern-header-row">
                    {label_html}
                    {subdiv_html}
                </div>
                {"".join(measure_rows)}
            </div>''')

    title_html = f'<h1 class="sheet-title">{title}</h1>' if title else ''

    return f"""<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400;500&display=swap');
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  body {{
    font-family: 'IBM Plex Sans', monospace;
    background: #fff;
    padding: 40px;
    color: #1a1a18;
  }}
  .sheet-title {{
    font-family: 'IBM Plex Mono', monospace;
    font-size: 22px;
    font-weight: 500;
    margin-bottom: 28px;
    letter-spacing: -0.02em;
    border-bottom: 1px solid #e0dfd8;
    padding-bottom: 14px;
  }}
  .pattern-block {{
    margin-bottom: 28px;
    padding: 18px 20px;
    border: 0.5px solid #d8d7d0;
    border-radius: 10px;
    background: #fafaf8;
  }}
  .pattern-header-row {{
    display: flex;
    align-items: baseline;
    gap: 10px;
    margin-bottom: 14px;
  }}
  .pattern-label {{
    font-family: 'IBM Plex Mono', monospace;
    font-size: 13px;
    font-weight: 500;
    color: #1a1a18;
  }}
  .pattern-subdiv {{
    font-size: 11px;
    color: #888880;
  }}
  .measure-row {{
    display: flex;
    align-items: flex-start;
    gap: 8px;
    margin-bottom: 6px;
  }}
  .measure-num {{
    font-size: 10px;
    color: #aaa;
    padding-top: 7px;
    min-width: 12px;
    text-align: right;
  }}
  .beat-grid {{
    display: flex;
    gap: 2px;
    flex-wrap: nowrap;
  }}
  .beat-sep {{
    width: 8px;
    border-right: 0.5px solid #d8d7d0;
  }}
  .cell {{
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    width: 32px;
  }}
  .cell-arrow {{
    width: 30px;
    height: 30px;
    border: 0.5px solid #ccc;
    border-radius: 6px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 16px;
    line-height: 1;
  }}
  .cell-label {{
    font-family: 'IBM Plex Mono', monospace;
    font-size: 10px;
    color: #666;
    text-align: center;
  }}
  {chr(10).join(cells_css)}
</style>
</head>
<body>
  {title_html}
  {"".join(pattern_blocks)}
</body>
</html>"""


async def generate_export(title, patterns, fmt):
    html = render_sheet_html(title, patterns)

    async with async_playwright() as p:
        browser = await p.chromium.launch()
        page = await browser.new_page()
        await page.set_content(html, wait_until="networkidle")

        if fmt == "pdf":
            data = await page.pdf(
                format="A4",
                print_background=True,
                margin={"top": "0", "bottom": "0", "left": "0", "right": "0"},
            )
        else:
            await page.set_viewport_size({"width": 800, "height": 600})
            clip_box = await page.evaluate("""() => {
                const body = document.body;
                const rect = body.getBoundingClientRect();
                return {x:0, y:0, width: 800, height: Math.ceil(body.scrollHeight)};
            }""")
            await page.set_viewport_size({"width": 800, "height": clip_box["height"] + 40})
            screenshot_type = "jpeg" if fmt == "jpeg" else "png"
            data = await page.screenshot(
                type=screenshot_type,
                full_page=True,
                quality=92 if screenshot_type == "jpeg" else None,
            )

        await browser.close()
        return data
