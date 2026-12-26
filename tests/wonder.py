"""Test real touch gestures, WebGL, local saves and the offline Arcade entry."""
import shutil
import sys
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:3060/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
                                 args=['--enable-unsafe-swiftshader'])
    ctx = browser.new_context(has_touch=True, is_mobile=True,
                              viewport={'width': 844, 'height': 390})
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(75000)
    page.goto(base)
    page.get_by_text('可离线游玩').wait_for()
    page.locator('.wonder-island').tap()
    page.wait_for_function("localStorage.getItem('wonder-stroll-v1')")
    session = ctx.new_cdp_session(page)

    def state():
        return page.evaluate("JSON.parse(localStorage.getItem('wonder-stroll-v1'))")

    def item(kind):
        return next(obj for obj in state()['items'] if obj['kind'] == kind)

    def point(kind):
        return page.evaluate("async k=>(await import('./game.mjs')).screen(k)", kind)

    def touches(action, *points):
        session.send('Input.dispatchTouchEvent', {'type': action, 'touchPoints': list(points)})

    def drag(name, dest):
        a, b = point(name), point(dest) if isinstance(dest, str) else dest
        touches('touchStart', a)
        for i in range(1, 7):
            touches('touchMove', {k:a[k]+(b[k]-a[k])*i/6 for k in ('x','y')})
        touches('touchEnd')
        page.wait_for_timeout(400)

    page.wait_for_timeout(900)
    assert len(state()['items']) >= 70
    page.locator('#bag').tap()
    assert state()['items'][state()['packed']]['kind'] == 'hat'
    page.locator('#bag').tap()
    assert 'packed' not in state()
    bear=point('bear')
    page.touchscreen.tap(bear['x'], bear['y'])
    assert state()['hero']=='bear'
    page.locator('#friend').tap()
    page.get_by_role('button', name='小兔').tap()
    assert state()['hero']=='rabbit'
    hat = item('hat')
    drag('hat', {'x': 120, 'y': 310})
    assert item('hat') != hat
    page.touchscreen.tap(591, 261)
    page.wait_for_function("JSON.parse(localStorage['wonder-stroll-v1']).items[0].x > -7")
    page.wait_for_function("async () => Math.abs((await import('./game.mjs')).screen('rabbit').x - 422) < 10")
    print('Drag, walk and camera follow OK')

    page.locator('#friend').tap()
    page.get_by_role('button', name='小狗').tap()
    page.touchscreen.tap(745,292)
    page.wait_for_function("JSON.parse(localStorage['wonder-stroll-v1']).items[5].x > 7")
    assert state()['hero']=='dog'
    # The camera moves while holding the edge and stays put on release.
    touches('touchStart', point('dog'))
    touches('touchMove', {'x': 838, 'y': 248})
    page.wait_for_timeout(650)
    touches('touchEnd')
    page.wait_for_timeout(300)
    still = point('cat')
    page.wait_for_timeout(700)
    assert point('cat') == still
    assert point('dog')['x'] > 600
    page.locator('#night').tap()
    page.locator('#mute').tap()
    assert state()['mute'] and state()['night']
    ctx.set_offline(True)
    before = state()
    page.reload()
    page.wait_for_selector('#mute[aria-pressed=true]')
    restored = state()
    # The current keeps the boat moving between the last tap and pagehide.
    for data in [before, restored]:
        for obj in data["items"]:
            if obj["kind"] == "boat":
                del obj["x"], obj["z"]
    assert restored == before, (restored, before)
    page.locator('#night').tap()
    page.locator('#mute').tap()
    print('Offline restore, sound and night OK')

    for w,h in [(390,844),(844,390),(768,1024),(1024,768),(320,568),(568,320)]:
        page.set_viewport_size(dict(width=w, height=h))
        page.wait_for_timeout(500)
        assert page.evaluate("""()=>[...document.querySelectorAll('a,button,canvas')]
          .every(e=>{const r=e.getBoundingClientRect()
            return r.x>=0 && r.y>=0 && r.right<=innerWidth && r.bottom<=innerHeight})""")
        assert page.locator('#fallback').is_hidden()
        before = point('bear')
        page.locator('#plus').tap()
        assert point('bear') != before
        page.locator('#fit').tap()
        print(w, h, 'OK')
    # Jump to the beach offline. A spade turns the sand into a castle.
    page.locator('#map').tap()
    page.get_by_role('button', name='贝壳沙滩').tap()
    page.wait_for_timeout(500)
    drag('spade', 'sand')
    assert item('sand')['changed']
    bag = page.locator('#bag')
    rect = bag.bounding_box()
    drag('spade', {'x':rect['x']+rect['width']/2, 'y':rect['y']+rect['height']/2})
    packed = state()['packed']
    assert state()['items'][packed]['kind'] == 'spade'
    page.locator('#music').tap()
    assert not state()['music']
    page.reload()
    page.wait_for_selector('#music[aria-pressed=false]')
    assert item('sand')['changed']
    # The same recipe should still be there after leaving and reloading offline.
    page.locator('#map').tap()
    page.get_by_role('button', name='河边小屋').tap()
    assert state()['packed'] == packed
    bag.tap()
    assert 'packed' not in state()
    assert abs(item('spade')['x'] - item('dog')['x']) < 4
    page.locator('#porch').tap()
    page.wait_for_selector('body.inside', state='attached')
    drag('apple','board')
    page.wait_for_function("JSON.parse(localStorage['wonder-stroll-v1']).cooking?.recipe[0]==='apple'")
    page.set_viewport_size(dict(width=390,height=844))
    page.wait_for_timeout(500)
    drag('board','oven')
    page.wait_for_function("JSON.parse(localStorage['wonder-stroll-v1']).cooking.ready")
    page.locator('#leave').tap()
    page.reload()
    page.locator('#porch').tap()
    assert state()['cooking']['ready']
    assert state()['hero']=='dog'
    drag('board','chef')
    page.wait_for_function("JSON.parse(localStorage['wonder-stroll-v1']).cooking.recipe.length===0")
    page.locator('#leave').tap()
    assert item('sand')['changed']
    page.set_viewport_size(dict(width=844,height=390))
    page.locator('#porch').tap()
    def room(name):
        page.locator(f'button[data-room="{name}"]').tap()
        page.wait_for_timeout(300)

    def tap(name):
        p=point(name)
        page.touchscreen.tap(p['x'],p['y'])
        page.wait_for_timeout(320)

    room('lounge')
    tap('paint')
    tap('cube')
    tap('box')
    assert len(state()['home']['lounge']['stack']) == 3
    drag('ball','brick')
    assert not state()['home']['lounge']['stack']
    room('bath')
    assert 'color' in state()['home']['pets']['dog']
    tap('tub')
    tap('soap')
    assert state()['home']['pets']['dog']['soapy']
    tap('towel')
    room('bed')
    tap('bed')
    tap('bearToy')
    tap('lamp')
    page.locator('#leave').tap()
    page.reload()
    page.wait_for_selector('#porch')
    home=state()['home']
    assert home['bed']['dark'] and home['bed']['hug']
    assert not home['pets']['dog']['wet']
    print('Backpack, stacking, bath, bedtime and offline restore OK')
    print('Door, kitchen drag, bake, offline restore, feeding and exit OK')
    for name in ('海龟湾','珊瑚湾','日出灯塔','北极灯塔','彩虹泉','泡泡泉'):
        page.locator('#map').tap()
        page.get_by_role('button',name=name).tap()
        assert abs(item('dog')['x'])>45 or abs(item('dog')['z'])>29
        tap('isletPad')
    # Cross the channel back to the beach entirely by touch.
    page.touchscreen.tap(737,241)
    page.wait_for_function("JSON.parse(localStorage['wonder-stroll-v1']).items[5].x > -49")
    assert item('dog')['x'] < -45
    page.wait_for_timeout(650)
    page.touchscreen.tap(705,246)
    page.wait_for_function("JSON.parse(localStorage['wonder-stroll-v1']).items[5].x > -45")
    assert item('sand')['changed']
    print('Six islands and swimming back to the mainland offline OK')
    page.locator('a').tap()
    page.get_by_text('可离线游玩').wait_for()
    assert not errors, errors
    browser.close()
