"""Check the actual media timeline in mobile WebKit, including shared effects."""
import os
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:3060/'
directory = Path(__file__).resolve().parents[1] / 'games' / 'effects'
clips = [p.stem for p in sorted(directory.glob('*.mp3'))]
assert len([c for c in clips if c.endswith('-move')]) == 21
assert len([c for c in clips if c.endswith('-leave')]) == 21
with sync_playwright() as pw:
    browser = pw.webkit.launch(executable_path=os.getenv('WEBKIT_BIN'))
    page = browser.new_page(**pw.devices['iPhone 13'])
    page.goto(base + 'games/prism-drop/cover.svg')
    page.evaluate("""async () => {
        window.fx = await import('../effects.mjs');
        const play = HTMLMediaElement.prototype.play;
        window.started = 0;
        HTMLMediaElement.prototype.play = function() {
            window.current = this;
            started++;
            return play.call(this);
        };
        document.addEventListener('pointerup', () => fx.sound(window.nameToPlay));
    }""")
    for name in clips + ['pick', 'win', 'bite', 'drop', 'step']:
        page.evaluate('name => { window.nameToPlay = name; window.current = null; }', name)
        page.touchscreen.tap(55, 65)
        page.wait_for_function('current && current.currentTime > 0 && !current.error', timeout=5000)
    page.evaluate('fx.setSound(false)')
    page.touchscreen.tap(55, 65)
    assert page.evaluate('started') == len(clips) + 5
    print(len(clips), 'new MP3s, 5 shared clips and mute OK in WebKit')
    browser.close()
