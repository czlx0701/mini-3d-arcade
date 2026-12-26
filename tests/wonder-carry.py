"""Outdoor gesture and picnic regression tests. Pass the game URL as argv[1]."""
import math
import shutil
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:3060/games/wonder-island/'

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
                                 args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport=dict(width=844, height=390), has_touch=True,
                            is_mobile=True, service_workers='block')
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    # Keep projection, picking and simulation running on software-only CI.
    page.add_init_script("""for (const name of ['drawElements','drawArrays'])
        WebGL2RenderingContext.prototype[name] = () => {}""")
    page.goto(url)
    page.wait_for_function("localStorage['wonder-stroll-v1']")
    session = page.context.new_cdp_session(page)

    def touch(event, *points):
        session.send('Input.dispatchTouchEvent', dict(type='touch' + event, touchPoints=list(points)))

    def point(kind):
        return page.evaluate("async k => (await import('./game.mjs')).screen(k)", kind)

    def items():
        return page.evaluate("JSON.parse(localStorage['wonder-stroll-v1']).items")

    def settled():
        page.evaluate("new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done())))")

    for width, height in [(390, 844), (768, 1024), (1024, 768), (844, 390)]:
        page.set_viewport_size(dict(width=width, height=height))
        settled()
        rabbit = dict(point('rabbit'), id=1)
        bear, hat = point('bear'), point('hat')
        swipe = dict(x=width*.27, y=height*.52, id=2)
        touch('Start', rabbit)
        touch('Start', rabbit, swipe)
        touch('Move', rabbit, dict(swipe, x=swipe['x']+width/4, y=swipe['y']-32))
        settled()
        assert abs(point('rabbit')['x'] - rabbit['x']) < 2
        assert abs(point('rabbit')['y'] - rabbit['y']) < 2
        assert abs(point('bear')['x'] - bear['x'] - width/4) < 2
        assert abs(point('hat')['y'] - hat['y'] + 32) < 2
        touch('Cancel')
        settled()
        assert items()[0]['x'] == -9
        page.locator('#fit').tap()
        settled()
    print('Two-touch translation, stable scale and cancellation OK')

    # CDP ends all contacts at once. Use a mouse as the second pointer here
    # so it can be lifted and pressed again while the original touch stays down.
    rabbit = point('rabbit')
    touch('Start', rabbit)
    for _ in range(2):
        page.mouse.move(270, 156)
        page.mouse.down()
        page.mouse.move(408, 156, steps=4)
        page.mouse.up()
        settled()
        assert abs(point('rabbit')['x'] - rabbit['x']) < 2
        assert items()[0]['x'] == -9
    touch('End')
    assert abs(items()[0]['x'] + 13.034) < .02
    assert items()[1]['x'] == -14.4
    print('Repeated swipes and release beside bear OK')

    def feed(kind, guest):
        page.wait_for_timeout(850)
        food = next(i for i in items() if i['kind'] == kind and i.get('unused') is False)
        unit = 390 / 5.7
        x = 422 + (food['x'] - items()[0]['x']) * unit
        y = 195 + unit * ((food['z'] - 1)*math.sin(.49) + .67*math.cos(.49))
        touch('Start', dict(x=x, y=y))
        touch('Move', point(guest))
        touch('End')
        assert food not in items()

    feed('honey', 'bear')
    feed('carrot', 'rabbit')
    assert not errors, errors
    print('Honey and return carrot OK')
    # Reverse release order. Moving the remaining finger cannot move the view
    # or start a walk after the animal has already landed.
    settled()
    touch('Start', point('bear'))
    page.mouse.move(210, 120)
    page.mouse.down()
    page.mouse.move(335, 140)
    settled()
    touch('End')
    settled()
    before = point('hat')
    page.mouse.move(400, 200)
    page.mouse.up()
    settled()
    assert point('hat') == before

    # A pinch that starts on the background must still zoom.
    def span():
        return abs(point('cat')['x'] - point('hat')['x'])
    baseline = span()
    first = dict(x=200, y=80, id=1)
    second = dict(x=550, y=80, id=2)
    touch('Start', first)
    touch('Start', first, second)
    touch('Move', first, dict(second, x=700))
    touch('End')
    settled()
    assert span() > baseline * 1.3
    assert not errors, errors
    print('Animal-first release and background pinch OK')
    browser.close()
