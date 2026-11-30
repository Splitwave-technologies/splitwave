// Снимки панели для лендинга (портал: app/static/img). Запуск на dev: сервер tests/ui_demo.py (порт 18098) из ~/splitwave/control-plane,
// затем: cd ~/splitwave/ui-tests && NODE_PATH=$PWD/node_modules node landing-shots.js. Результат: /tmp/landing-shots/*.png (дальше конвертируются в jpg).
const { chromium } = require("@playwright/test");
const fs = require("fs");
const ADMIN = "ui-test-admin-token-0123456789abcdef";
const OUT = "/tmp/landing-shots"; fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  for (const theme of ["light", "dark"]) {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, locale: "en-GB" });
    await ctx.addInitScript((t) => { try { localStorage.setItem("dsp_theme", t); localStorage.setItem("dsp_lang", "en"); } catch (e) {} }, theme);
    const p = await ctx.newPage();
    await p.goto("http://127.0.0.1:18098/ui/");
    await p.getByTestId("use-token").click(); await p.getByTestId("token-input").fill(ADMIN); await p.getByTestId("token-submit").click();
    await p.getByTestId("nav-projects").waitFor();
    for (const [name, hash] of [["overview", "#/overview"], ["project", "#/project/shop/prod"], ["explorer", "#/explorer"], ["license", "#/license"]]) {
      await p.evaluate((h) => (location.hash = h), hash); await p.waitForTimeout(1200);
      await p.screenshot({ path: `${OUT}/${name}-${theme}.png` });
    }
    // шаги: окно 1180 по ширине, как раньше
    await p.setViewportSize({ width: 1133, height: 700 });
    await p.evaluate(() => (location.hash = "#/projects")); await p.waitForTimeout(600);
    await p.getByTestId("onboard").click(); await p.waitForTimeout(500);
    const inp = p.locator("input").filter({ hasNot: p.locator("[type=password]") }).first();
    await inp.fill("https://github.com/acme/shop"); await p.waitForTimeout(300);
    await p.screenshot({ path: `${OUT}/step1-${theme}-full.png` });
    await p.evaluate(() => (location.hash = "#/project/shop/prod")); await p.waitForTimeout(1000);
    await p.evaluate(() => window.scrollTo(0, 420)); await p.waitForTimeout(300);
    await p.screenshot({ path: `${OUT}/step2-${theme}-full.png` });
    await p.evaluate(() => { const h = [...document.querySelectorAll("h2,h3")].find((e) => /release/i.test(e.textContent)); if (h) h.scrollIntoView(); }); await p.waitForTimeout(400);
    await p.screenshot({ path: `${OUT}/step3-${theme}-full.png` });
    // карточка «Builds» целиком (картинка шага 2)
    await p.setViewportSize({ width: 1180, height: 900 });
    await p.evaluate(() => (location.hash = "#/project/shop/prod")); await p.waitForTimeout(1000);
    await p.evaluate(() => { const t = document.querySelector(".topbar"); if (t) t.style.display = "none"; });
    const card = p.locator(".card").filter({ has: p.locator("h2, h3, .card-h, .card-title").filter({ hasText: /^Builds/ }) }).first();
    await card.scrollIntoViewIfNeeded(); await card.screenshot({ path: `${OUT}/step2-${theme}-card.png` });
    const rel = p.locator(".card").filter({ has: p.locator("h2, h3, .card-h, .card-title").filter({ hasText: /^Releases/ }) }).first();
    await rel.scrollIntoViewIfNeeded(); await rel.screenshot({ path: `${OUT}/step3-${theme}-card.png` });
    await ctx.close();
  }
  await b.close();
})();
