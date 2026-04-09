# 👻 GhostShare

### P2P Secure File Transfer with Liquid Physics

GhostShare is a cutting-edge, browser-to-browser file sharing utility that eliminates the need for central servers. Using WebRTC for direct signaling and a "Liquid" physics-based UI, it provides a seamless, secure, and visually stunning experience for transferring private data.

---

## ⚠️ The Problem
In today's digital landscape, "sharing a file" usually means:
1.  **Uploading** it to a cloud provider (Google Drive, WeTransfer, etc.).
2.  **Storing** it on their servers (giving them access to your data).
3.  **Downloading** it on another device.

This process is **slow** (limited by upload/download double-handling), **insecure** (vulnerable to server breaches), and **invades privacy** (data is indexed by corporations).

## 💡 Our Proposed Solution: GhostShare
GhostShare proposes a **Direct-to-Peer** model:
- **No Servers**: Files never touch a server. They flow directly from one browser's memory to another's.
- **Zero-Handling**: Since there's no intermediate storage, there's no "uploading" or "downloading" from a cloud. It's a live stream of data.
- **Privacy First**: Encrypted by default via WebRTC (DTLS/SRTP), ensuring that only the sender and receiver can ever access the bits.
- **Liquid Experience**: A physics-based drag-and-drop zone that makes the abstract concept of "moving data" feel tangible and fluid.

---

## ✨ Features
-   🚀 **WebRTC P2P**: High-speed, low-latency direct data channel.
-   💧 **Liquid Physics UI**: A custom Canvas-based metaball engine for a unique "gooey" drag-and-drop experience.
-   🛡️ **End-to-End Encryption**: Secure by design through browser-native encryption.
-   🌓 **Premium Dark Mode**: High-contrast, glassmorphism-inspired design with grainy gradients.
-   📦 **Batch Transfers**: Support for multiple files in a single session.
-   ⚡ **Zero Setup**: No accounts, no logins, no extensions. Just a URL and a Peer ID.

---

## 🛠️ Technical Stack
-   **Core**: Vite + Vanilla JavaScript (ESM)
-   **Networking**: [PeerJS](https://peerjs.com/) (WebRTC Wrapper)
-   **Graphics**: HTML5 Canvas + SVG Filters (for the Liquid Effect)
-   **Styling**: Vanilla CSS3 (Custom Properties, Flexbox, Gradients)
-   **Typography**: Google Fonts (Outfit)

---

## 🚀 Getting Started

### Prerequisites
-   [Node.js](https://nodejs.org/) (v16+)
-   [npm](https://www.npmjs.com/)

### Installation
1.  **Clone the repository**:
    ```bash
    git clone https://github.com/your-username/GhostShare.git
    cd GhostShare
    ```

2.  **Install dependencies**:
    ```bash
    npm install
    ```

3.  **Start the development server**:
    ```bash
    npm run dev
    ```

4.  **Open the App**:
    Navigate to `http://localhost:5173` in two different browser windows or on different devices.

---

## 📖 Documentation & Architecture

### 1. Peer-to-Peer Signaling
GhostShare uses **PeerJS** to handle the signaling process. Each user is assigned a unique UUID. When User A enters User B's ID, a WebRTC DataChannel is established. PeerJS handles the STUN/TURN traversal to ensure connections work even across complex NAT configurations.

### 2. Liquid Physics Engine
The "Liquid Zone" is a 2D particle simulation.
-   **Blobs**: Circles with velocity, friction, and attraction vectors.
-   **Gooey Filter**: An SVG filter (`feGaussianBlur` + `feColorMatrix`) applied to the canvas, merging overlapping particles into a single fluid shape.
-   **Reactivity**: Blobs are attracted to the cursor and react to drag events, expanding and contracting based on the file-sharing state.

### 3. Progressive File Chunking
To prevent browser memory crashes with large files, GhostShare uses a chunking strategy:
1.  File is read into an `ArrayBuffer`.
2.  Sliced into 16KB-64KB chunks.
3.  Each chunk is tagged with an ID and index.
4.  Sent over the WebRTC data channel.
5.  Reassembled into a `Blob` on the receiver side for local download.

---

## 🤝 Contributing
Feel free to fork this project, open issues, or submit PRs. Let's make the internet more private together!

## 📜 License
MIT License. Just give credit where credit is due. 👻

---
*Created with ❤️ for the future of secure sharing.*
