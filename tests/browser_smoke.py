"""Run with Python Playwright and its Chromium installed. Uses a disposable profile and synthetic pages."""
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1] / "extension"
BASE = "https://chatgpt.com/c/"
PAGE = """<html><head><title>Test conversation</title></head><body style="height:3000px">
<nav><a href="/c/alpha">Alpha</a> <a href="/c/beta">Beta</a></nav><main>Conversation fixture</main></body></html>"""


def launch(engine, profile):
    ctx = engine.chromium.launch_persistent_context(
        profile, channel="chromium", headless=True,
        args=[f"--disable-extensions-except={ROOT}", f"--load-extension={ROOT}"])
    ctx.route("https://chatgpt.com/**", lambda route: route.fulfill(content_type="text/html", body=PAGE))
    return ctx


def panel(page):
    return page.locator("#orbit-conversation-map")


with TemporaryDirectory() as profile, sync_playwright() as engine:
    ctx = launch(engine, profile)
    a = ctx.pages[0]
    a.goto(BASE + "alpha")
    app = panel(a)
    expect(app.locator(".welcome")).to_be_visible()
    app.locator(".localOnly").click()
    expect(app.locator(".welcome")).to_be_hidden()
    beta = app.locator('.node[data-id="beta"]')
    expect(beta).to_have_count(1)
    assert "closed" in beta.get_attribute("class")
    with ctx.expect_page() as event:
        beta.click()
    b = event.value
    expect(b).to_have_url(BASE + "beta")
    expect(panel(b).locator(".welcome")).to_be_hidden()
    expect(panel(b).locator('.current[data-id="beta"]')).to_have_count(1)
    a.evaluate("window.testMarker=42")
    panel(b).locator('.open[data-id="alpha"]').click()
    assert len(ctx.pages) == 2 and a.evaluate("window.testMarker") == 42
    sky = app.locator(".sky")
    sky.hover()
    a.mouse.wheel(0, 420)
    expect(app.locator(".level")).to_have_text("그룹 보기")
    expect(app.locator('[data-kind="bubble"]')).to_have_count(0)
    assert a.evaluate("window.scrollY") == 0
    a.mouse.move(30, 300)
    a.mouse.wheel(0, 350)
    a.wait_for_function("window.scrollY > 0")
    app.locator('[data-kind="group"]').click()
    expect(app.locator(".level")).to_have_text("대화 보기")
    app.locator(".edit").click()
    beta.click()
    app.get_by_label("작업 메모").fill("Remember this")
    app.get_by_role("button", name="저장", exact=True).click()
    app.locator(".edit").click()
    sky.hover()
    a.mouse.wheel(0, -210)
    expect(app.locator(".level")).to_have_text("상세 보기")
    expect(app.locator(".desc")).to_have_text("Remember this")
    percent = app.locator(".percent").inner_text()
    expect(panel(b).locator(".percent")).to_have_text(percent)
    ctx.close()
    ctx = launch(engine, profile)
    a = ctx.pages[0]
    a.goto(BASE+"alpha")
    expect(panel(a).locator(".percent")).to_have_text(percent)
    expect(panel(a).locator(".desc")).to_have_text("Remember this")
    expect(panel(a).locator(".welcome")).to_be_hidden()
    ctx.close()
    print("Browser smoke test passed")
