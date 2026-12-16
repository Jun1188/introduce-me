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
        assert page.locator('.hero-identity').inner_text().startswith('게임 개발자 · 컨텐츠 크리에이터')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        expect(page.locator('.chapter-details')).to_have_count(7)
        assert page.locator('.chapter-details[open]').count() == 0
        expect(page.locator('.disciplines a')).to_have_count(7)
        expect(page.locator('.route:visible line.chart-edge')).to_have_count(7)
        assert page.locator('.disciplines a, #name').evaluate_all('''items => items.every(el => {
          const r = el.getBoundingClientRect();
          return r.left >= -1 && r.right <= innerWidth + 1 && r.width > 0;
        })''')

        # Clicking each constellation star morphs into #focus-stage cleanly with no horizontal overflow.
        for link in page.locator('.disciplines a').all():
            target_id = link.get_attribute('href').lstrip('#')
            link.click()
            expect(page.locator('body')).to_have_class(re.compile(r'\bis-focused\b'))
            expect(page.locator('#focus-stage')).to_be_visible()
            expect(page.locator('#focus-stage')).to_have_attribute('data-concept', target_id)
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')

        # Check mentoring titles inside focused creating chapter
        page.locator('.disciplines a[href="#creating"]').click()
        expected_titles = ['개발 개념을 설명하는 컨텐츠', 'AI 도구를 활용하는 방법', '지식이 만나는 프로그램과 기록']
        assert [' '.join(t.split()) for t in page.locator('#focus-body .creator-grid h3').all_inner_texts()] == expected_titles
        page.screenshot(path=str(OUT / f'creating-{width}.png'))

        # Check project filters inside focused work chapter (4 games + 2 tools = 6)
        page.locator('.disciplines a[href="#work"]').click()
        for category, count in [('game', 4), ('tool', 2), ('all', 6)]:
            page.locator(f'#focus-body [data-filter="{category}"]').click()
            expect(page.locator('#focus-body [data-kind]:visible')).to_have_count(count)
            expect(page.locator(f'#focus-body [data-filter="{category}"]')).to_have_attribute('aria-pressed', 'true')

        # Disclosure repetition inside CoreDawn stays stable with keyboard.
        detail = page.locator('#focus-body .project-main details')
        summary = detail.locator('summary')
        summary.focus()
        page.keyboard.press('Enter')
        expect(detail).to_have_attribute('open', '')
        page.keyboard.press('Enter')
        expect(detail).not_to_have_attribute('open', '')

        # Exit focus back to overview sky
        page.locator('#focus-reset').click()
        expect(page.locator('#focus-stage')).to_be_hidden()
        expect(page.locator('#knowledge')).to_be_visible()

        # Category query still filters properly in overview
        page.goto(URL + '/?category=tool#work')
        expect(page.locator('[data-kind]:visible')).to_have_count(2)
        page.locator('[data-filter="all"]').click()

        # Settings popover toggles motion-off cleanly
        page.locator('#settings-toggle').click()
        page.locator('#motion').click()
        expect(page.locator('body')).to_have_class(re.compile(r'\bmotion-off\b'))
        assert page.locator('html').evaluate('(e)=>getComputedStyle(e).scrollBehavior') == 'auto'
        page.locator('#motion').click()
        expect(page.locator('body')).not_to_have_class(re.compile(r'\bmotion-off\b'))

        page.screenshot(path=str(OUT / f'full-{width}.png'), full_page=True)
        page.locator('#home').scroll_into_view_if_needed()
        page.screenshot(path=str(OUT / f'hero-{width}.png'))
        page.locator('#knowledge').scroll_into_view_if_needed()
        page.screenshot(path=str(OUT / f'knowledge-{width}.png'))
        assert not errors, errors
        results.append({'width': width, 'status': 'passed'})
        context.close()

    # Local contribution snapshot needs no external chart service.
    context = browser.new_context(viewport={'width': 390, 'height': 844})
    context.route('https://**', lambda route: route.abort())
    page = context.new_page()
    page.goto(URL)
    expect(page.locator('.activity-month')).to_have_count(3)
    expect(page.locator('#activity a.text-link')).to_have_attribute('href', 'https://github.com/Jun1188')
    expect(page.locator('.activity-years details')).to_have_count(2)
    page.locator('#activity-details > summary').click()
    page.locator('.activity-years summary').first.click()
    expect(page.locator('.activity-years details').first).to_have_attribute('open', '')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    context.close()

    # No-JS fallback still exposes all 6 projects and chapters cleanly.
    context = browser.new_context(java_script_enabled=False, viewport={'width': 390, 'height': 844})
    page = context.new_page()
    page.goto(URL)
    page.locator('#work-details > summary').click()
    expect(page.locator('[data-kind]:visible')).to_have_count(6)
    expect(page.locator('#knowledge h2')).to_be_visible()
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
print('All viewport, navigation, filter, disclosure, motion and no-JavaScript checks passed.')
