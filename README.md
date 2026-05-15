# ConvoCatalyst 🚀
### Your AI-Powered Meeting Strategic Assistant

ConvoCatalyst is a premium Chrome Extension designed to enhance professional conversations on **Google Meet**, **Zoom**, and **Microsoft Teams**. It captures live transcripts and utilizes **Gemini 1.5 Flash** to provide strategic "Nudges," requirement gathering suggestions, and high-level conversation restarts.

---

## ✨ Features

### 🧠 Strategic Intelligence
- **Deep Memory Context**: Passes the last 20 messages to AI for context-aware suggestions.
- **Role Presets**: Specialized modes for **CEO** (Visionary), **Product Strategist** (Requirements), and **Claude Expert** (Analytical).
- **Auto-Pilot Mode**: Automatically generates conversation-restarting questions after 30 seconds of silence.

### 🛠️ Interactive Tools
- **Searchable Live Transcript**: Real-time keyword filtering of the meeting conversation.
- **Action Item Tracker**: Interactive checkboxes for tasks detected by AI.
- **One-Click Export**: Download the entire meeting transcript as a formatted `.txt` file.

### 🎨 Premium UI/UX
- **Glassmorphism Design**: Modern "Dark Glass" aesthetic with smooth transitions.
- **Resizable Containers**: Vertically adjustable sections to fit your focus.
- **Live Status Indicator**: Visual feedback when the extension is capturing data.

---

## 🚀 User Flow

1. **Setup**: Install the extension and enter your **Gemini API Key** in the settings (⚙️).
2. **Start Meeting**: Join a Google Meet, Zoom, or Teams call.
3. **Activate**: Open the ConvoCatalyst side panel from the extension toolbar.
4. **Enable Captions**: Ensure **Captions (CC)** are turned ON in your meeting platform.
5. **Engage**:
   - Watch **AI Nudges** appear as the conversation progresses.
   - Use **Search** to find earlier points in the call.
   - Check off **Action Items** as they are agreed upon.
   - Click **Generate Continue Prompt** if the conversation stalls.
6. **Documentation**: At the end of the call, click the **Download (📥)** button to save the transcript.

---

## 🛠️ Installation (Developer Mode)

1. Clone or download this repository.
2. Open Chrome and navigate to `chrome://extensions/`.
3. Toggle **Developer mode** (top right).
4. Click **Load unpacked**.
5. Select the `convo-catalyst` directory.

---

## 🔒 Privacy & Security

- **Local Storage**: Your API Key and settings are stored locally in your browser (`chrome.storage.local`).
- **No Data Collection**: ConvoCatalyst does not store your transcripts or meeting data on any external servers (except for the direct call to the Gemini API).
- **Context-Aware**: The extension only activates on supported meeting domains.

---

## 📄 License
MIT License - Developed for Professional Excellence.
