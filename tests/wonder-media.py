"""Exercise the iOS media route with real play events and advancing media time."""
import sys
import os
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:3060/'
names = 'pick drop paw water bird drum crunch gnaw pushback nibble cat dog duck chime'.split()
with sync_playwright() as pw:
    browser = pw.webkit.launch(executable_path=os.getenv('WEBKIT_BIN'))
    page = browser.new_page(**pw.devices['iPhone 13'])
    page.goto(base + 'games/wonder-island/cover.webp')
    page.evaluate("""async () => {
      window.fx = await import('./sounds.mjs')
      window.played = []
      fx.setMusic(true)
      const play = HTMLMediaElement.prototype.play
      HTMLMediaElement.prototype.play = function() {
        if (this.loop) window.track = this
        this.addEventListener('timeupdate', () => {
          if (this.currentTime > 0) played.push(this.src.split('/').pop())
        })
        return play.call(this)
      }
      document.addEventListener('pointerup', () => fx.sound(window.cue))
    }""")
    for name in names:
        page.evaluate('name => window.cue = name', name)
        page.touchscreen.tap(45, 45)
        page.wait_for_function("played.includes(cue + '.mp3')", timeout=6000)
    print('All 14 MP3 effects advanced in WebKit')
    page.wait_for_function("window.track?.currentTime > .1 && !track.paused")
    page.evaluate("fx.setMusic(false)")
    assert page.evaluate("track.paused")
    page.evaluate("fx.setMusic(true)")
    page.touchscreen.tap(45, 45)
    page.wait_for_function("!track.paused")
    page.evaluate("fx.setMuted(true)")
    assert page.evaluate("track.paused")
    print('Looping music with effects, music-only toggle, global mute OK')
    browser.close()
