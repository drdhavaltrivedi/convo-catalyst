// content/teams.js

console.log('ConvoCatalyst: MS Teams script loaded.');

let lastText = '';
let captionContainer = null;

function findCaptionContainer() {
  // Teams captions are usually in a container with aria-live="polite" and specific classes
  return document.querySelector('.f-ui-library-item-message-content') || 
         document.querySelector('[data-ui-test-id="caption-text"]') ||
         document.querySelector('.ui-chat__message-content');
}

const observer = new MutationObserver((mutations) => {
  if (!captionContainer || !document.contains(captionContainer)) {
    captionContainer = findCaptionContainer();
  }

  if (captionContainer) {
    const text = captionContainer.innerText.trim();
    if (text && text !== lastText && text.length > 5) {
      lastText = text;
      chrome.runtime.sendMessage({
        type: 'NEW_CAPTION',
        speaker: 'Participant',
        text: text
      });
    }
  }
});

observer.observe(document.body, {
  childList: true,
  subtree: true,
  characterData: true
});

setInterval(() => {
  if (!captionContainer) captionContainer = findCaptionContainer();
}, 5000);
