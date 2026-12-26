"""Run with Playwright/Chromium and a local static server on port 3187."""
import shutil
import sys
from playwright.sync_api import sync_playwright

base = (sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:3187/') + 'games/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
                                 args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(has_touch=True, is_mobile=True, service_workers='block',
                            viewport=dict(width=390, height=844), reduced_motion='reduce')
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(14000)
    # Exercise Apple media routing and real MP3 decoding, without GPU rasterization.
    page.add_init_script("""
      Object.defineProperty(navigator,'platform',{value:'MacIntel'});
      Object.defineProperty(navigator,'maxTouchPoints',{value:5});
      window.played = [];
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function(){
        this.onplaying = () => played.push(this.src.split('/').pop());
        return play.call(this);
      };
      for(const key of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])
        WebGL2RenderingContext.prototype[key]=()=>{};
    """)
    page.goto(base+'prism-drop/')
    session = page.context.new_cdp_session(page)
    def move_piece(slot, x, y):
        piece = page.locator('#rack button').nth(slot).bounding_box()
        rect = page.locator('#grid').bounding_box()
        cell = rect['width']/8
        px, py = piece['x']+piece['width']/2, piece['y']+piece['height']/2
        tx, ty = rect['x']+cell*x, rect['y']+cell*y
        ty += min(max(34,cell*1.18), (page.viewport_size['height']-ty)*.65/1.65)
        for i in range(6):
            session.send('Input.dispatchTouchEvent', {
                'type': 'touchMove' if i else 'touchStart',
                'touchPoints': [{'x':px+(tx-px)*i/5, 'y':py+(ty-py)*i/5}]})
        session.send('Input.dispatchTouchEvent', {'type':'touchEnd', 'touchPoints':[]})
        page.wait_for_timeout(350)
    for axis in ('row','column'):
        page.wait_for_selector('#rack button')
        move_piece(1, 3.5, 6.5)
        assert page.evaluate("JSON.parse(localStorage['prism-free-v1']).game.lines === 1")
        page.wait_for_function("played.includes('clear.mp3')")
        print(axis, 'clear OK')
        if axis == 'row':
            page.evaluate("""()=>{
              const s=JSON.parse(localStorage['prism-free-v1']);
              s.game=s.undo;
              s.game.board=Array.from({length:64},(_,k)=>k%8===3 && k<56?1:0);
              s.game.board[6*8+3]=0;
              s.game.board[7*8+3]=1;
              localStorage['prism-free-v1']=JSON.stringify(s);
            }""")
            page.reload()
    page.goto(base+'prism-drop/classic.html')
    page.wait_for_selector('#drop')
    state = page.evaluate("JSON.parse(localStorage['prism-drop-v1']).game")
    dx = state['plan'][state['index']]['x'] - state['p']['x']
    if dx:
        rect = page.locator('canvas').bounding_box()
        for i in range(11):
            x = rect['x'] + rect['width'] * ((.07 if dx > 0 else .93) + dx*i/60)
            session.send('Input.dispatchTouchEvent', {
                'type':'touchMove' if i else 'touchStart',
                'touchPoints':[{'x':x, 'y':rect['y']+80}]})
        session.send('Input.dispatchTouchEvent', {'type':'touchEnd', 'touchPoints':[]})
    page.wait_for_timeout(350)
    assert page.evaluate("JSON.parse(localStorage['prism-drop-v1']).game.p.x") == state['plan'][state['index']]['x']
    page.locator('#drop').tap()
    page.wait_for_function("played.includes('clear.mp3')")
    print('classic clear OK')
    page.goto(base+'creature-sort/')
    for animal in ('bird','frog','crab'):
        page.locator('#themes [data-theme='+animal+']').tap()
        for _ in range(9):
            page.locator('#hint').tap()
            page.locator('.hint.to').tap()
            page.wait_for_timeout(220)
            sounds = page.evaluate('played')
            if any(animal in s and 'leave' in s for s in sounds):
                break
        assert any(animal in s and 'move' in s for s in sounds), sounds
        assert any(animal in s and 'leave' in s for s in sounds), sounds
        print(animal, 'move and departure OK')
    for game in ('garden-snake', 'tank-arena', 'animal-push', 'candy-tail-3d'):
        page.goto(base + game + '/')
        page.locator('#sound[aria-pressed=true]').tap()
        page.locator('#sound[aria-pressed=false]').tap()
        page.wait_for_function("played.includes('pick.mp3')")
        for w,h in ((320,568),(568,320),(390,844),(844,390)):
            page.set_viewport_size(dict(width=w, height=h))
            page.wait_for_timeout(150)
            assert page.evaluate("""()=>[...document.querySelectorAll('header button,header a')]
              .every(e=>{const r=e.getBoundingClientRect()
                return r.x>=0 && r.y>=0 && r.right<=innerWidth+1 && r.bottom<=innerHeight+1})"""), (game,w)
        print(game, 'switch OK')
    assert not errors, errors
    browser.close()
