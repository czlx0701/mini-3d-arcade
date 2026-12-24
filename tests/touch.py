"""Run against a local static server with Python Playwright and Chromium."""
import shutil
import sys
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:3030/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
                                 args=['--enable-unsafe-swiftshader'])
    ctx = browser.new_context(has_touch=True, is_mobile=True)
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(15000)
    page.goto(base)
    page.get_by_text('可离线游玩').wait_for()
    page.locator('.prism').tap()
    page.get_by_text('第 1 关').wait_for()
    session = ctx.new_cdp_session(page)
    game = "JSON.parse(localStorage.getItem('prism-drop-v1')).game"

    def tap(name):
        page.locator('#' + name).tap()

    def drag(dx):
        rect = page.locator('canvas').bounding_box()
        for i in range(11):
            x = rect['x'] + rect['width'] * ((.07 if dx > 0 else .93) + dx*i/60)
            session.send('Input.dispatchTouchEvent', {
                'type': 'touchMove' if i else 'touchStart',
                'touchPoints': [{'x': x, 'y': rect['y']+80}]})
        session.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        page.wait_for_timeout(400)

    def play():
        state = page.evaluate(game)
        x = state['plan'][state['index']]['x']
        if x != state['p']['x']:
            drag(x-state['p']['x'])
        assert page.evaluate(game+'.p.x') == x
        tap('drop')
        page.wait_for_function('i=>'+game+'.index!==i', arg=state['index'])

    for w, h in [(390,844),(844,390),(768,1024),(1024,768),(320,568),(568,320)]:
        page.set_viewport_size(dict(width=w, height=h))
        page.wait_for_timeout(300)
        assert page.evaluate("""()=>[...document.querySelectorAll('header,footer,canvas,button:not([hidden])')]
            .every(e=>{const r=e.getBoundingClientRect()
              return r.x>=0 && r.y>=0 && r.right<=innerWidth && r.bottom<=innerHeight})""")
        play()
        tap('undo')
        assert page.evaluate(game+'.lines') == 0
        print(w,h,'OK')
    play()
    ctx.set_offline(True)
    page.reload()
    page.get_by_text('第 1 关').wait_for()
    assert page.evaluate(game+'.index') == 1
    for _ in range(1, page.evaluate(game+'.plan.length')):
        play()
    assert page.evaluate(game+'.end') == 'won'
    page.locator('.primary').tap()
    tap('level')
    page.get_by_text('3 ·').tap()
    r = page.evaluate(game+'.p.r')
    tap('rotate')
    assert page.evaluate(game+'.p.r') == (r+1)%4
    tap('hint')
    tap('reset')
    page.locator('dialog .primary').tap()
    assert page.evaluate(game+'.level') == 3
    tap('level')
    page.get_by_text('6 ·').tap()
    y = page.evaluate(game+'.p.y')
    page.wait_for_function('y=>'+game+'.p.y<y', arg=y)
    page.locator('a').tap()
    page.get_by_text('可离线游玩').wait_for()
    assert not errors, errors
    print('Offline restore, win, rotation, hint, reset and slow fall OK')
    browser.close()
