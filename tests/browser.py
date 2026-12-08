"""Real browser regression: shared server, local fallback, championship, all surfaces, legacy race."""
import os
from playwright.sync_api import sync_playwright, expect

BASE=os.environ.get("EXHIBIT_URL","http://127.0.0.1:8000").rstrip("/")
with sync_playwright() as p:
    browser=p.chromium.launch()
    for width,height in [(1920,1080),(1366,768),(390,844)]:
        page=browser.new_page(viewport={"width":width,"height":height})
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.goto(BASE+"/index.html#test")
        page.locator("#strategyPanel").wait_for(state="visible")
        # The belt-facing cone must narrow toward the right, at every position.
        # Check the same profile used by the renderer and its support clearance.
        assert page.evaluate("""() => {
          const travel = DR27.stroke;
          return [0, travel/2, travel].every(x => {
            const [a,b,c,d] = __DR27.actuatorSheaveProfile(x);
            return a[0] === d[0] && b[0] === c[0] &&
              b[0] > a[0] && b[1] > a[1] && c[1] < d[1] &&
              b[0] < 386 && a[1] + d[1] === 340 &&
              b[1] + c[1] === 340;
          });
        }""")
        page.locator("#courseChoice").select_option("sprint")
        page.locator("#presetChoice").select_option("traction")
        page.locator("#instantStart").click()
        assert page.locator("#raceFinish").is_visible()
        assert page.locator("#winner").inner_text()=="YOU wins"
        page.locator("#driverName").fill("Test"+str(width))
        page.locator("#saveScore").click()
        expect(page.locator("#saveStatus")).to_contain_text("Saved",timeout=15000)
        assert "shared" in page.locator("#saveStatus").inner_text()
        page.locator("#raceBoard").click()
        expect(page.locator("#boardRows tr").first).to_be_visible()
        assert "Shared" in page.locator("#boardStatus").inner_text()
        assert page.locator("#qrPanel").is_visible()
        expect(page.locator("#qrImage")).to_be_visible()
        assert page.locator("#qrImage").evaluate("(img) => img.complete && img.naturalWidth>0")
        page.locator("#closeBoard").click()
        page.locator("#rematch").click()
        expect(page.locator("#challengeChampion")).to_be_enabled()
        page.locator("#challengeChampion").click()
        page.locator("#raceInstant").click()
        assert "CHAMPION" in page.locator("#raceTitle").inner_text()
        assert page.locator("#saveResult").is_hidden()
        page.locator("#rematch").click()
        page.locator("#courseChoice").select_option("climb")
        page.locator("#goRace").click()
        assert page.locator("#strategyPanel").is_hidden()
        page.locator("#raceFast").click()
        page.locator("#raceInstant").click()
        assert page.locator("#winner").inner_text()=="DR27 wins"
        page.locator("#rematch").click()
        page.locator("#courseChoice").select_option("championship")
        page.locator("#presetChoice").select_option("balanced")
        page.locator("#instantStart").click()
        expect(page.locator("#bestResult")).to_contain_text("Championship:",timeout=15000)
        assert "Wet mud" in page.locator("#championshipResult").inner_text()
        assert page.locator("#saveResult").is_visible()
        page.locator("#driverName").fill("Champ"+str(width))
        page.locator("#saveScore").click()
        expect(page.locator("#saveStatus")).to_contain_text("Saved",timeout=15000)
        assert "shared" in page.locator("#saveStatus").inner_text()
        page.locator("#rematch").click()
        page.locator("#courseChoice").select_option("circuit")
        for surface in ["gravel","mud"]:
            page.locator("#surfaceChoice").select_option(surface)
            page.evaluate("__DR27.drawRace()")
            assert page.locator("#raceCondition").inner_text() in ["Loose gravel","Wet mud"]
        page.locator("#openBoard").click()
        page.locator("#spectate").click()
        assert page.locator("#stopSpectator").is_visible()
        page.locator("#stopSpectator").click()
        assert page.locator("#strategyPanel").is_visible()
        page.locator("#raceSwitch").click()
        assert page.locator("#raceTitle").inner_text()=="DR27 / MOODOO"
        page.evaluate("__DR27.advanceRace(3.1);__DR27.drawRace()")
        page.evaluate("""()=>{for(let i=0;i<130&&!__DR27.race().finish.every(x=>x!==null);i++)__DR27.advanceRace(.5);__DR27.drawRace()}""")
        assert page.locator("#raceFinish").is_visible()
        page.evaluate("__DR27.advanceRace(4.5);__DR27.drawRace()")
        assert page.locator("#replayFlag").is_visible()
        page.evaluate("__DR27.advanceRace(6);__DR27.draw()")
        assert page.locator("#race").is_hidden()
        assert not errors,errors
        print(f"{width}x{height}: shared scores, champion challenge, championship, terrain, spectator toggle, Race 2 and return passed")
        page.close()
    # No backend: same application, local storage only.
    page=browser.new_page(viewport={"width":1366,"height":768})
    page.route("**/api/**",lambda route:route.abort())
    page.goto(BASE+"/index.html")
    page.locator("#courseChoice").select_option("sprint")
    page.locator("#instantStart").click()
    page.locator("#driverName").fill("Offline")
    page.locator("#saveScore").click()
    expect(page.locator("#saveStatus")).to_contain_text("device")
    page.locator("#raceBoard").click()
    expect(page.locator("#boardRows")).to_contain_text("Offline")
    assert "Local" in page.locator("#boardStatus").inner_text()
    assert page.locator("#qrPanel").is_hidden()
    page.close()
    browser.close()
    print("Offline fallback passed.")
