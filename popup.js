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

  function extractFromGoogleForm() {
    const results = [];

    const questionElements = document.querySelectorAll('div[role="listitem"]');

    if (questionElements.length === 0) {
      document.getElementById("exportBtn").style.display = "block";
    }

    questionElements.forEach((questionEl) => {
      let questionTextEl = questionEl.querySelector('div[role="heading"] span');

      const questionText = questionTextEl
        ? questionTextEl.innerText.trim()
        : "Unknown Question";

      // Find description: look for any sibling div after the heading that contains text
      const headingEl = questionEl.querySelector('div[role="heading"]');
      let questionTextDesc = "";

      if (headingEl) {
        const nextSiblings = headingEl.parentElement.querySelectorAll(
          'div[role="heading"] ~ div'
        );
        if (nextSiblings.length > 0) {
          for (let sibling of nextSiblings) {
            const text = sibling.innerText.trim();
            if (text && !text.match(/^(We use|Yes|No|Other|Other:)/)) {
              questionTextDesc = text;
              break;
            }
          }
        }
      }

      const finalQuestion =
        questionText + (questionTextDesc ? " " + questionTextDesc : "");

      const options = [];

      const radioButtons = questionEl.querySelectorAll('div[role="radio"]');
      if (radioButtons.length > 0) {
        radioButtons.forEach((radio) => {
          const label = radio.getAttribute("aria-label");
          if (label && label !== "Other response") {
            options.push(label);
          }
        });
      }

      const checkboxes = questionEl.querySelectorAll('div[role="checkbox"]');
      if (checkboxes.length > 0) {
        checkboxes.forEach((checkbox) => {
          const label = checkbox.getAttribute("aria-label");
          if (label && label !== "Other response") {
            options.push(label);
          }
        });
      }

      const resultObj = { question: finalQuestion };
      if (options.length > 0) {
        resultObj.options = options;
      }

      results.push(resultObj);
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
