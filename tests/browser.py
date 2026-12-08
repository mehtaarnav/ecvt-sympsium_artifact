"""Exercise the actual single-page exhibit in Chromium (local HTTP server required)."""
import os
from playwright.sync_api import sync_playwright

BASE=os.environ.get("EXHIBIT_URL","http://127.0.0.1:8000").rstrip("/")
with sync_playwright() as p:
    browser=p.chromium.launch()
    for width,height in [(1920,1080),(1366,768),(390,844)]:
        page=browser.new_page(viewport={"width":width,"height":height})
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.goto(BASE+"/index.html#test")
        page.locator("#strategyPanel").wait_for(state="visible")
        page.locator("#courseChoice").select_option("sprint")
        page.locator("#presetChoice").select_option("traction")
        page.locator("#instantStart").click()
        assert page.locator("#raceFinish").is_visible()
        assert page.locator("#winner").inner_text()=="YOU wins"
        page.locator("#rematch").click()
        page.locator("#courseChoice").select_option("climb")
        page.locator("#goRace").click()
        assert page.locator("#strategyPanel").is_hidden()
        assert page.locator("#countdown").is_hidden()
        page.locator("#raceFast").click()
        page.locator("#raceInstant").click()
        assert page.locator("#winner").inner_text()=="DR27 wins"
        page.locator("#rematch").click()
        page.locator("#raceSwitch").click()
        assert page.locator("#raceTitle").inner_text()=="DR27 / MOODOO"
        page.evaluate("__DR27.advanceRace(3.1);__DR27.drawRace()")
        page.evaluate("""()=>{for(let i=0;i<130&&!__DR27.race().finish.every(x=>x!==null);i++)__DR27.advanceRace(.5);__DR27.drawRace()}""")
        assert page.locator("#raceFinish").is_visible()
        page.evaluate("__DR27.advanceRace(4.5);__DR27.drawRace()")
        assert page.locator("#replayFlag").is_visible()
        page.evaluate("__DR27.advanceRace(6);__DR27.draw()")
        assert page.locator("#race").is_hidden()
        page.locator("#openStrategy").click()
        assert page.locator("#strategyPanel").is_visible()
        page.locator("#exitRace").click()
        assert page.locator("#race").is_hidden()
        assert not errors,errors
        print(f"{width}x{height}: strategy, instant result, speed control, rematch, Race 2 and return passed")
        page.close()
    browser.close()
