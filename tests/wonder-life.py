"""Outdoor planting, pollination, furniture, seating and save restoration."""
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

    def travel(name):
        page.locator('#map').tap()
        page.get_by_role('button', name=name).tap()
        page.wait_for_timeout(350)

    def tap(name):
        p = point(name)
        page.touchscreen.tap(p['x'],p['y'])

    travel('蝴蝶花园')
    for kind in ['redPlanter','whitePlanter']:
        for stage in range(1,4):
            tap(kind)
            page.wait_for_timeout(470)
            assert item(kind)['garden']['stage'] == stage, (item(kind),errors)
    page.wait_for_function("""JSON.parse(localStorage['wonder-stroll-v1']).items.some(i=>i.garden?.hybrid)""")
    print('Pollination OK')
    travel('野餐草坪')
    tap('picnicTable')
    assert item('picnicTable')['turn'] == 1
    drag('rabbit','chair')
    chair = item('rabbit')['owner']
    assert chair is not None and state()['items'][chair]['kind']=='chair', (item('rabbit'), errors)
    page.reload()
    page.wait_for_function("!!document.querySelector('#map').onclick")
    assert item('rabbit')['owner']==chair and item('picnicTable')['turn']==1
    assert not errors, errors
    print('Picnic, chair and save OK')

    travel('蝴蝶花园')
    tap('yellowPlanter')
    assert item('yellowPlanter')['garden']['stage']==1
    for mode in ['snow','rain']:
        page.locator('#weather').tap()
        assert state()['mode']==mode
        page.wait_for_timeout(450)
    page.wait_for_function("""JSON.parse(localStorage['wonder-stroll-v1']).items
      .some(i=>i.kind==='yellowPlanter' && i.garden.stage===3)""",timeout=50000)
    page.locator('#weather').tap()
    assert state()['mode']=='clear'
    print('Snow, rain watering and clear sky OK')

    # Place the pair in a clear patch facing each other for perspective ray picking.
    data=state()
    data['items'][0].update(x=-22.5,z=10)
    data['items'][1].update(x=-22.5,z=7)
    page.evaluate("s=>addEventListener('pagehide',()=>localStorage['wonder-stroll-v1']=JSON.stringify(s))",data)
    page.reload()
    page.wait_for_function("!!document.querySelector('#eyes').onclick")
    page.locator('#eyes').tap()
    page.wait_for_timeout(500)
    for count in range(4):
        tap('bear')
        assert item('bear')['memory'].get('care')==count+1,(point('bear'),item('bear'),errors)
        page.wait_for_timeout(300)
    page.wait_for_function("""JSON.parse(localStorage['wonder-stroll-v1']).items
      .some(i=>i.kind==='present' && !i.unused)""")
    page.locator('#eyes').tap()
    page.wait_for_timeout(1050)
    tap('present')
    assert item('bear')['memory']['flower']
    page.reload()
    page.wait_for_function("!!document.querySelector('#eyes').onclick")
    assert item('bear')['memory']['flower']
    assert all(i['unused'] for i in state()['items'] if i['kind']=='present')
    print('First person petting and persistent gifts OK')
    assert not errors, errors
    # Put a chair and the hat within reach, one on each side of the bear.
    data=state()
    for kind,dx in [('chair',-1.65),('hat',1.65)]:
        next(i for i in data['items'] if i['kind']==kind).update(x=-22.5+dx,z=7)
    page.evaluate("s=>addEventListener('pagehide',()=>localStorage['wonder-stroll-v1']=JSON.stringify(s))",data)
    page.reload()
    page.wait_for_function("!!document.querySelector('#eyes').onclick")
    page.locator('#eyes').tap()
    page.wait_for_timeout(400)
    tap('hat')
    assert state()['items'][state()['packed']]['kind']=='hat'
    page.locator('#bag').tap()
    tap('chair')
    assert state()['items'][item('rabbit')['owner']]['kind']=='chair',errors
    page.keyboard.down('w')
    page.wait_for_timeout(350)
    page.keyboard.up('w')
    assert item('rabbit')['owner'] is None
    assert not errors, errors
    print('First-person pickup, seating and standing OK')
    browser.close()
