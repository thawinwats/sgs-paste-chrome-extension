# SGS Copy Paste Automation Chrome Extension

A Chrome extension that automates copy and paste operations for SGS (Singapore Government Services) applications.

## Features

- Automated copy and paste functionality
- Clipboard integration
- Active tab scripting capabilities
- React-based popup interface

## Manual Installation Guide

### Prerequisites

- Google Chrome browser
- Node.js (for development)
- npm or bun package manager

### Development Setup

1. **Clone or download the repository**
   ```bash
   git clone <repository-url>
   cd sgs-paste-chrome-extension
   ```

2. **Install dependencies**
   ```bash
   npm install
   # or
   bun install
   ```

3. **Build the extension**
   ```bash
   npm run build
   # or
   bun run build
   ```

### Installing in Chrome

1. **Open Chrome Extensions Page**
   - Open Google Chrome
   - Navigate to `chrome://extensions/`
   - Or go to Menu → More Tools → Extensions

2. **Enable Developer Mode**
   - Toggle the "Developer mode" switch in the top-right corner
   - This will reveal additional options for loading unpacked extensions

3. **Load the Extension**
   - Click "Load unpacked" button
   - Navigate to your project directory
   - Select the `dist` or `build` folder (created after building)
   - Click "Select Folder"

4. **Verify Installation**
   - The extension should now appear in your extensions list
   - You should see "SGS Copy Paste Automation" with version 1.0
   - The extension icon should appear in your Chrome toolbar

### Using the Extension

1. **Access the Extension**
   - Click on the extension icon in the Chrome toolbar
   - This will open the popup interface

2. **Permissions**
   - The extension requires permissions for:
     - Active tab access
     - Clipboard reading
     - Script injection

3. **Usage**
   - Navigate to the SGS application where you want to use the automation
   - Use the extension popup to control copy/paste operations

### Development

- **Development server**: `npm run dev` or `bun run dev`
- **Build for production**: `npm run build` or `bun run build`
- **Lint code**: `npm run lint` or `bun run lint`
- **Preview build**: `npm run preview` or `bun run preview`

### Troubleshooting

- **Extension not loading**: Make sure you're selecting the `dist` or `build` folder, not the root project folder
- **Permissions denied**: Check that Developer mode is enabled
- **Build errors**: Ensure all dependencies are installed with `npm install`
- **Extension not working**: Check the browser console for error messages

### Updating the Extension

1. Make your code changes
2. Run `npm run build` to rebuild
3. Go to `chrome://extensions/`
4. Click the refresh icon on your extension card
5. The extension will reload with your changes

### Manifest Details

- **Manifest Version**: 3
- **Permissions**: activeTab, clipboardRead, scripting
- **Popup**: index.html (React-based interface)

### Security Note

This extension requires clipboard access and can inject scripts into active tabs. Only install extensions from trusted sources and review the permissions before installation.
