"""First-person movement, cottage and close-up controls on touch screens."""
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

    def tap(name):
        page.locator('#' + name).tap()

    def position():
        return page.evaluate("""() => {
            const {items,hero} = JSON.parse(localStorage['wonder-stroll-v1']);
            const {x,z} = items.find(i => i.kind === hero);
            return [x,z];
        }""")

    def forward():
        b = page.locator('#stick').bounding_box()
        point = dict(id=1, x=b['x'] + b['width']/2, y=b['y'] + b['height']*.18)
        touch('Start', point)
        return point

    tap('eyes')
    start = position()
    stick = forward()
    touch('Start', stick, dict(id=2, x=510, y=155))
    touch('Move', stick, dict(id=2, x=645, y=135))
    page.wait_for_timeout(550)
    touch('End')
    assert math.dist(position(), start) > .1
    tap('map')
    page.get_by_role('button', name='河边小屋').tap()
    forward()
    page.wait_for_selector('body.eyes.inside[data-room=lounge]', state='attached', timeout=12000)
    touch('End')
    tap('friend')
    page.get_by_role('button', name='小熊', exact=True).tap()
    page.touchscreen.tap(420, 183)
    page.wait_for_selector('body.inside:not(.eyes)[data-room=lounge]', state='attached', timeout=4000)
    tap('eyes')
    for width, height, room in [(390,844,'kitchen'), (768,1024,'bed'), (1024,768,'bath'),
                                (568,320,'lounge'), (320,568,'kitchen')]:
        page.set_viewport_size(dict(width=width, height=height))
        page.locator('button[data-room='+room+']').tap()
        page.wait_for_selector('body.eyes.inside[data-room='+room+']', state='attached')
        tap('eyes')
        tap('eyes')
    tap('leave')
    page.wait_for_selector('body.eyes:not(.inside)', state='attached')
    tap('eyes')
    assert not errors, errors
    print('Touch movement, cottage entry, animal selection, furniture and four rooms passed.')
    browser.close()
