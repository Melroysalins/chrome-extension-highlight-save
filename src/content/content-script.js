let saveButton = null;

function removeSaveButton() {
  if (saveButton) {
    saveButton.remove();
    saveButton = null;
  }
}

function showSaveButton(selectionText, rect) {
  removeSaveButton();

  saveButton = document.createElement("button");
  saveButton.textContent = "Save Highlight?";
  saveButton.style.position = "absolute";
  saveButton.style.top = `${window.scrollY + rect.top - 36}px`;
  saveButton.style.left = `${window.scrollX + rect.left}px`;
  saveButton.style.zIndex = "999999";
  saveButton.style.padding = "6px 10px";
  saveButton.style.background = "#2563eb";
  saveButton.style.color = "#fff";
  saveButton.style.border = "none";
  saveButton.style.borderRadius = "6px";
  saveButton.style.fontSize = "13px";
  saveButton.style.cursor = "pointer";
  saveButton.style.boxShadow = "0 2px 6px rgba(0,0,0,0.2)";

  saveButton.addEventListener("mousedown", (e) => {
    // mousedown (not click) so it fires before the selection clears
    e.preventDefault();
    saveHighlight(selectionText);
    removeSaveButton();
  });

  document.body.appendChild(saveButton);
}

function saveHighlight(text) {
  const highlight = {
    id: Date.now().toString(),
    text,
    url: window.location.href,
    title: document.title,
    createdAt: new Date().toISOString(),
  };

  chrome.storage.local.get(["highlights"], (result) => {
    const highlights = result.highlights || [];
    highlights.unshift(highlight);
    chrome.storage.local.set({ highlights });
  });
}

document.addEventListener("mouseup", () => {
  const selection = window.getSelection();
  const text = selection.toString().trim();

  if (text.length > 0) {
    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    showSaveButton(text, rect);
  } else {
    removeSaveButton();
  }
});

document.addEventListener("mousedown", (e) => {
  if (saveButton && e.target !== saveButton) {
    removeSaveButton();
  }
});
