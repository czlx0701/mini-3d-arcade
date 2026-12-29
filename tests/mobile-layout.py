"""Run from the repository with a local HTTP server on port 3060, or pass its URL."""
from pathlib import Path
from shutil import which
import sys
from playwright.sync_api import sync_playwright

base = (sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:3060").rstrip("/")
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=which("chromium"),
                                         args=["--enable-unsafe-swiftshader"])
    for entry in sorted(Path("games").glob("*/*.html")):
        page = browser.new_page(is_mobile=True, has_touch=True,
                                viewport={"width": 390, "height": 844})
        page.goto(f"{base}/{entry}", wait_until="domcontentloaded")
        page.evaluate("scrollTo(0, 150)")
        page.set_viewport_size({"width": 667, "height": 288})
        page.wait_for_timeout(550)
        result = page.evaluate("""() => {
          const root = document.documentElement;
          const interactive = [...document.querySelectorAll('button, a, canvas, #world')];
          const clipped = interactive.filter(node => {
            const r = node.getBoundingClientRect();
            return r.width && r.height && r.bottom > innerHeight + 2 &&
              getComputedStyle(node).visibility !== 'hidden';
          }).map(node => node.id || node.nodeName);
          return [scrollY, root.scrollWidth - innerWidth, clipped,
            getComputedStyle(document.body).userSelect,
            getComputedStyle(document.body).touchAction];
        }""")
        offset, overflow, clipped, select, gesture = result
        assert offset == 0 and overflow <= 1 and not clipped, (entry, result)
        assert select == "none" and gesture in ("none", "manipulation"), (entry, result)
        page.touchscreen.tap(332, 144)
        page.touchscreen.tap(332, 144)
        page.wait_for_timeout(350)
        assert abs(page.evaluate("visualViewport.scale") - 1) < .01, entry
        print(entry, "OK", flush=True)
        page.close()
    browser.close()
