"""Exercise the game's audio on a touch browser, including suspension and mute."""
import shutil
import sys
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:3060/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
                                 args=['--autoplay-policy=user-gesture-required'])
    page = browser.new_page(has_touch=True, is_mobile=True)
    page.goto(base + 'games/wonder-island/sounds.mjs')
    page.evaluate("""async () => {
      window.fx = await import('./sounds.mjs');
      window.clips = [];
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function(...args) {
        window.ctx = this.context;
        const data = this.buffer.getChannelData(0);
        clips.push([this.context.state, this.buffer.duration,
                    data.reduce((peak,v)=>Math.max(peak,Math.abs(v)),0)]);
        return start.apply(this,args);
      };
      document.addEventListener('pointerup', () => fx.sound('pick'));
    }""")
    page.touchscreen.tap(20, 20)
    page.wait_for_function('clips.length===1', timeout=5000)
    page.evaluate('ctx.suspend()')
    page.wait_for_timeout(100)
    page.touchscreen.tap(45, 45)
    page.wait_for_function('clips.length===2', timeout=5000)
    page.wait_for_timeout(550)
    files = ['paw', 'crunch', 'gnaw', 'pushback', 'nibble', 'duck', 'dog', 'bird',
             'cat', 'chime', 'water', 'drum', 'drop']
    clips = page.evaluate("""async names => {
      for (const n of names) await fx.sound(n);
      fx.setMuted(true);
      await fx.sound('pick');
      return clips;
    }""", files)
    assert len(clips) == 2 + len(files), clips
    assert all(s == 'running' and .15 < d < 1.5 and .01 < peak < 1
               for s, d, peak in clips), clips
    page.evaluate("fx.setMuted(false); fx.unlock(); fx.sound('pick')")
    page.wait_for_function('clips.length===16', timeout=5000)
    print('First tap, resumed tap, 14 decoded effects, mute and unmute OK')
    browser.close()
