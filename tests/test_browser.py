import json, os, re
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

OUT = Path('test-results')
OUT.mkdir(exist_ok=True)
URL = os.environ.get('BASE_URL', 'http://127.0.0.1:8000')
results = []

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'))
    for width,height in [(1440,900),(768,1024),(430,932),(390,844),(320,568)]:
        context = browser.new_context(
            viewport={'width': width, 'height': height},
            device_scale_factor=1,
            has_touch=width < 500,
        )
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(URL)
        wheel = page.locator('.sky-wheel')
        copy = page.locator('.reading-light:not(.fading-copy)')
        def check_stage(count):
            expect(wheel.locator('a[href]')).to_have_count(count)
            expect(copy.locator('p')).to_have_count(1)
            if count == 0:
                expect(wheel.locator('.story-image')).to_be_visible()
            if count != 1:
                expect(copy.locator('.insight')).to_be_visible()
            if count > 1:
                is_first = page.url.endswith('#atlas')
                assert wheel.get_attribute('data-distribution') == ('radial' if is_first else 'arc'), (width,page.url)
                assert float(wheel.locator('.orbit-rings').evaluate('(e)=>getComputedStyle(e).opacity')) > 0
                if not is_first:
                    route=page.url.split('#')[-1]
                    expected_direction={'work':'up','lead':'down-left','programs':'down-left','ai':'down-right','collab':'down-right','record':'down-right'}[route]
                    assert wheel.get_attribute('data-direction') == expected_direction, (width,route)
                    assert wheel.evaluate('''(w,direction)=>{
                        const box=w.querySelector('.focus-star').getBoundingClientRect();
                        const cx=box.x+box.width/2,cy=box.y+box.height/2;
                        return [...w.querySelectorAll('a[href]')].every(n=>{
                            const b=n.getBoundingClientRect(),dx=b.x+b.width/2-cx,dy=b.y+b.height/2-cy;
                            return direction==='up'?dy<0:direction==='down-left'?dx<0&&dy>0:dx>0&&dy>0;
                        });
                    }''',expected_direction), (width,page.url,expected_direction)
                assert wheel.locator('.story-image').count() == 0
                assert len(copy.locator('p').inner_text())<=65, (width,page.url)
                if count >= 4 or width<=820:
                    overlap = wheel.locator('a[href]').evaluate_all('''nodes => nodes.some((a,i)=>nodes.slice(i+1).some(b=>{const x=a.getBoundingClientRect(),y=b.getBoundingClientRect();return Math.min(x.right,y.right)-Math.max(x.left,y.left)>3&&Math.min(x.bottom,y.bottom)-Math.max(x.top,y.top)>3}))''')
                    assert not overlap, (width,page.url)
                    if width<=820 or count>=5:
                        labels = wheel.locator('a[href] span').evaluate_all('''nodes => nodes.map(n=>{const r=n.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,text:n.textContent}})''')
                        for i,a in enumerate(labels):
                            assert 0<=a['left'] and a['right']<=width+1, (width,page.url,a)
                            assert not any(min(a['right'],b['right'])-max(a['left'],b['left'])>2 and min(a['bottom'],b['bottom'])-max(a['top'],b['top'])>2 for b in labels[i+1:]), (width,page.url,labels)
                        assert wheel.locator('a[href]').evaluate_all('(nodes)=>nodes.every(n=>n.getBoundingClientRect().width>=44)'), (width,page.url)
                # Compare rendered centers and the complete bright arc, not only its endpoints.
                error = wheel.evaluate('''wheel => {
                    const center = node => {
                        const box = node.getBoundingClientRect();
                        return [box.left + box.width / 2, box.top + box.height / 2];
                    };
                    const [x, y] = center(wheel.querySelector('.focus-star'));
                    const arc = wheel.querySelector('.orbit-path');
                    const track = wheel.querySelector('.orbit-track');
                    const radius = track.getBoundingClientRect().width / 2;
                    const points = [...wheel.querySelectorAll('a[href]')].map(center);
                    for (let i = 0; i <= 32; i++) {
                        const p = arc.getPointAtLength(arc.getTotalLength() * i / 32);
                        const screen = p.matrixTransform(arc.getScreenCTM());
                        points.push([screen.x, screen.y]);
                    }
                    return Math.max(...points.map(([a,b]) => Math.abs(Math.hypot(a-x,b-y) - radius)));
                }''')
                assert error < 1, (width, page.url, error)
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
            assert page.locator('.reading-light:not(.fading-copy) :is(a,button):visible').count() <= 3
        def enter(key,count):
            link = wheel.locator('a[href="#'+key+'"]')
            if width<500:
                link.tap()
            else:
                link.click()
            page.wait_for_timeout(1100)
            check_stage(count)
        check_stage(1)
        expect(wheel.get_by_role('link',name='프로젝트와 활동 보기')).to_be_visible()
        assert wheel.locator('.focus-star').evaluate('(e)=>getComputedStyle(e).backgroundImage') == 'none'
        assert wheel.locator('.orbit-rings').evaluate('(e)=>getComputedStyle(e).opacity') == '0'
        # Touch or click elsewhere in the visual field produces a visible canvas ripple.
        def lit_pixels():
            return page.locator('canvas').evaluate('''c=>{
                const d=c.getContext('2d').getImageData(0,0,150,240).data;
                let light=0;for(let i=3;i<d.length;i+=4)if(d[i]>35)light++;
                return light;
            }''')
        before=lit_pixels()
        if width<500: page.touchscreen.tap(30,120)
        else: page.mouse.click(30,120)
        page.wait_for_timeout(145)
        assert lit_pixels()>before+30, (width,'ripple not visible')
        expect(copy.locator('h1')).to_have_text('변준영')
        expect(copy.locator('a[href="#profile"]')).to_be_visible()
        expect(copy.locator('a[href="https://github.com/Jun1188"]')).to_be_visible()
        page.screenshot(path=str(OUT / f'profile-{width}.png'),full_page=True)
        enter('atlas',3)
        expect(copy.locator('h1')).to_have_text('경험')
        assert wheel.get_attribute('data-root')=='true'
        distances=wheel.locator('a[href]').evaluate_all('''nodes=>{const p=nodes.map(n=>{const r=n.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]});return [0,1,2].map(i=>Math.hypot(p[i][0]-p[(i+1)%3][0],p[i][1]-p[(i+1)%3][1]))}''')
        assert max(distances)-min(distances)<1, (width,distances)
        page.screenshot(path=str(OUT / f'atlas-{width}.png'),full_page=True)
        wheel.locator('a[href="#lead"]').focus()
        expect(copy.locator('h1')).to_have_text('기획·협업 능력')
        expect(copy).to_contain_text('IDIOTS')
        enter('lead',3)
        expect(copy).to_contain_text('IDIOTS')
        expect(copy).to_contain_text('멘토링')
        assert 'ID CUP' not in copy.locator('p').inner_text()
        enter('programs',2)
        expect(copy).to_contain_text('ID CUP')
        wheel.locator('a[href="#cup"]').focus()
        expect(copy).to_contain_text('2K')
        expect(copy).to_contain_text('중력미로')
        enter('cup',0)
        expect(copy.locator('.insight .featured')).to_contain_text('총괄 PD')
        expect(wheel.locator('.story-image[data-key=cup] .hot')).to_have_count(1)
        expect(wheel.locator('.story-image[data-key=cup] rect.hot + text')).to_have_text('블루 아카이브')
        page.keyboard.press('Escape')
        enter('conference',0)
        expect(copy).to_contain_text('온라인 컨퍼런스')
        expect(copy).to_contain_text('중력미로')
        expect(copy).to_contain_text('넥슨')
        page.keyboard.press('Escape')
        expect(wheel.locator('a[href="#cup"]')).to_be_visible()
        page.keyboard.press('Escape')
        enter('creating',0)
        for subject in ['선형대수학','이산수학','대학수학']:
            expect(copy).to_contain_text(subject)
        expect(copy.get_by_text('시연 보기')).to_have_count(0)
        page.keyboard.press('Escape')
        wheel.locator('a[href="#community"]').focus()
        expect(copy).to_contain_text('게임 개발 동아리')
        expect(copy).to_contain_text('80명')
        expect(copy).to_contain_text('30명')
        enter('community',0)
        expect(wheel.locator('.community-growth .growth-label')).to_have_text(['약 30명','약 80명'])
        expect(wheel.locator('.community-growth .growth-bar')).to_have_count(2)
        assert 'ID CUP' not in copy.inner_text() and 'ID_con' not in copy.inner_text()
        copy.get_by_role('link',name='행사 운영').click()
        expect(copy).to_contain_text('네오플·NC')
        expect(copy).to_contain_text('PlayX4')
        page.keyboard.press('Escape')
        expect(copy.locator('h1')).to_have_text('동아리 운영')
        page.keyboard.press('Escape')
        expect(wheel.locator('a[href="#community"]')).to_be_visible()
        page.keyboard.press('Escape')
        expect(wheel.locator('a[href="#work"]')).to_be_visible()
        enter('work',4)
        expect(copy.locator('h1')).to_have_text('게임 개발')
        assert set(wheel.locator('a[href]').evaluate_all('(nodes)=>nodes.map(n=>n.getAttribute("href"))')) == {'#coredawn','#chaos-tank-arena','#yutochess','#cafe'}
        assert wheel.locator('a[href="#action"]').count() == 0
        expect(wheel.locator('a[href="#hub"]')).to_have_count(0)
        enter('chaos-tank-arena',0)
        expect(copy.locator('a[href="https://github.com/Jun1188/Chaos_Tank_Arena_OpenGL"]')).to_be_visible()
        expect(copy).to_contain_text('120Hz')
        expect(copy.get_by_role('button',name='시연 보기')).to_have_count(0)
        expect(copy.locator('a[href="projects/chaos-tank-arena.html"]')).to_be_visible()
        expect(page.locator('.orbit-demo')).to_be_hidden()
        page.keyboard.press('Escape')
        expect(wheel.locator('a[href="#coredawn"]')).to_be_visible()
        expect(wheel.locator('a[href="#yutochess"]')).to_be_visible()
        enter('yutochess',0)
        expect(copy.locator('a[href="https://github.com/Jun1188/2DGP26_TermProj-Yutochess"]')).to_be_visible()
        expect(copy).to_contain_text('행동 트리')
        expect(copy).to_contain_text('적 배치')
        expect(copy.get_by_role('button',name='시연 보기')).to_have_count(0)
        expect(page.locator('.orbit-demo')).to_be_hidden()
        page.keyboard.press('Escape')
        enter('coredawn',0)
        expect(copy.get_by_role('button',name='시연 보기')).to_have_count(0)
        expect(copy.locator('a[href="https://github.com/Jun1188/CoreDawn"]')).to_be_visible()
        expect(copy.locator('a[href="projects/coredawn.html"]')).to_be_visible()
        expect(page.locator('.orbit-demo')).to_be_hidden()
        page.locator('.brand').click()
        expect(copy.locator('h1')).to_have_text('변준영')
        enter('atlas',3)
        enter('work',4)
        enter('cafe',0)
        expect(copy.locator('a[href="https://github.com/Jun1188/ai-hack-gameJam"]')).to_be_visible()
        expect(copy.locator('a[href="projects/cafe.html"]')).to_be_visible()
        expect(copy).to_contain_text('음료를 만드는 게임')
        copy.get_by_text('수정 전후 비교').click()
        expect(page.locator('.orbit-demo output')).to_contain_text('커피가 들어가요')
        page.locator('.orbit-demo .choices button').last.click()
        expect(page.locator('.orbit-demo output')).to_contain_text('살짝 달아요')
        page.keyboard.press('Escape')
        page.keyboard.press('Escape')
        page.locator('.brand').click()
        enter('atlas',3)
        enter('ai',2)
        expect(wheel.locator('a[href="#cafe"]')).to_have_count(0)
        expect(wheel.locator('a[href="#tech"]')).to_have_count(0)
        expect(wheel.locator('a[href="#collab"]')).to_have_count(0)
        assert wheel.locator('a[href]').evaluate_all('(nodes)=>nodes.map(n=>n.getAttribute("href"))') == ['#collaboration-case','#hub']
        enter('collaboration-case',0)
        visual=wheel.locator('.workflow-visual')
        expect(visual.get_by_role('img')).to_be_visible()
        expect(visual.locator('.work-step .work-title')).to_have_text(['교차 검토','개발 로그','작업 인계'])
        expect(visual.locator('.work-signal')).to_have_count(2)
        expect(visual.locator('.work-step .work-detail')).to_have_text(['코드 오류 발견','원인 확인','오류 발생 상황','해결 방법 기록','다음 AI가','바로 개발 재개'])
        expect(visual.locator('figcaption')).to_contain_text('같은 오류를 다시 조사하지 않고')
        assert visual.locator('.work-step').evaluate_all('steps=>steps.every(step=>{const frame=step.querySelector(\'.work-frame\').getBBox();return Array.from(step.querySelectorAll(\'.work-title,.work-detail\')).every(label=>{const b=label.getBBox();return b.x>=frame.x&&b.x+b.width<=frame.x+frame.width&&b.y>=frame.y&&b.y+b.height<=frame.y+frame.height})})'),width
        assert visual.locator('.work-step .work-frame').first.evaluate('(e)=>getComputedStyle(e).animationName')=='workflow-focus'
        expect(copy.locator('p')).to_have_text('여러 AI가 코드를 교차 검토해 오류를 찾고, 발생 상황과 해결 방법을 개발 로그에 남겨 다음 AI가 같은 문제를 다시 조사하지 않고 작업을 이어가도록 했습니다.')
        for label,target in [('교차 검토','projects/cafe.html#ai-dialogue'),('개발 로그','projects/chaos-tank-arena.html#jump-wall-case'),('작업 인계','projects/yutochess.html#handoff-case')]:
            expect(copy.locator('a[href="'+target+'"]')).to_contain_text(label)
        page.keyboard.press('Escape')
        expect(wheel.locator('a[href="#collaboration-case"]')).to_be_visible()
        enter('hub',0)
        expect(copy.locator('a[href="https://github.com/Jun1188/ai-hub-public"]')).to_be_visible()
        visual=wheel.locator('.hub-visual')
        expect(visual.get_by_role('img')).to_be_visible()
        expect(visual.locator('.hub-row .work-title')).to_have_text(['공유 기록','작업 큐','디버깅'])
        expect(visual.locator('.work-signal')).to_have_count(4)
        assert visual.locator('.work-signal').first.evaluate('(e)=>getComputedStyle(e).animationName')=='workflow-travel'
        expect(copy).to_contain_text('Windows')
        expect(copy).to_contain_text('작업 인계')
        copy.get_by_text('디버깅 예시').click()
        page.locator('.orbit-demo .choices button').last.click()
        expect(page.locator('.orbit-demo output')).to_contain_text('프레임 간격')
        page.keyboard.press('Escape')
        page.keyboard.press('Escape')
        expect(copy.locator('h1')).to_have_text('AI 활용')
        page.wait_for_timeout(1100)
        check_stage(2)
        for alias in ['review','devlog','handoff']:
            page.goto(URL.rstrip('/')+'/#'+alias)
            expect(copy.locator('h1')).to_have_text('로그 기반 협업')
            expect(copy.locator('a[href="projects/cafe.html#ai-dialogue"]')).to_be_visible()
        page.goto(URL.rstrip('/')+'/#record')
        page.wait_for_timeout(1100)
        check_stage(3)
        page.goto(URL.rstrip('/')+'/#activity')
        expect(copy).to_contain_text('회 기여')
        check_stage(0)
        page.locator('#motion').click()
        expect(page.locator('body')).to_have_class(re.compile('motion-off'))
        for slug in ['cafe','coredawn','yutochess','ai-hub','chaos-tank-arena']:
            page.goto(URL.rstrip('/')+'/projects/'+slug+'.html')
            expect(page.locator('h1').first).to_be_visible()
            expect(page.get_by_role('heading',name='전체 아키텍처',exact=True)).to_be_visible()
            expect(page.get_by_text('회고', exact=True).first).to_be_visible()
            if slug=='ai-hub':
                overview=page.locator('article#overview')
                expect(overview).to_be_visible()
                expect(overview.locator('.measure-card')).to_have_count(6)
                expect(overview).to_contain_text('−62.4% / −63.8%')
                expect(overview).to_contain_text('자동 적용 보류')
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),width
                cards=overview.locator('.measure-card')
                assert cards.evaluate_all('(els)=>els.every(el=>el.scrollWidth<=el.clientWidth+1)'),width
                cards.first.locator('summary').click()
                expect(cards.first.locator('details')).to_have_attribute('open','')
                cards.first.locator('summary').click()
                if width==390:
                    page.screenshot(path=str(OUT/'hub-summary-mobile.png'),full_page=True,animations='disabled')
                overview.locator('a[href="#supplement"]').click()
                supplement=page.locator('article#supplement')
                expect(supplement).to_be_visible()
                expect(page.locator('.console article:visible')).to_have_count(1)
                expect(supplement.locator('.measure-card')).to_have_count(5)
                expect(supplement.locator('.supplement-release')).to_have_count(0)
                expect(supplement).to_contain_text('−59.43%')
                expect(supplement).to_contain_text('기존 방식 유지')
                expect(supplement.get_by_role('heading',name='로컬 모델 교체와 원복')).to_have_count(0)
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),width
                assert supplement.locator('.measure-card').evaluate_all('(els)=>els.every(el=>el.scrollWidth<=el.clientWidth+1)'),width
                supplement.locator('.measure-card summary').first.click()
                expect(supplement.locator('.measure-card details').first).to_have_attribute('open','')
                if width==390:
                    page.screenshot(path=str(OUT/'hub-supplement-mobile.png'),full_page=True,animations='disabled')
                page.goto(URL.rstrip('/')+'/projects/ai-hub.html#supplement')
                expect(supplement).to_be_visible()
                page.locator('.console nav a[href="#overview"]').click()
                expect(overview).to_be_visible()
                page.get_by_text('공유 메모리',exact=True).first.click()
                expect(page.locator('article.memory')).to_be_visible()
                expect(page.locator('.policy')).to_contain_text('일부만 공개')
                for panel in ['memory','skills','rsi','rea','debug','studio','queue']:
                    page.locator('.console nav a[href="#'+panel+'"]').click()
                    expect(page.locator('.console article:visible')).to_have_count(1)
                    active = page.locator('article#'+panel)
                    expect(active).to_be_visible()
                    if panel in ['rsi','rea','queue']:
                        expect(active.locator('.impact')).to_have_count(1)
                    else:
                        expect(active.locator('.comparison')).to_be_visible()
                        expect(active.locator('.impact')).to_have_count(0)
                    if panel == 'rsi':
                        expect(active.locator('.rsi-work b')).to_have_count(4)
                        active.locator('.gate-example summary').click()
                        gate = active.locator('#sample-count')
                        gate.press('Home')
                        expect(active.locator('#sample-state')).to_contain_text('AI 호출 0회')
                        gate.press('End')
                        expect(active.locator('#sample-state')).to_contain_text('요청 가능')
                        active.locator('.wake-estimate summary').click()
                    if panel in ['rsi','rea','queue']:
                        slider = active.locator('.impact input')
                        slider.press('End')
                        expect(active.locator('.impact output')).to_have_text(slider.get_attribute('max'))
                        expect(active.locator('.delta')).to_have_text({'rsi':'7회 → 10회','rea':'10회 → 1회','queue':'5회 → 1회'}[panel])
            if slug!='chaos-tank-arena':
                lab = page.locator('[data-lab]')
                expect(lab).to_be_visible()
                lab.locator('button').last.click()
                expect(lab.locator('button').last).to_have_attribute('aria-pressed','true')
            if slug=='cafe':
                expect(page.locator('#ai-dialogue .comparison')).to_contain_text('살짝 달아요.')
                expect(page.locator('#ai-dialogue .comparison')).to_contain_text('커피가 들어가요.')
                expect(page.locator('#ai-dialogue .impact')).to_have_count(0)
            if slug=='coredawn':
                page.locator('#pursuers').press('End')
                expect(page.locator('#saving')).to_have_text('200회 → 200회/초')
            if slug=='yutochess':
                expect(page.locator('.credit')).to_contain_text('100%')
                tree=page.locator('#behavior-tree')
                expect(tree.locator('.bt-card')).to_have_count(2)
                expect(tree).to_contain_text('적 이동·배치')
                expect(tree).to_contain_text('40회 탐색')
                assert tree.evaluate('(el)=>el.scrollWidth<=el.clientWidth+1'),width
                assert tree.locator('.bt-card').evaluate_all('(els)=>els.every(el=>el.scrollWidth<=el.clientWidth+1)'),width
        for case,game,anchor,choice,expected in [('enemy','chaos-tank-arena','enemy-ai','경계 + 벽','벽에 가려짐'),('orders','cafe','ai-dialogue','단어만 일치','주제는 맞지만'),('flow','yutochess','input-ai','소지품 열기','보드 입력 차단')]:
            page.goto(URL.rstrip('/')+'/#'+case)
            page.wait_for_url('**/projects/'+game+'.html#'+anchor)
            expect(page.locator('#'+anchor)).to_be_visible()
            page.locator('a[href="'+case+'.html"]').first.click()
            page.get_by_role('button',name=choice,exact=True).click()
            expect(page.locator('.finding')).to_contain_text(expected)
            if case=='orders':
                expect(page.locator('.engineering table').first.locator('tbody tr')).to_have_count(4)
                expect(page.locator('.impact')).to_have_count(0)
            expect(page.locator('header a[href="'+game+'.html#'+anchor+'"]')).to_be_visible()
        assert not errors, errors
        results.append({'width':width,'height':height,'errors':errors})
        context.close()

    # Inspect the in-flight sweep, not just the settled geometry. Every branch
    # has one source, staggered departures, and an exact ring destination.
    context = browser.new_context(viewport={'width':390,'height':844},has_touch=True)
    page = context.new_page()
    page.goto(URL)
    for route,count in [('atlas',3),('work',4),('ai',2),('lead',3),('programs',2),('record',3)]:
        sweep = page.evaluate('''([route,count])=>new Promise(resolve=>{
            addEventListener('hashchange',()=>{
                const wheel=document.querySelector('.sky-wheel');
                const nodes=[...wheel.querySelectorAll('.orbit-plane>a.orbit-choice[href]')];
                const center=wheel.querySelector('.orbit-plane');
                const cx=parseFloat(center.style.getPropertyValue('--cx'));
                const cy=parseFloat(center.style.getPropertyValue('--cy'));
                const radius=Number(wheel.querySelector('.orbit-track').getAttribute('r'));
                const data=nodes.map(node=>{
                    const flight=node.getAnimations().find(a=>a.id==='orbit-sweep');
                    if(!flight)return null;
                    const frames=flight.effect.getKeyframes().map(f=>({
                        x:parseFloat(f.left),y:parseFloat(f.top),offset:f.offset
                    }));
                    const timing=flight.effect.getTiming();
                    // Observe a real intermediate DOM position also, with the
                    // animation paused before restoring its normal playback.
                    flight.pause();
                    flight.currentTime=timing.delay+timing.duration*.28;
                    const actual=parseFloat(getComputedStyle(node).left)/center.clientWidth*100;
                    flight.play();
                    return {frames,delay:timing.delay,duration:timing.duration,actual,
                        x:parseFloat(node.style.left),y:parseFloat(node.style.top)};
                });
                resolve({data,cx,cy,radius,radial:route==='atlas',count:nodes.length});
            },{once:true});
            location.hash=route;
        })''',[route,count])
        assert sweep['count']==count and all(sweep['data']), (route,sweep)
        data=sweep['data']
        assert len({n['delay'] for n in data})==count, route
        start=data[0]['frames'][0]
        for n in data:
            frames=n['frames']
            assert abs(frames[0]['x']-start['x'])<.01 and abs(frames[0]['y']-start['y'])<.01,route
            assert abs(frames[-1]['x']-n['x'])<.01 and abs(frames[-1]['y']-n['y'])<.01,route
            assert max(abs(((f['x']-sweep['cx'])**2+(f['y']-sweep['cy'])**2)**.5-sweep['radius'])
                       for f in (frames if sweep['radial'] else frames[1:]))<.02,route
            assert max(f['x'] for f in frames)>frames[0]['x']+1,route
            assert 0<=n['actual']<=100,route
        if route=='atlas':
            assert max(f['x'] for n in data for f in n['frames'])>sweep['cx']+sweep['radius']-1
        # The next hash change must cancel/replace the old in-flight nodes.
    page.wait_for_timeout(1100)
    assert page.locator('.orbit-plane>a.orbit-choice[href]').count()==3
    assert page.locator('.orbit-plane>a.orbit-choice[href]').evaluate_all("(nodes)=>nodes.every(n=>!n.getAnimations().some(a=>a.id==='orbit-sweep'&&a.playState==='running'))")
    page.locator('#motion').click()
    page.evaluate("location.hash='atlas'")
    expect(page.locator('.sky-wheel')).to_have_attribute('data-root','true')
    assert page.locator('.orbit-plane>a.orbit-choice[href]').evaluate_all("(nodes)=>nodes.every(n=>!n.getAnimations().some(a=>a.id==='orbit-sweep'))")
    context.close()

    context = browser.new_context(java_script_enabled=False,viewport={'width':360,'height':800})
    page = context.new_page()
    page.goto(URL)
    for key in ['work','tools','community','record','activity','contact']:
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
    page.goto(URL.rstrip('/')+'/#hub')
    expect(page.locator('.hub-visual')).to_be_visible()
    assert page.locator('.hub-visual .work-signal').first.evaluate('(e)=>getComputedStyle(e).animationName')=='none'
    context.close()
    browser.close()

(OUT / 'results.json').write_text(json.dumps(results, indent=2))
print('All viewport, navigation, star map, disclosure, motion and no-JavaScript checks passed.')
