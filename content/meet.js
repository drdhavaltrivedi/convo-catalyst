// content/meet.js

console.log('ConvoCatalyst: Google Meet script loaded (Fuzzy Search Mode).');

let lastText = '';
let captionContainer = null;

// Heuristic to find the caption container if common selectors fail
function findCaptionContainer() {
  // 1. Try known classes
  const knownSelectors = ['.y606eb', '.Bhv93c', '.ygicle', '.VbkSUe', '.nMcdL'];
  for (const selector of knownSelectors) {
    const el = document.querySelector(selector);
    if (el && el.innerText.length > 0) return el;
  }

  // 2. Search for aria-live regions which are common for captions
  const liveRegions = document.querySelectorAll('[aria-live="polite"], [aria-live="assertive"]');
  for (const region of liveRegions) {
    // Captions are usually at the bottom and contain significant text
    const rect = region.getBoundingClientRect();
    if (rect.bottom > window.innerHeight * 0.7 && region.innerText.length > 0) {
      return region;
    }
  }

  // 3. Last resort: look for elements with specific height/position patterns
  // Google Meet captions are usually in a container that takes up most of the width at the bottom
  const divs = document.querySelectorAll('div');
  for (const div of divs) {
    if (div.innerText.length > 10 && div.innerText.length < 500) {
      const rect = div.getBoundingClientRect();
      if (rect.bottom > window.innerHeight * 0.8 && rect.width > window.innerWidth * 0.5) {
        return div;
      }
    }
  }

  return null;
}

const observer = new MutationObserver((mutations) => {
  if (!captionContainer || !document.contains(captionContainer)) {
    captionContainer = findCaptionContainer();
  }

  if (captionContainer) {
    const text = captionContainer.innerText.trim();
    
    // Google Meet often updates the same node. 
    // We want to capture the "finalized" text or significant changes.
    if (text && text !== lastText && text.length > 5) {
      // Deduplication: if the new text starts with the old text, it's an update
      // We only send the whole thing if it's a "new" sentence or significant addition
      if (!text.startsWith(lastText) || text.length > lastText.length + 20) {
        lastText = text;
        
        // Find speaker (usually a sibling or parent with specific class)
        let speaker = 'Speaker';
        const speakerEl = captionContainer.closest('div')?.querySelector('[data-sender-name]');
        if (speakerEl) {
          speaker = speakerEl.getAttribute('data-sender-name');
        }

        chrome.runtime.sendMessage({
          type: 'NEW_CAPTION',
          speaker: speaker,
          text: text
        });
      }
    }
  }
});

observer.observe(document.body, {
  childList: true,
  subtree: true,
  characterData: true
});

// Periodic re-check for container
setInterval(() => {
  if (!captionContainer) {
    captionContainer = findCaptionContainer();
    if (captionContainer) console.log('ConvoCatalyst: Caption container found!');
  }
}, 3000);
