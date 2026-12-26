"""Exercise actual game actions with media and Web Audio output in Chromium."""
import shutil
import sys
from playwright.sync_api import sync_playwright

base = (sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:3187/') + 'games/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
                                 args=['--enable-unsafe-swiftshader'])
    for apple in (False, True):
        page = browser.new_page(has_touch=True, is_mobile=True, service_workers='block',
                                viewport=dict(width=390, height=844), reduced_motion='reduce')
        errors = []
        page.on('pageerror',lambda e: errors.append(str(e)))
        if apple:
            page.add_init_script("""
              Object.defineProperty(navigator,'platform',{value:'MacIntel'});
              Object.defineProperty(navigator,'maxTouchPoints',{value:5});
            """)
        page.add_init_script("""
          window.played = [];
          const play = HTMLMediaElement.prototype.play;
          HTMLMediaElement.prototype.play = function(){
            this.onplaying = () => played.push('media:'+this.src.split('/').pop());
            return play.call(this);
          };
          const names = new WeakMap(), read = Response.prototype.arrayBuffer;
          Response.prototype.arrayBuffer = async function(){
            const bytes=await read.call(this);
            names.set(bytes,this.url.split('/').pop());
            return bytes;
          };
          const decode = BaseAudioContext.prototype.decodeAudioData;
          BaseAudioContext.prototype.decodeAudioData = async function(bytes) {
            const data = await decode.call(this,bytes);
            names.set(data,names.get(bytes));
            return data;
          };
          const start = AudioBufferSourceNode.prototype.start;
          AudioBufferSourceNode.prototype.start = function() {
            if (this.context.state==='running' && this.buffer.getChannelData(0).some(x=>Math.abs(x)>.025))
              played.push('web:'+names.get(this.buffer));
            return start.call(this);
          };
          for(const key of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])
            WebGL2RenderingContext.prototype[key]=()=>{};
        """)
        page.set_default_timeout(12000)
        def heard(name):
            clip = ('media:' if apple else 'web:') + name + '.mp3'
            page.wait_for_function('name=>played.includes(name)',arg=clip)
            print(clip, 'OK')

        page.goto(base+'tank-arena/')
        page.locator('#demo-shot').tap()
        heard('shot')
        page.evaluate('played.length=0')
        page.locator('#start').tap()
        heard('shot')

        page.goto(base+'candy-tail-3d/')
        # The first puzzle starts at cell 22 with a matching endpoint two cells up.
        page.locator('#board').focus()
        for key in ('Enter','ArrowUp','ArrowUp','Enter'):
            page.keyboard.press(key)
        heard('pick')
        heard('clear')

        # Fix only the random puzzle so two moves place the log on its goal.
        page.route('**/animal-push/generator.mjs*',lambda r:r.fulfill(
            content_type='text/javascript',
            body="""export function createPuzzle(){return {
              map:['.....','.....','p.bG.','.....','.....'],pushes:1}}"""))
        page.goto(base+'animal-push/')
        page.keyboard.press('ArrowRight')
        heard('paw')
        page.keyboard.press('ArrowRight')
        heard('place')
        heard('clear')
        heard('chime')

        page.goto(base+'garden-snake/')
        page.locator('#play').tap()
        # Move three steps right, then swipe up to reach the first fruit.
        page.wait_for_timeout(1330)
        rect = page.locator('#board').bounding_box()
        x, y = rect['x']+rect['width']/2, rect['y']+rect['height']/2
        page.mouse.move(x,y)
        page.mouse.down()
        page.mouse.move(x,y-60)
        page.mouse.up()
        heard('crunch')
        assert page.locator('#score').inner_text() == '1'
        assert not errors, errors
        page.close()
    browser.close()
