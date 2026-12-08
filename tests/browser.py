"""Real navigation regression; run with a local HTTP server."""
import os
from playwright.sync_api import sync_playwright

BASE = os.environ.get("EXHIBIT_URL", "http://127.0.0.1:8000").rstrip("/")
with sync_playwright() as w:
    browser = w.chromium.launch()
    for width,height in [(1920,1080),(1366,768),(390,844)]:
        page = browser.new_page(viewport={"width":width,"height":height}, reduced_motion="reduce")
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(BASE+"/index.html")
        for course in ["straight","hill","rough"]:
            for mode in ["acc","hill","end"]:
                page.locator(f"input[name=course][value={course}]").check()
                page.locator(f"input[name=mode][value={mode}]").check()
                page.locator("#run").click()
                page.locator("#comparison").wait_for(state="visible")
                assert page.locator("#comparison-body tr").count()==3
                assert page.locator("#comparison-body tr.selected").count()==1
                assert page.locator("#time").inner_text()=="12.0 / 12 s"
                assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
                assert page.evaluate("Math.abs(document.querySelector('#belt').getTotalLength()-(2*232+90*Math.PI))<0.4")
        # Hash enables the existing deterministic stepping test interface.
        # Actual relative link navigation and the ?race=1 auto-start remain intact.
        page.locator(".race-link").evaluate("(a) => a.hash='test'")
        page.locator(".race-link").click()
        page.wait_for_url("**/race2/index.html#test")
        assert page.locator("#race").is_visible()
        page.evaluate("__DR27.advanceRace(8);__DR27.drawRace()")
        page.evaluate("""()=>{for(let i=0;i<130&&!__DR27.race().finish.every(x=>x!==null);i++)__DR27.advanceRace(.5);__DR27.drawRace()}""")
        assert page.locator("#raceFinish").is_visible()
        page.evaluate("__DR27.advanceRace(4.5);__DR27.drawRace()")
        assert page.locator("#replayFlag").is_visible()
        page.evaluate("__DR27.advanceRace(6);__DR27.draw()")
        assert page.locator("#race").is_hidden()
        page.locator("#raceButton").click()
        page.locator("#exitRace").click()
        assert page.locator("#race").is_hidden()
        page.locator("#raceButton").click()
        page.keyboard.press("Escape")
        assert page.locator("#race").is_hidden()
        page.locator(".home-link").click()
        page.wait_for_url("**/index.html")
        assert page.locator("#run").is_visible()
        assert not errors,errors
        print(f"{width}x{height}: nine strategy interactions and complete race navigation passed")
        page.close()
    browser.close()
