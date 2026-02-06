# 🚀 Applicant Data Scraper

[![Chrome Extension](https://img.shields.io/badge/Platform-Chrome-blue.svg)](https://developer.chrome.com/docs/extensions/)
[![Version](https://img.shields.io/badge/Version-1.0-green.svg)](#)
[![License](https://img.shields.io/badge/License-MIT-purple.svg)](#)

A powerful and efficient Chrome Extension designed to automate the process of collecting applicant information from professional platforms. Streamline your recruitment workflow by extracting data directly into CSV format with just a few clicks.

---

## ✨ Key Features

- **🤖 Intelligent Auto-Extraction**: Automatically identifies and parses applicant details like Name, Phone, Age, and Experience.
- **⚡ Turbo Mode**: A high-speed, sequential field selection mode for manual mapping when auto-detection needs assistance.
- **📊 CSV Export**: Instantly download your collected data into a clean, structured CSV file.
- **🧹 Easy Data Management**: One-click clear function to reset your workspace.
- **🎯 Precision Inspector**: Hover and click elements to manually map data fields with visual feedback.

---

## 🛠️ Installation (Developer Mode)

1. **Download/Clone** this repository to your local machine.
2. Open Google Chrome and navigate to `chrome://extensions/`.
3. Enable **"Developer mode"** in the top right corner.
4. Click **"Load unpacked"**.
5. Select the project folder (`applicant_scraper`).
6. The "Applicant Data Scraper" icon should now appear in your extension toolbar.

---

## 🚀 How to Use

### 1. Auto Extraction
- Navigate to an applicant's profile page.
- The extension will automatically attempt to find and extract data.
- Check the floating UI to see the captured fields.

### 2. Manual Mapping (Turbo Mode)
- If auto-extraction misses a field, click the **"Turbo Mode"** button.
- Follow the banner instructions: click on the elements corresponding to the requested fields (Name, Phone, etc.).
- Right-click to skip a field if it's not available.

### 3. Downloading Data
- Click the extension icon in the toolbar to open the popup.
- View the current number of rows collected.
- Click **"Download CSV"** to save your report.

---

## 📂 Project Structure

- `manifest.json`: Extension configuration and permissions.
- `content.js`: The engine that handles scraping and UI overlays.
- `popup.html/js`: The toolbar interface for management and export.
- `styles.css`: Visual styling for the overlay and feedback elements.

---

## 🤝 Contributing

Contributions are welcome! If you have suggestions for new extractors or UI improvements, feel free to open an issue or submit a pull request.

---

## 📄 License

This project is licensed under the MIT License.

---

<p align="center">
  Made with ❤️ for recruiters everywhere.
</p>
