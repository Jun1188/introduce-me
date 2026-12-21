import json, os, re
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

OUT = Path('test-results')
OUT.mkdir(exist_ok=True)
URL = os.environ.get('BASE_URL', 'http://127.0.0.1:8000')
results = []

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'))
    for width in [1440, 768, 390, 320]:
        context = browser.new_context(
            viewport={'width': width, 'height': 900},
            device_scale_factor=1,
            has_touch=width < 500,
        )
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(URL)
        expect(page.locator('h1')).to_be_visible()
        def fits():
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
            for label in page.locator('.star:visible span').all():
                box = label.bounding_box()
                assert box and box['x'] >= 0 and box['x']+box['width'] <= width+1

        def enter(key):
            link = page.locator('.star:visible[href="#'+key+'"]')
            if width < 500:
                link.tap()
            else:
                link.click()
            expect(page.locator('#'+key)).to_be_visible()
            page.wait_for_timeout(950)
            fits()

        expect(page.locator('.star:visible')).to_have_count(1)
        fits()
        enter('atlas')
        expect(page.locator('.star:visible')).to_have_count(3)
        page.screenshot(path=str(OUT / f'atlas-{width}.png'))
        preview = page.locator('#peek-atlas')
        expect(preview.locator('a')).to_have_count(6)
        preview.locator('a[href="#chaos-tank-arena"]').click()
        expect(page.locator('#chaos-tank-arena')).to_be_visible()
        expect(page.locator('#chaos-tank-arena .role')).to_contain_text('120Hz')
        angle = page.locator('#chaos-tank-arena input')
        angle.press('ArrowRight')
        expect(page.locator('#chaos-tank-arena output')).to_contain_text('37°')
        page.keyboard.press('Escape')
        expect(page.locator('#atlas')).to_be_visible()
        page.wait_for_timeout(950)
        if width >= 500:
            page.locator('#atlas .star[href="#lead"]').hover()
            expect(preview.locator('a[href="#community"]')).to_be_visible()
            page.mouse.move(4,4)
            expect(preview.locator('a')).to_have_count(2)
        page.locator('#atlas .star[href="#about"]').focus()
        page.keyboard.press('ArrowRight')
        expect(preview.locator('a').first).to_be_focused()
        page.keyboard.press('ArrowLeft')
        expect(page.locator('#atlas .star[href="#about"]')).to_be_focused()
        enter('work')
        enter('games')
        enter('chaos-tank-arena')
        page.keyboard.press('Escape')
        expect(page.locator('#games')).to_be_visible()
        page.locator('#back').click()
        expect(page.locator('#work')).to_be_visible()
        enter('tools')
        enter('hub')
        page.locator('#hub .choices button').last.click()
        expect(page.locator('#hub output')).to_contain_text('프레임 간격')
        page.go_back()
        expect(page.locator('#tools')).to_be_visible()
        page.locator('.brand').click()
        expect(page.locator('#home')).to_be_visible()
        enter('atlas')
        enter('lead')
        enter('community')
        expect(page.locator('dd')).to_have_count(3)
        page.locator('#community dl button').last.click()
        expect(page.locator('#community output')).to_contain_text('졸업생')
        page.locator('.fast-about').click()
        expect(page.locator('#about')).to_be_visible()
        ai = page.locator('[aria-controls="experience-ai"]')
        panel = page.locator('#experience-ai')
        if width >= 500:
            ai.hover()
            expect(panel).to_be_visible()
            expect(panel.locator('.evidence')).to_be_hidden()
            ai.click()
        else:
            ai.tap()
        expect(panel.locator('.evidence')).to_be_visible()
        fits()
        page.screenshot(path=str(OUT / f'profile-{width}.png'),full_page=True)
        panel.locator('a[href="#queue"]').click()
        expect(page.locator('#queue')).to_be_visible()
        page.locator('#back').click()
        expect(panel.locator('.evidence')).to_be_visible()
        page.keyboard.press('Escape')
        expect(ai).to_be_focused()
        page.keyboard.press('ArrowRight')
        expect(page.locator('#experience-events')).to_be_visible()
        page.keyboard.press('Enter')
        expect(page.locator('#experience-events .evidence')).to_be_visible()
        page.locator('#experience-events a[href="#events"]').click()
        expect(page.locator('#events')).to_be_visible()
        page.go_back()
        expect(page.locator('#experience-events .evidence')).to_be_visible()
        page.locator('.profile-links a[href="#activity"]').click()
        expect(page.locator('#activity')).to_be_visible()
        years = page.locator('.year-picks button')
        years.last.click()
        expect(page.locator('#totals p')).to_contain_text(years.last.inner_text())
        years.first.click()
        expect(page.locator('#totals')).to_contain_text('회 기여')
        month = page.locator('#totals .chart button').first
        month.click()
        expect(page.locator('#totals output')).to_have_text(month.get_attribute('aria-label'))
        page.locator('#activity-details > summary').click()
        page.locator('.activity-years summary').first.click()
        fits()
        page.screenshot(path=str(OUT / f'activity-{width}.png'),full_page=True)
        page.locator('#motion').click()
        expect(page.locator('body')).to_have_class(re.compile('motion-off'))
        assert not errors, errors
        results.append({'width':width,'errors':errors})
        context.close()

    context = browser.new_context(java_script_enabled=False,viewport={'width':360,'height':800})
    page = context.new_page()
    page.goto(URL)
    for key in ['games','tools','community','record','activity','contact']:
        expect(page.locator('#'+key)).to_be_visible()
    page.locator('#activity-details > summary').click()
    page.locator('.activity-years summary').first.click()
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    context.close()

    # Prefers-reduced-motion honors motion-off.
    context = browser.new_context(reduced_motion='reduce')
    page = context.new_page()
    page.goto(URL)
    expect(page.locator('body')).to_have_class(re.compile(r'\bmotion-off\b'))
    assert page.locator('html').evaluate('(e)=>getComputedStyle(e).scrollBehavior') == 'auto'
    page.keyboard.press('Tab')
    expect(page.locator('.skip')).to_be_focused()
    context.close()
    browser.close()

(OUT / 'results.json').write_text(json.dumps(results, indent=2))
print('All viewport, navigation, star map, disclosure, motion and no-JavaScript checks passed.')
