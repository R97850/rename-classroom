function loadMappings() {
  return new Promise(resolve => {
    if (!chrome?.storage?.sync) return resolve({});
    chrome.storage.sync.get(["mappings"], res => {
      resolve(res.mappings || {});
    });
  });
}

function saveMappings(mappings) {
  if (!chrome?.storage?.sync) return Promise.resolve();
  return new Promise(resolve => {
    chrome.storage.sync.set({ mappings }, () => resolve());
  });
}

function saveMapping(original, changed) {
  return loadMappings().then(m => {
    m[original] = changed;
    return saveMappings(m);
  });
}

function applyMappings() {
  loadMappings().then(mappings => {
    if (!mappings) return;

    // 上部ナビゲーションの処理．
    const navTitle = document.getElementById("UGb2Qe");
    if (navTitle) {
      const text = (navTitle.textContent || "").trim();
      if (mappings[text] && text !== mappings[text]) {
        navTitle.textContent = mappings[text];
      }
    }

    // タイトルの処理．
    const titleDiv = document.querySelector('h1.tNGpbb');
    if (titleDiv) {
      const text = (titleDiv.textContent || "").trim();
      if (mappings[text] && text !== mappings[text]) {
        titleDiv.textContent = mappings[text];
      }
    }

    // カード部分の処理．
    const cardTitleDivs = document.querySelectorAll("div.ScpeUc");
    cardTitleDivs.forEach(div => {
      const text = (div.textContent || "").trim();
      if (mappings[text] && text !== mappings[text]) {
        div.textContent = mappings[text];
      }
    });

    // サイドバー部分の処理．
    const sideMenu = document.querySelectorAll('[role="group"][aria-label="登録科目"]');
    if(!sideMenu.length) return;
    sideMenu.forEach(item => {
      const targets = item.querySelectorAll('div div');
      targets.forEach(target => {
        if(!target) return;
        const text = (target.textContent || "").trim();
        if (mappings[text] && text !== mappings[text]) {
          target.textContent = mappings[text];
        }
      });
    });
  });
}

function addRenameButton() {
  const cards = document.querySelectorAll("[class*=gHz6xd]");

  cards.forEach(object => {
    if(object.dataset.addedButton) return;

    const cardFooter = object.querySelector(".SZ0kZe");
    if(!cardFooter || !(cardFooter instanceof HTMLElement)) return;

     // 元の div[data-guided-help-id] を取得．
    const sample = cardFooter.querySelector('div[data-guided-help-id]');
    if (!sample) return;

    // 丸ごとコピー．
    const clone = sample.cloneNode(true);

    const dataGuidedHelpId = clone.getAttribute("data-guided-help-id");
    if (dataGuidedHelpId) clone.setAttribute("data-guided-help-id", dataGuidedHelpId + "-clone-" + Date.now());

    // idを書き換え．
    const innerDiv = clone.querySelector("span div");
    const tooltipId = innerDiv.getAttribute("data-tooltip-id");
    const newTooltipId = tooltipId + "-clone-" + Date.now();
    if (tooltipId) {
      innerDiv.setAttribute("data-tooltip-id", newTooltipId);

      const tooltipDiv = clone.querySelector(`[id="${tooltipId}"]`);
      if (tooltipDiv) tooltipDiv.id = newTooltipId;
    }

    const focusId = innerDiv.getAttribute("data-focus-id");
    const newFocusId = focusId + "-clone-" + Date.now();
    if (focusId) innerDiv.setAttribute("data-focus-id", newFocusId);

    const a = innerDiv.querySelector("a");
    if(a) {
      a.setAttribute("aria-label", "授業を編集");
      a.removeAttribute("href");
      a.setAttribute("tabindex", "-1");
    }

    const tooltipText = clone.querySelector('[role="tooltip"]');
    if (tooltipText) tooltipText.textContent = "授業名を変更";

    // SVGを鉛筆アイコンに差し替え．
    const svgWrap = clone.querySelector("path")?.parentElement;
    if (svgWrap) {
      svgWrap.innerHTML = `
        <g transform="translate(1 1) scale(0.04)">
          <path d="M494.56,55.774l-38.344-38.328c-23.253-23.262-60.965-23.253-84.226,0l-35.878,35.878l122.563,122.563
            l35.886-35.878C517.814,116.747,517.814,79.044,494.56,55.774z"/>
          <polygon points="0,389.435 0,511.998 122.571,511.998 425.246,209.314 302.691,86.751"/>
        </g>
      `;
    }

    // 元の授業名を記録．
    const originalTitle = object.querySelector("h2 a div");
    if (originalTitle) {
      clone.dataset.originalTitle = originalTitle.textContent.trim();
    }

    clone.dataset.isRenameButton = "1";
    clone.dataset.cardFooter = "1";
    cardFooter.appendChild(clone);
    object.dataset.addedButton = "1";
  })
}

function setupRenameClickEvent() {
  const renameButtons = document.querySelectorAll('[data-is-rename-button="1"]');

  renameButtons.forEach(clone => {
    if (clone.dataset.clickListenerAdded) return;

    clone.addEventListener("click", async e => {
      e.stopPropagation();

      const card = clone.closest('[class*=gHz6xd]');
      const titleDiv = card.querySelector("h2 a div");
      if (!titleDiv) return;

      const original = clone.dataset.originalTitle || titleDiv.textContent.trim();
      const current = titleDiv.textContent.trim();
      const mappings = await loadMappings();
      const preset = mappings[original] || current;
      const promptText = `
        教員が設定した授業名: ${original}\n
        現在の授業名: ${mappings[original] || "（未設定）"}\n
        新しい授業名を入力してください:`;
      const newName = prompt(promptText, preset);
      if (!newName) return;

      titleDiv.textContent = newName;
      // 保存（元の授業名をキーとして使用）
      saveMapping(original, newName).catch(console.error);
    });

    clone.dataset.clickListenerAdded = "1";
  });
}

document.addEventListener("click", e => {
  const btn = e.target.closest(
    'button[aria-label*="クラス オプション"]'
  );
  if (!btn) return;

  const card = btn.closest('[class*=gHz6xd]');

  const classTitle = card.querySelector('[class*=ScpeUc]');
  if(!classTitle) return;
  classTitle.textContent="hoge";
  alert(classTitle.textContent);
});

const observer = new MutationObserver(() => {
  console.log("DOMの変化を検知");
  addRenameButton();
  setupRenameClickEvent();
  applyMappings();
});

observer.observe(document.body, {
  childList: true,
  subtree: true
});

// 初回適用
applyMappings();
addRenameButton();
setupRenameClickEvent();
