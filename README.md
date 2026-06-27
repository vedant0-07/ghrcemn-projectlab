# GHRCEMN ETC Project Lab — IoT Dashboard

**G H Raisoni College of Engineering & Management, Nagpur**  
**Department of Electronics & Telecommunication Engineering**  
**Project Lab — Room No. B-313**  
**Lab Faculty:** Prof. Sanket Kasturiwala  
**Developed by:** Vedant Khorgade

---

## 📁 Folder Structure

```
ghrcemn-projectlab/
│
├── index.html              ← Landing / Home page
├── dashboard.html          ← Live IoT Dashboard
├── projects.html           ← All projects listing
├── faculty.html            ← Faculty page
├── about.html              ← About the lab
├── add-channel.html        ← Add new ThingSpeak channel (4-step wizard)
├── channel-detail.html     ← Individual channel live view
│
├── assets/
│   ├── logo/              ← Place college logo here (logo-placeholder.png)
│   ├── images/
│   └── favicon.ico
│
├── css/
│   ├── main.css           ← Global styles, CSS variables, reset, utilities
│   ├── navbar.css         ← Navigation bar styles
│   ├── dashboard.css      ← Dashboard & channel card styles
│   ├── charts.css         ← Chart/graph area styles
│   ├── forms.css          ← Add channel form & wizard styles
│   ├── faculty.css        ← Faculty & team section styles
│   ├── footer.css         ← Footer styles
│   └── responsive.css     ← All media queries (mobile, tablet, desktop)
│
├── js/
│   ├── utils.js           ← UUID, time formatting, DOM helpers, toast, CSV export
│   ├── storage.js         ← localStorage CRUD for channels
│   ├── thingspeak.js      ← ThingSpeak API fetch, auto-refresh manager
│   ├── charts.js          ← Chart.js initialization & rendering
│   ├── main.js            ← Navbar, animations, page-router init
│   ├── dashboard.js       ← Dashboard page logic
│   ├── channel-detail.js  ← Channel detail page logic
│   └── add-channel.js     ← 4-step wizard form logic
│
└── README.md
```

---

## 🚀 How to Run Locally

### Option 1 — Direct Open (Simplest)
Just double-click `index.html` in your file manager to open in your browser.

> ⚠️ **CORS Note:** ThingSpeak API calls work directly in the browser. No backend needed.
> The app is fully static — no Node.js, no build step, no server required.

### Option 2 — Local Dev Server (Recommended for development)
If you have **VS Code** with the **Live Server** extension:
1. Right-click `index.html` → **"Open with Live Server"**

Or use Python's built-in HTTP server:
```bash
# Navigate to project folder first
cd ghrcemn-projectlab

# Python 3
python -m http.server 8080

# Then open: http://localhost:8080
```

Or use Node.js `http-server`:
```bash
npx -y http-server . -p 8080
# Then open: http://localhost:8080
```

---

## ➕ How to Add a ThingSpeak Channel

1. Open the app and click **"Add Project"** in the navbar or Dashboard
2. **Step 1 — Project Info:** Enter project name, description, and batch/group
3. **Step 2 — ThingSpeak Config:**
   - Go to [ThingSpeak.com](https://thingspeak.com), open your channel
   - Copy the **Channel ID** (numeric, found in Channel Settings)
   - Copy the **Read API Key** (found under API Keys tab)
   - Set number of fields (1–8) and refresh interval
4. **Step 3 — Display Settings:** Set field labels, chart type, and accent color
5. **Step 4 — Preview & Confirm:** Click "Test Connection" to verify, then "Save Channel"

> All data is stored in your browser's `localStorage` — no backend, no account needed.

---

## 📊 ThingSpeak API Used

| Purpose | Endpoint |
|---------|----------|
| Fetch feeds | `GET https://api.thingspeak.com/channels/{ID}/feeds.json?api_key={KEY}&results={N}` |
| Channel info | `GET https://api.thingspeak.com/channels/{ID}.json?api_key={KEY}` |

- Auto-refresh every 15 seconds (configurable per channel)
- Handles: 401 (invalid key), 404 (not found), network errors, empty feeds

---

## 💾 Data Storage Schema

Channels are stored in `localStorage` under key `ghrcemn_channels`:

```json
[
  {
    "id": "uuid-v4",
    "name": "Smart Weather Station",
    "description": "Monitors temperature, humidity, pressure",
    "channelId": "2345678",
    "apiKey": "XXXXXXXXXXXXXXXX",
    "fieldCount": 3,
    "fieldLabels": ["Temperature (°C)", "Humidity (%)", "Pressure (hPa)"],
    "chartType": "line",
    "refreshInterval": 15,
    "accentColor": "#6a0dad",
    "batch": "2024-25 | Group A",
    "addedAt": "2025-01-15T10:30:00.000Z",
    "updatedAt": "2025-01-15T10:30:00.000Z",
    "lastFetch": "2025-01-15T10:45:00.000Z",
    "status": "active"
  }
]
```

---

## 🌐 Deploy on GitHub Pages

1. Create a new GitHub repository (e.g., `ghrcemn-iot-dashboard`)
2. Push all files to the `main` branch
3. Go to **Settings → Pages → Source → Branch: main / folder: / (root)**
4. GitHub will give you a URL like: `https://yourusername.github.io/ghrcemn-iot-dashboard/`

> ✅ Works perfectly on GitHub Pages — purely static, no build step needed.

---

## 🌐 Deploy on Netlify

### Method 1 — Drag & Drop (Easiest)
1. Go to [netlify.com/drop](https://app.netlify.com/drop)
2. Drag your entire `ghrcemn-projectlab/` folder into the browser
3. Done! Netlify gives you a live URL instantly.

### Method 2 — Netlify CLI
```bash
npm install -g netlify-cli
netlify deploy --dir=. --prod
```

---

## 🎨 Tech Stack

| Technology | Purpose |
|-----------|---------|
| HTML5, CSS3 | Structure and styling |
| Vanilla JavaScript (ES6+) | All logic, no frameworks |
| [Chart.js 4.4](https://www.chartjs.org/) | Data visualization |
| [Font Awesome 6](https://fontawesome.com/) | Icons |
| [Google Fonts (Poppins + Inter)](https://fonts.google.com/) | Typography |
| ThingSpeak REST API | IoT data source |
| localStorage | Client-side data persistence |

---

## 📱 Browser Support
- Chrome 80+, Firefox 75+, Safari 13+, Edge 80+
- Fully responsive: Mobile, Tablet, Desktop

---

## 📄 License
© 2025 ETC Department GHRCEMN  
G H Raisoni College of Engineering & Management, Nagpur  
Project Lab — Room No. B-313 | Department of Electronics & Telecommunication Engineering  
Developed by **Vedant Khorgade**
