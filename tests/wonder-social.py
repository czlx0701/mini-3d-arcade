"""Check unprompted visits, invitation replay and island-only reset."""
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
    def state():
        return page.evaluate("JSON.parse(localStorage['wonder-stroll-v1'])")

    before=state()
    page.evaluate("localStorage.setItem('other-game-test', 'kept')")
    invitation=page.locator('#invitation')
    page.wait_for_function("!document.querySelector('#invitation').hidden")
    print(invitation.get_attribute('aria-label'),errors)
    assert invitation.inner_text()=='⚽'
    page.wait_for_function("document.querySelector('#invitation').classList.contains('replay')")
    assert state()['items'][1]['memory']['friends']['rabbit']==1
    assert state()['items'][1]['x']>before['items'][1]['x']
    assert state()['items'][0]['x']==before['items'][0]['x']
    invitation.tap()
    assert invitation.is_hidden()
    page.wait_for_function("document.querySelector('#invitation').ariaLabel?.includes('梳毛') && !document.querySelector('#invitation').hidden")
    print('Autonomous approach, ball exchange, replay and grooming OK')

    def reset():
        page.locator('#map').tap()
        page.locator('#resetIsland').tap()
        assert page.locator('#restore').is_visible()

    page.locator('#weather').tap()
    page.set_viewport_size(dict(width=320,height=568))
    reset()
    page.locator('#keepIsland').tap()
    assert state()['mode']=='snow'
    assert state()['items'][1]['memory']['friends']['rabbit']>=1
    page.set_viewport_size(dict(width=568,height=320))
    reset()
    with page.expect_navigation():
        page.locator('#confirmReset').tap()
    page.wait_for_function("localStorage['wonder-stroll-v1']")
    assert state()==before,(state()['items'][:2],errors)
    assert page.evaluate("localStorage['other-game-test']")=='kept'
    assert not errors,errors
    print('Reset cancel, full initial state and other game saves OK')
    browser.close()
