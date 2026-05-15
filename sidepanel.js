// sidepanel.js

const transcriptContainer = document.getElementById('transcript-container');
const transcriptSearch = document.getElementById('transcript-search');
const nudgesContainer = document.getElementById('nudges-container');
const actionsListContainer = document.getElementById('actions-list-container');
const actionsList = document.getElementById('actions-list');
const clearBtn = document.getElementById('clear-transcript');
const downloadBtn = document.getElementById('download-transcript');
const followupBtn = document.getElementById('generate-followup');

// Settings Elements
const toggleSettingsBtn = document.getElementById('toggle-settings');
const settingsPanel = document.getElementById('settings-panel');
const geminiKeyInput = document.getElementById('gemini-key');
const promptPresetSelect = document.getElementById('prompt-preset');
const systemPromptInput = document.getElementById('system-prompt');
const autoPilotCheckbox = document.getElementById('auto-pilot');
const saveSettingsBtn = document.getElementById('save-settings');
const statusText = document.querySelector('.status-text');

let fullTranscript = [];
let silenceTimer = null;
let lastCapturedText = '';
let userSettings = {
  geminiKey: '',
  systemPrompt: 'You are a helpful assistant assisting in a meeting.',
  preset: 'custom',
  autoPilot: true // New default: automatic generation
};

const ROLE_PRESETS = {
  custom: '',
  ceo: 'You are a visionary CEO. Your goal is to identify strategic opportunities, ask high-level questions about market fit, and ensure the conversation stays focused on long-term value. Suggest questions that challenge the team to think bigger.',
  product: 'You are a Product Strategist expert in requirement gathering. Your goal is to identify missing requirements, potential user friction points, and technical feasibility. Suggest questions that help clarify product specifications.',
  claude: 'You are an advanced AI expert with the analytical skills of Claude. Provide deep, multi-layered insights and suggest precise questions that reveal hidden complexities in the conversation.'
};

// Load settings on init
if (typeof chrome !== 'undefined' && chrome.storage) {
  chrome.storage.local.get(['geminiKey', 'systemPrompt', 'preset', 'autoPilot'], (result) => {
    if (result.geminiKey) {
      userSettings.geminiKey = result.geminiKey;
      geminiKeyInput.value = result.geminiKey;
    }
    if (result.systemPrompt) {
      userSettings.systemPrompt = result.systemPrompt;
      systemPromptInput.value = result.systemPrompt;
    }
    if (result.preset) {
      userSettings.preset = result.preset;
      promptPresetSelect.value = result.preset;
    }
    if (result.hasOwnProperty('autoPilot')) {
      userSettings.autoPilot = result.autoPilot;
      autoPilotCheckbox.checked = result.autoPilot;
    }
  });
}

// Settings Handlers
toggleSettingsBtn.addEventListener('click', () => {
  settingsPanel.classList.toggle('hidden');
});

promptPresetSelect.addEventListener('change', (e) => {
  const preset = e.target.value;
  if (preset !== 'custom') {
    systemPromptInput.value = ROLE_PRESETS[preset];
  }
});

saveSettingsBtn.addEventListener('click', () => {
  const settings = {
    geminiKey: geminiKeyInput.value.trim(),
    systemPrompt: systemPromptInput.value.trim(),
    preset: promptPresetSelect.value,
    autoPilot: autoPilotCheckbox.checked
  };

  if (typeof chrome !== 'undefined' && chrome.storage) {
    chrome.storage.local.set(settings, () => {
      userSettings = settings;
      settingsPanel.classList.add('hidden');
      console.log('Settings saved');
    });
  } else {
    userSettings = settings;
    settingsPanel.classList.add('hidden');
  }
});

// Section Collapse Logic
document.querySelectorAll('.section-header.clickable').forEach(header => {
  header.addEventListener('click', (e) => {
    // Don't collapse if clicking a button inside the header
    if (e.target.closest('button') && !e.target.closest('.collapse-btn')) return;
    
    const section = header.closest('.section');
    section.classList.toggle('collapsed');
  });
});

// Listen for messages from background script
if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === 'NEW_CAPTION') {
      // Basic deduplication in side panel
      if (message.text !== lastCapturedText) {
        lastCapturedText = message.text;
        addTranscriptEntry(message.speaker, message.text);
        processForAI(message.text);
        resetSilenceTimer();
        
        // Visual indicator
        if (statusText) {
          statusText.innerText = 'Active';
          statusText.parentElement.style.background = 'rgba(34, 197, 94, 0.2)';
        }
      }
    }
  });
} else {
  console.log('Running in demo mode (no chrome.runtime)');
}

function resetSilenceTimer() {
  if (!userSettings.autoPilot) return;
  
  if (silenceTimer) clearTimeout(silenceTimer);
  
  // If silence lasts more than 30 seconds, auto-generate suggestions
  silenceTimer = setTimeout(() => {
    console.log('Silence detected. Generating automatic suggestions...');
    if (fullTranscript.length > 0) {
      triggerAutoFollowup();
    }
  }, 30000);
}

async function triggerAutoFollowup() {
  // Use the same logic as the manual followup button but without UI blocking
  if (userSettings.geminiKey) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${userSettings.geminiKey}`;
    const context = fullTranscript.slice(-10).map(m => `${m.speaker}: ${m.text}`).join('\n');
    
    const prompt = `
      ${userSettings.systemPrompt}
      
      There has been a silence in the meeting. Based on the conversation so far:
      ${context}
      
      Suggest one single, extremely powerful question to restart the conversation or probe deeper into the requirements.
      Format: Strategic Question: [Content]
    `;

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
      });
      const data = await response.json();
      const aiResponse = data.candidates[0].content.parts[0].text;
      
      const [type, content] = aiResponse.split(':');
      displayAINudge(type.trim() || 'Auto-Catalyst', content.trim());
    } catch (error) {
      console.error('Auto-Followup Error:', error);
    }
  }
}

function addTranscriptEntry(speaker, text) {
  // Remove placeholder if present
  if (transcriptContainer.querySelector('.nudge-placeholder')) {
    transcriptContainer.innerHTML = '';
  }

  const entry = document.createElement('div');
  entry.className = 'transcript-entry';
  entry.innerHTML = `<span class="speaker">${speaker || 'Speaker'}:</span><span class="text">${text}</span>`;
  
  transcriptContainer.appendChild(entry);
  transcriptContainer.scrollTop = transcriptContainer.scrollHeight;
  
  fullTranscript.push({ speaker, text });
}

// AI Logic
async function processForAI(text) {
  // Always check for action items locally first (faster)
  const lowerText = text.toLowerCase();
  if (lowerText.includes('i will') || lowerText.includes('need to') || lowerText.includes('action item')) {
    addActionItem(text);
  }

  // If we have a Gemini key, use the real API for strategic nudges
  if (userSettings.geminiKey) {
    // Only call API if we have enough context or a "significant" update
    // For demo/simplicity, we call it if text > 50 chars and random chance
    if (text.length > 40 && Math.random() > 0.6) {
      callGeminiAPI(text);
    }
  } else {
    // Fallback to mock logic
    if (text.length > 30 && Math.random() > 0.7) {
      generateMockNudge(text);
    }
  }
}

async function callGeminiAPI(latestText) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${userSettings.geminiKey}`;
  
  // Prepare larger context (last 20 messages for better "memory")
  const context = fullTranscript.slice(-20).map(m => `${m.speaker}: ${m.text}`).join('\n');

  const prompt = `
    ${userSettings.systemPrompt}
    
    Overall Meeting Context (Last 20 messages):
    ${context}
    
    The speaker JUST said: "${latestText}"
    
    Based on the ENTIRE context above, provide a single, short, high-impact "Nudge" for the user. 
    It should be one of:
    1. A strategic question to ask.
    2. A suggestion for a requirement to gather.
    3. A critical insight.
    
    Format: [Type]: [Content]
  `;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }]
      })
    });

    const data = await response.json();
    const aiResponse = data.candidates[0].content.parts[0].text;
    
    const [type, ...contentArr] = aiResponse.split(':');
    const content = contentArr.join(':').trim();
    
    displayAINudge(type.trim() || 'Insight', content);
  } catch (error) {
    console.error('Gemini API Error:', error);
  }
}

function displayAINudge(type, content) {
  const placeholder = nudgesContainer.querySelector('.nudge-placeholder');
  if (placeholder) placeholder.remove();

  const card = document.createElement('div');
  card.className = 'nudge-card';
  card.innerHTML = `
    <div class="nudge-type">${type}</div>
    <div class="nudge-content">${content}</div>
  `;
  
  nudgesContainer.prepend(card);
  if (nudgesContainer.children.length > 8) nudgesContainer.lastElementChild.remove();
}

// Search Logic
transcriptSearch.addEventListener('input', (e) => {
  const query = e.target.value.toLowerCase();
  const entries = transcriptContainer.querySelectorAll('.transcript-entry');
  
  entries.forEach(entry => {
    const text = entry.innerText.toLowerCase();
    if (text.includes(query)) {
      entry.style.display = 'block';
    } else {
      entry.style.display = 'none';
    }
  });
});

function addActionItem(text) {
  const emptyState = actionsList.querySelector('.empty-state');
  if (emptyState) emptyState.remove();

  const li = document.createElement('li');
  li.className = 'action-item';
  const cleanText = text.replace(/i will|need to|we should|action item/gi, '').trim();
  
  li.innerHTML = `
    <input type="checkbox" class="action-checkbox">
    <span class="action-text">${cleanText || text}</span>
  `;
  
  actionsList.appendChild(li);
}

function generateMockNudge(context) {
  // Clear placeholder
  const placeholder = nudgesContainer.querySelector('.nudge-placeholder');
  if (placeholder) placeholder.remove();

  const nudges = [
    { type: 'Follow-up', content: 'Ask about the timeline for this specific milestone.' },
    { type: 'Clarity', content: 'This sounds like a key decision point. Should we summarize the consensus?' },
    { type: 'Insight', content: 'Mention the budget implications of this approach.' },
    { type: 'Engagement', content: 'Try asking "What does everyone else think about this?"' }
  ];

  const nudge = nudges[Math.floor(Math.random() * nudges.length)];
  
  const card = document.createElement('div');
  card.className = 'nudge-card';
  card.innerHTML = `
    <div class="nudge-type">${nudge.type}</div>
    <div class="nudge-content">${nudge.content}</div>
  `;
  
  nudgesContainer.prepend(card);
  
  // Keep only last 5 nudges
  if (nudgesContainer.children.length > 5) {
    nudgesContainer.lastElementChild.remove();
  }
}

clearBtn.addEventListener('click', () => {
  if (confirm('Are you sure you want to clear the transcript?')) {
    transcriptContainer.innerHTML = '<div class="nudge-placeholder">Transcript cleared.</div>';
    fullTranscript = [];
  }
});

downloadBtn.addEventListener('click', () => {
  if (fullTranscript.length === 0) {
    alert('Transcript is empty.');
    return;
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `meeting-transcript-${timestamp}.txt`;
  
  let content = "Meeting Transcript - Generated by ConvoCatalyst\n";
  content += "===============================================\n\n";
  
  fullTranscript.forEach(entry => {
    content += `[${entry.speaker}]: ${entry.text}\n\n`;
  });

  const blob = new Blob([content], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
});

followupBtn.addEventListener('click', async () => {
  const btn = followupBtn;
  const originalText = btn.innerHTML;
  
  btn.innerHTML = '<span>✨</span> Analyzing...';
  btn.disabled = true;

  if (userSettings.geminiKey) {
    // Real API call for follow-up
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${userSettings.geminiKey}`;
    const context = fullTranscript.slice(-10).map(m => `${m.speaker}: ${m.text}`).join('\n');
    
    const prompt = `
      ${userSettings.systemPrompt}
      
      The conversation just stalled. Based on the last 10 messages:
      ${context}
      
      Generate 3 short, powerful questions I can ask to continue the conversation in a strategic way (CEO/Product Strategist level).
      Provide ONLY the questions, one per line.
    `;

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
      });
      const data = await response.json();
      const aiResponse = data.candidates[0].content.parts[0].text;
      
      const questions = aiResponse.split('\n').filter(q => q.trim().length > 0).slice(0, 3);
      
      questions.forEach(q => {
        const card = document.createElement('div');
        card.className = 'nudge-card';
        card.style.borderLeftColor = '#a855f7';
        card.innerHTML = `
          <div class="nudge-type" style="color: #a855f7">Strategic Question</div>
          <div class="nudge-content">${q}</div>
        `;
        nudgesContainer.prepend(card);
      });

    } catch (error) {
      console.error('Followup API Error:', error);
    }
  } else {
    // Mock AI call
    setTimeout(() => {
      const suggestions = [
        "Could you elaborate more on the technical constraints?",
        "How does this align with our quarterly goals?",
        "What are the next steps for the team to stay on track?"
      ];
      const pick = suggestions[Math.floor(Math.random() * suggestions.length)];
      
      const card = document.createElement('div');
      card.className = 'nudge-card';
      card.style.borderLeftColor = '#a855f7';
      card.innerHTML = `
        <div class="nudge-type" style="color: #a855f7">Continue Prompt</div>
        <div class="nudge-content">Try saying: "<i>${pick}</i>"</div>
      `;
      nudgesContainer.prepend(card);
    }, 1500);
  }
  
  btn.innerHTML = originalText;
  btn.disabled = false;
});
