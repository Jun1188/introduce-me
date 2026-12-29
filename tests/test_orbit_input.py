"""Focused real-browser input regression. Run with a local HTTP server."""
import os
from playwright.sync_api import sync_playwright, expect

URL = os.environ.get("BASE_URL", "http://127.0.0.1:8000").rstrip("/")
ROUTES = ["atlas", "work", "ai", "lead", "programs", "record"]

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.environ.get("CHROMIUM_EXECUTABLE"))
    for width, height in [(1440, 900), (768, 1024), (430, 932), (390, 844), (320, 568)]:
        context = browser.new_context(viewport={"width": width, "height": height}, has_touch=width < 500)
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(URL)
        start = page.locator('.orbit-choice[data-key="atlas"]')
        expect(start).to_be_visible()
        page.keyboard.press("Enter")
        expect(page).to_have_url(URL + "/#atlas")
        page.wait_for_timeout(1100)
        page.locator("body").focus()
        page.keyboard.press("Enter")
        expect(page).to_have_url(URL + "/#atlas")
        page.goto(URL)
        start = page.locator('.orbit-choice[data-key="atlas"]')
        hit = start.locator(".orbit-hit")
        box = hit.bounding_box()
        visual = start.bounding_box()
        assert box["width"] > visual["width"], (width, box, visual)
        x, y = box["x"] + box["width"] * .83, box["y"] + box["height"] / 2
        assert page.evaluate("(p)=>document.elementFromPoint(...p)?.closest('.orbit-choice')?.dataset.key", [x, y]) == "atlas"
        if width < 500:
            page.touchscreen.tap(x, y)
        else:
            page.mouse.move(x, y)
            page.mouse.down()
            page.mouse.move(x - 4, y)
            page.mouse.up()
        expect(page).to_have_url(URL + "/#atlas")
        for route in ROUTES:
            page.goto(URL + "/#" + route)
            page.wait_for_timeout(1100)
            result = page.locator(".orbit-plane").evaluate("""plane=>{
                const nodes=[...plane.querySelectorAll('.orbit-choice:not([inert]),.focus-star:not(:disabled)')];
                const boxes=nodes.map(node=>{
                    const hit=node.querySelector('.orbit-hit'),r=hit.getBoundingClientRect(),v=node.getBoundingClientRect();
                    const x=r.x+r.width/2,y=r.y+r.height/2;
                    const ownerAt=(x,y)=>document.elementFromPoint(x,y)?.closest('.orbit-choice,.focus-star')===node;
                    const label=node.querySelector('span');
                    const l=label?.getBoundingClientRect();
                    const labelHit=!l||ownerAt(l.x+l.width/2,l.y+l.height/2);
                    return {x,y,r:r.width/2,w:v.width,key:node.dataset.key||'back',
                        center:ownerAt(x,y),edge:ownerAt(x+r.width*.38,y),labelHit,draggable:node.draggable};
                });
                return {boxes,overlap:boxes.some((a,i)=>boxes.slice(i+1).some(b=>Math.hypot(a.x-b.x,a.y-b.y)<a.r+b.r-.5))};
            }""")
            assert not result["overlap"], (width, route, result)
            for b in result["boxes"]:
                assert b["center"] and b["edge"] and b["labelHit"] and not b["draggable"], (width,route,b)
                assert b["r"] >= 22, (width,route,b)
            assert any(b["r"]*2>b["w"] for b in result["boxes"] if b["key"]!="back"), (width,route,result)
            item = page.locator(".orbit-choice").first
            assert item.evaluate("""node=>!node.dispatchEvent(new DragEvent('dragstart',{bubbles:true,cancelable:true}))""")
            box = item.locator(".orbit-hit").bounding_box()
            x, y = box["x"] + box["width"]*.83, box["y"] + box["height"]/2
            target = item.get_attribute("href")
            if width < 500:
                page.touchscreen.tap(x,y)
            else:
                page.mouse.move(x,y)
                page.mouse.down()
                page.mouse.move(x-4,y)
                page.mouse.up()
            expect(page).to_have_url(URL+"/"+target)
        assert not errors, (width,errors)
        print(f"{width}x{height}: Enter, edge clicks, drag prevention and non-overlap passed")
        context.close()
    browser.close()
