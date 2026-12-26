"""Discover all Arcade cards and verify mute survives a reload in each game."""
import shutil
import sys
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:3060/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
                                 args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(has_touch=True, is_mobile=True, service_workers='block',
                            viewport=dict(width=390, height=844))
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(16000)
    page.add_init_script("""for(const key of ['drawElements','drawArrays',
        'drawElementsInstanced','drawArraysInstanced']) WebGL2RenderingContext.prototype[key]=()=>{}""")
    page.goto(base)
    games = page.locator('a.card').evaluate_all('cards=>cards.map(c=>c.href)')
    assert len(games) >= 7
    for url in games + [base + 'games/prism-drop/classic.html']:
        page.goto(url)
        island = '/wonder-island/' in url
        prism = '/prism-drop/' in url
        def toggle(muted):
            if prism:
                page.locator('#menu').tap()
                page.get_by_text('🔇 静音' if muted else '🔊 音效', exact=True).tap()
            else:
                selector = '#mute' if island else '#sound'
                pressed = muted if island else not muted
                page.locator(f'{selector}[aria-pressed={str(pressed).lower()}]').tap()
        toggle(False)
        page.reload()
        toggle(True)
        print(url, 'mute, reload, enable OK')
    assert not errors, errors
    browser.close()
