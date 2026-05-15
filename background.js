// background.js

const SUPPORTED_DOMAINS = [
  'meet.google.com',
  'zoom.us',
  'teams.microsoft.com'
];

function isMeetingPlatform(url) {
  if (!url) return false;
  return SUPPORTED_DOMAINS.some(domain => url.includes(domain));
}

// Enable/Disable the side panel based on URL
chrome.tabs.onUpdated.addListener(async (tabId, info, tab) => {
  if (!tab.url) return;
  
  if (isMeetingPlatform(tab.url)) {
    await chrome.sidePanel.setOptions({
      tabId,
      path: 'sidepanel.html',
      enabled: true
    });
  } else {
    await chrome.sidePanel.setOptions({
      tabId,
      enabled: false
    });
  }
});

// Enable the side panel on click of the extension icon (only on supported sites)
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((error) => console.error(error));

// Listen for messages from content scripts
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'NEW_CAPTION') {
    chrome.runtime.sendMessage(message).catch(() => {});
  }
});

console.log('ConvoCatalyst background worker initialized.');
