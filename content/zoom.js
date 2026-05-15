// content/zoom.js

console.log('ConvoCatalyst: Zoom script loaded.');

let lastText = '';

const observer = new MutationObserver((mutations) => {
  // Zoom Web Client captions
  // This is highly variable, but common selectors include .caption-content or similar
  const captionContainer = document.querySelector('.cc-box') || document.querySelector('.caption-window');
  
  if (captionContainer) {
    const textElement = captionContainer.querySelector('.caption-text') || captionContainer;
    const text = textElement.innerText.trim();
    
    if (text && text !== lastText) {
      lastText = text;
      
      chrome.runtime.sendMessage({
        type: 'NEW_CAPTION',
        speaker: 'Zoom Speaker', // Speaker detection is harder on Zoom web
        text: text
      });
    }
  }
});

observer.observe(document.body, {
  childList: true,
  subtree: true
});
