"""Run with Python Playwright and Chromium. Mutates only a disposable copy."""
import shutil
import subprocess
import sys
import tempfile
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

requests = []
class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        requests.append(self.path)
        super().do_GET()

def generate():
    subprocess.run([sys.executable, root/'scripts/generate-precache.py'], check=True)

with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
    root = Path(tmp)/'arcade'
    shutil.copytree(Path(__file__).resolve().parents[1], root, ignore=shutil.ignore_patterns('.git'))
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Handler, directory=tmp))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    p = browser.new_page()
    p.set_default_timeout(15000)
    url = f'http://127.0.0.1:{server.server_port}/arcade/'
    old = root/'games/retired-resource.txt'
    old.write_text('old')
    generate()
    p.goto(url)
    p.get_by_text('可离线游玩').wait_for()
    p.evaluate("localStorage.existing = 'saved'")
    keys = 'caches.keys()'
    original = p.evaluate(keys)
    p.wait_for_function('navigator.serviceWorker.controller !== null')
    p.context.set_offline(True)
    for extension in ['mp3','wav']:
        assert p.evaluate('''async ext => {
          const r = await fetch('./games/wonder-island/sounds/pick.'+ext, {headers: {Range: 'bytes=0-1'}})
          return r.status===206 && (await r.arrayBuffer()).byteLength===2
        }''', extension)
    for clip in ['clear', 'bird-0-move', 'frog-1-leave', 'crab-6-leave']:
        assert p.evaluate("""async name => {
          const r = await fetch('./games/effects/'+name+'.mp3', {headers: {Range: 'bytes=0-99'}})
          return r.status===206 && (await r.arrayBuffer()).byteLength===100
        }""", clip)
    p.context.set_offline(False)
    assert len(original)==1
    requests.clear()
    old.unlink()
    (root/'style.css').open('a').write('/* update */')
    new = root/'games/new.txt'
    new.write_text('ok')
    (root/'games/new.txt.bak').write_text('ignore')
    generate()
    new.write_text('wrong')
    p.locator('#arcade-update').click()
    p.get_by_text('下载新版失败，请重试').wait_for()
    assert p.evaluate(keys)==original and p.evaluate("async()=>!!await caches.match('./games/retired-resource.txt')")
    print('Rollback OK')
    new.write_text('ok')
    p.evaluate("async()=> (await caches.open((await caches.keys())[0])).delete('./icons/arcade-cube.svg')")
    requests.clear()
    p.locator('#arcade-update').click()
    p.get_by_text('应用更新').wait_for()
    downloads = sorted(x for x in requests if not x.endswith(('/sw.js','/precache.js','favicon.ico')))
    print(downloads)
    assert downloads==['/arcade/games/new.txt','/arcade/icons/arcade-cube.svg','/arcade/style.css']
    with p.expect_navigation():
        p.locator('#arcade-update').click()
    p.get_by_text('可离线游玩').wait_for()
    assert len(p.evaluate(keys))==1 and p.evaluate(keys)!=original
    assert not p.evaluate("async()=>!!await caches.match('./games/retired-resource.txt')")
    assert p.evaluate('localStorage.existing')=='saved'
    p.context.set_offline(True)
    p.reload()
    p.get_by_text('可离线游玩').wait_for()
    print('Incremental install, cleanup, saves and offline reload OK')
    browser.close()
    server.shutdown()
