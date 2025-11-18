document.addEventListener("DOMContentLoaded", () => {
  const extractBtn = document.getElementById("extractBtn");
  const output = document.getElementById("output");

  extractBtn.addEventListener("click", async () => {
    output.textContent = "Extracting... please wait.";

    // Send message to content script
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: extractFromGoogleForm,
    });

    const data = results[0].result;
    if (!data || data.length === 0) {
      output.textContent = "No data found.";
    } else {
      output.textContent = JSON.stringify(data, null, 2);
    }
  });

  // The extraction function runs in the context of the active tab
  function extractFromGoogleForm() {
    const results = [];
    const questionElements = document.querySelectorAll('div[role="listitem"]');

    if (questionElements.length === 0) {
      document.getElementById("exportBtn").style.display = "block";
    }

    questionElements.forEach((questionEl) => {
      const questionTextEl = questionEl.querySelector(
        'div[role="heading"] span span'
      );

      const questionTextDescEl = questionEl.querySelector(
        'div[role="heading"] ~ div span'
      );

      const questionText = questionTextEl
        ? questionTextEl.innerText.trim()
        : "Unknown Question";

      const questionTextDesc = questionTextDescEl
        ? questionTextDescEl.innerText.trim()
        : "";

      const finalQuestion = questionText + questionTextDesc;

      results.push({ question: finalQuestion });
    });

    return results;
  }
});

function exportToJsonFile(data, filename) {
  const jsonStr = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonStr], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

document.getElementById("exportBtn").addEventListener("click", () => {
  const output = document.getElementById("output").textContent;
  if (output) {
    const data = JSON.parse(output);
    exportToJsonFile(data, "extracted_data.json");
  }
});
