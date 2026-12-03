"use strict";
const { chromium } = require("playwright");

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  const errors = [];

  page.on("pageerror", error => errors.push("pageerror: " + error.message));
  page.on("console", message => {
    if (message.type() === "error") errors.push("console: " + message.text());
  });
  await page.route("https://fonts.googleapis.com/**", route =>
    route.fulfill({ status: 200, contentType: "text/css", body: "" })
  );

  try {
    await page.goto("http://127.0.0.1:8000/", { waitUntil: "domcontentloaded", timeout: 20000 });
    await page.locator("#welcomeScreen:not(.hidden)").waitFor({ timeout: 10000 });
    await page.waitForFunction(() => document.querySelector("#heroTitle")?.textContent?.trim().length > 0);


    const unifiedSurface = await page.evaluate(() => ({
      headerInside: !!document.querySelector("#landingAeroShell")?.contains(document.querySelector(".welcome-top")),
      contentInside: !!document.querySelector("#landingAeroShell")?.contains(document.querySelector(".welcome-content")),
      featuresInside: !!document.querySelector("#landingAeroShell")?.contains(document.querySelector("#platformSection")),
      workflowInside: !!document.querySelector("#landingAeroShell")?.contains(document.querySelector("#workflowSection")),
      editorOutside: !document.querySelector("#landingAeroShell")?.contains(document.querySelector("#sourceWorkspace")),
      cardsAreFlat: ["#welcomeNewProject", ".kernel-topic-card", ".platform-card", ".workflow-step"].every(selector => {
        const element = document.querySelector(selector);
        return element && getComputedStyle(element).borderRadius === "0px";
      })
    }));
    assert(unifiedSurface.headerInside && unifiedSurface.contentInside && unifiedSurface.featuresInside && unifiedSurface.workflowInside,
      "The welcome navigation and landing sections must share one Aero surface: " + JSON.stringify(unifiedSurface));
    assert(unifiedSurface.editorOutside, "The actual source editor must remain outside the landing surface.");
    assert(unifiedSurface.cardsAreFlat, "Landing actions and feature groups should not render as separate rounded cards.");

    const bootButtons = page.locator("#heroBanner .hero-boot-node[data-hero-boot-stage]");
    assert(await bootButtons.count() === 4, "The interactive boot chain must expose all four stages.");
    const biosDetails = await page.locator('[data-hero-boot-stage="bios"]').evaluate(button => ({
      id: button.dataset.heroBootDetailIdText,
      en: button.dataset.heroBootDetailEn
    }));
    await page.locator('[data-hero-boot-stage="bios"]').click();
    assert(await page.locator('[data-hero-boot-stage="bios"]').getAttribute("aria-pressed") === "true",
      "Selecting BIOS must update its accessible pressed state.");
    assert([biosDetails.id,biosDetails.en].includes(await page.locator("#heroBootDetail").innerText()),
      "Selecting BIOS must update the boot explanation.");
    assert(await page.locator('[data-hero-boot-stage="kernel"]').getAttribute("aria-pressed") === "false",
      "Only one boot stage may remain selected.");
    await page.locator('[data-hero-boot-stage="kernel"]').click();
    assert(await page.locator('[data-hero-boot-stage="kernel"]').getAttribute("aria-pressed") === "true",
      "The kernel stage must be selectable again.");
    const heroVisualStyle = await page.locator("#heroBanner .hero-visual").evaluate(el => ({
      borderRadius: getComputedStyle(el).borderRadius,
      borderWidth: getComputedStyle(el).borderTopWidth
    }));
    assert(heroVisualStyle.borderRadius !== "0px" && heroVisualStyle.borderWidth !== "0px",
      "The source preview needs one clear, contained surface.");
    const heroGeometry = await page.locator("#heroBanner").evaluate(root => {
      const intro = root.querySelector(".welcome-intro").getBoundingClientRect();
      const preview = root.querySelector(".hero-visual").getBoundingClientRect();
      const footnote = root.querySelector(".hero-footnote").getBoundingClientRect();
      const style = getComputedStyle(root);
      return {
        borderWidth: style.borderTopWidth,
        paddingLeft: parseFloat(style.paddingLeft),
        paddingRight: parseFloat(style.paddingRight),
        introRight: intro.right,
        previewLeft: preview.left,
        previewBottom: preview.bottom,
        footnoteTop: footnote.top,
        width: root.getBoundingClientRect().width
      };
    });
    assert(heroGeometry.borderWidth === "0px", "The nested hero frame must be removed.");
    assert(heroGeometry.paddingLeft >= 20 && heroGeometry.paddingRight >= 20,
      "Hero content needs safe inner spacing away from the shell edge.");
    if ((page.viewportSize()?.width || 0) > 1000) {
      assert(heroGeometry.previewLeft - heroGeometry.introRight >= 20,
        "The hero preview overlaps the text column: " + JSON.stringify(heroGeometry));
    }
    assert(heroGeometry.footnoteTop >= heroGeometry.previewBottom - 1,
      "Hero footer overlaps the preview panel: " + JSON.stringify(heroGeometry));

    const tabGeometry = await page.locator("#heroBanner .hero-boot-node").evaluateAll(nodes =>
      nodes.map(node => {
        const rect = node.getBoundingClientRect();
        return {left:rect.left,right:rect.right,top:rect.top,bottom:rect.bottom,outline:getComputedStyle(node).outlineStyle};
      })
    );
    for (let index=1; index<tabGeometry.length; index++) {
      assert(tabGeometry[index].left >= tabGeometry[index-1].right - 1,
        "Boot stages overlap each other: " + JSON.stringify(tabGeometry));
    }

    const glow = page.locator("#heroBanner .hero-aero-glow");
    assert(await glow.count() === 1, "The left Aero glow layer is missing.");
    await page.locator("#heroBanner .welcome-intro").hover({position:{x:80,y:80}});
    const glowState = await glow.evaluate(el => ({
      active:el.classList.contains("is-lit"),
      x:el.style.getPropertyValue("--hero-aero-x"),
      y:el.style.getPropertyValue("--hero-aero-y")
    }));
    assert(glowState.active && glowState.x.endsWith("%") && glowState.y.endsWith("%"),
      "The left Aero glow did not respond to pointer movement.");

    const heroText = await page.locator("#heroTitle").innerText();
    assert(heroText.includes("Buat OS"), "The OS Builder hero title did not render.");
    const animation = await page.locator(".hero-status-dot").evaluate(el => getComputedStyle(el).animationName);
    assert(animation !== "none", "The boot preview animation is not active.");
    await page.emulateMedia({ reducedMotion: "reduce" });

    await page.locator("#landingFeaturesButton").click();
    const featureVisible = await page.locator("#platformSection").evaluate(el => {
      const rect = el.getBoundingClientRect();
      return rect.top >= -20 && rect.top < window.innerHeight;
    });
    assert(featureVisible, "The Features navigation did not scroll to its section.");

    await page.locator("#landingWorkflowButton").click();
    const workflowVisible = await page.locator("#workflowSection").evaluate(el => {
      const rect = el.getBoundingClientRect();
      return rect.top >= -20 && rect.top < window.innerHeight;
    });
    assert(workflowVisible, "The Workflow navigation did not scroll to its section.");

    const bootTopic = page.locator('[data-kernel-stage="3"]');
    const bindingState = await bootTopic.evaluate(button => ({
      bound: button.dataset.kernoActionBound || "",
      stage: button.dataset.kernelStage || ""
    }));
    await bootTopic.click();
    const clickState = await bootTopic.evaluate(button => ({
      bound: button.dataset.kernoActionBound || "",
      clicked: button.dataset.kernoActionClicked || "",
      stage: button.dataset.kernelStage || ""
    }));
    await page.locator("#tutorialScreen:not(.hidden)").waitFor({ timeout: 8000 }).catch(async () => {
      throw new Error("Kernel topic CTA did not open Academy: " + JSON.stringify({
        bindingState, clickState, errors, screenClasses: await page.locator("#tutorialScreen").getAttribute("class")
      }));
    });
    await page.waitForTimeout(120);
    const tutorialMetrics = await page.locator("#tutorialScreen").evaluate(root => {
      const target = document.querySelector("#tutorial-stage-3");
      const header = document.querySelector("#tutorialScreen .tutorial-header");
      const rootRect = root.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      return {
        scrollTop: root.scrollTop,
        scrollHeight: root.scrollHeight,
        clientHeight: root.clientHeight,
        rootTop: Math.round(rootRect.top),
        rootBottom: Math.round(rootRect.bottom),
        targetTop: Math.round(targetRect.top),
        targetBottom: Math.round(targetRect.bottom),
        headerHeight: header ? Math.round(header.getBoundingClientRect().height) : 0,
        lastTarget: root.dataset.kernoLastScrollTarget || "",
        requestedScrollTop: root.dataset.kernoScrollTop || "",
        actualScrollTop: root.dataset.kernoActualScrollTop || ""
      };
    });
    assert(
      tutorialMetrics.targetTop < tutorialMetrics.rootBottom &&
      tutorialMetrics.targetBottom > tutorialMetrics.rootTop + tutorialMetrics.headerHeight,
      "Kernel topic action did not bring its tutorial stage into view: " + JSON.stringify(tutorialMetrics)
    );
    const tutorialHeading = await page.locator("#tutorial-stage-3 h2").innerText();
    assert(tutorialHeading.length > 0, "The kernel topic action did not open the related tutorial.");

    await page.locator("#backFromTutorial").click();
    await page.locator("#welcomeScreen:not(.hidden)").waitFor();
    await page.locator("#heroStartButton").click();
    await page.locator("#newProjectScreen:not(.hidden)").waitFor();
    await page.locator("#cancelNewProject").click();
    await page.locator("#welcomeScreen:not(.hidden)").waitFor();

    await page.locator("#themeToggleWelcome").click();
    assert(await page.locator("body").evaluate(el => el.classList.contains("light-theme")), "The Light theme action failed.");
    await page.locator("#themeToggleWelcome").click();
    assert(await page.locator("body").evaluate(el => el.classList.contains("monochrome-theme")), "The monochrome theme action failed.");
    await page.locator("#themeToggleWelcome").click();
    assert(!(await page.locator("body").evaluate(el => el.classList.contains("light-theme") || el.classList.contains("monochrome-theme"))), "The Dark theme action failed.");

    await page.locator("#clearRecentButton").click();
    await page.locator("#kernoModal:not(.hidden)").waitFor();
    await page.locator("#modalConfirmButton").click();
    await page.waitForFunction(() => document.querySelector("#kernoModal")?.classList.contains("hidden"));
    assert(await page.locator("#recentProjects").count() === 1, "Recent projects panel was removed unexpectedly.");

    await page.setViewportSize({ width: 320, height: 740 });
    const narrowBoot = await page.locator("#heroBanner .hero-boot-flow").evaluate(el => {
      const chain=[];
      for(let node=el;node&&node.id!=="welcomeScreen";node=node.parentElement){
        const rect=node.getBoundingClientRect(),style=getComputedStyle(node);
        chain.push({tag:node.tagName,className:typeof node.className==="string"?node.className:"",width:Math.round(rect.width),clientWidth:node.clientWidth,scrollWidth:node.scrollWidth,display:style.display,minWidth:style.minWidth});
      }
      return {
        viewport:window.innerWidth,
        media620:window.matchMedia("(max-width:620px)").matches,
        width:el.clientWidth,
        scrollWidth:el.scrollWidth,
        gridColumns:getComputedStyle(el.parentElement).gridTemplateColumns,
        chain:chain.map((item,index)=>({...item,cssWidth:[el,el.parentElement,...Array.from({length:5},(_,i)=>el.parentElement?.parentElement?.parentElement?.parentElement?.parentElement)].filter(Boolean)[index] ? getComputedStyle([el,el.parentElement,...Array.from({length:5},(_,i)=>el.parentElement?.parentElement?.parentElement?.parentElement?.parentElement)].filter(Boolean)[index]).width : ""}))
      };
    });
    assert(narrowBoot.width>160 && narrowBoot.scrollWidth <= narrowBoot.width + 1,
      "The boot chain must have full width and fit narrow phones without horizontal scrolling: " + JSON.stringify(narrowBoot));

    await page.setViewportSize({ width: 390, height: 844 });
    const mobile = await page.locator("#welcomeScreen").evaluate(el => ({
      width: el.clientWidth,
      scrollWidth: el.scrollWidth,
      heroVisible: (() => {
        const rect = document.querySelector("#heroBanner").getBoundingClientRect();
        return rect.width > 0 && rect.left >= -1 && rect.right <= window.innerWidth + 1;
      })()
    }));
    assert(mobile.scrollWidth <= mobile.width + 1, "The landing page overflows horizontally on mobile: " + JSON.stringify(mobile));
    assert(mobile.heroVisible, "The hero banner is not fitting the mobile viewport.");

    await page.emulateMedia({ reducedMotion: "reduce" });
    const reducedAnimation = await page.locator(".hero-status-dot").evaluate(el => getComputedStyle(el).animationName);
    assert(reducedAnimation === "none", "Reduced-motion preference did not disable decorative motion.");

    assert(errors.length === 0, "Browser errors detected:\n" + errors.join("\n"));
    console.log("Landing E2E passed: navigation, tutorial CTA, project CTA, themes, modal confirmation, mobile width and reduced motion.");
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error.stack || error);
  process.exit(1);
});
