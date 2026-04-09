import './style.css';
import { Peer } from 'peerjs';

// --- UI Elements ---
const myIdEl = document.getElementById('my-id');
const remoteIdInput = document.getElementById('remote-id');
const connectBtn = document.getElementById('connect-btn');
const statusBadge = document.getElementById('status-badge');
const copyIdBtn = document.getElementById('copy-id-btn');
const liquidZone = document.getElementById('liquid-zone');
const fileInput = document.getElementById('file-input');
const transferList = document.getElementById('transfer-list');
const canvas = document.getElementById('liquid-canvas');
const ctx = canvas.getContext('2d');

// --- State ---
let peer;
let connections = {};
const blobs = []; // For liquid physics

// --- PeerJS Logic ---
function initPeer() {
  peer = new Peer({
    debug: 2
  });

  peer.on('open', (id) => {
    myIdEl.textContent = id;
    statusBadge.textContent = 'Online';
    statusBadge.classList.add('online');
    console.log('My peer ID is: ' + id);
  });

  peer.on('connection', (conn) => {
    setupConnection(conn);
  });

  peer.on('error', (err) => {
    console.error(err);
    statusBadge.textContent = 'Error';
    statusBadge.classList.remove('online');
  });
}

function setupConnection(conn) {
  conn.on('open', () => {
    console.log('Connected to: ' + conn.peer);
    connections[conn.peer] = conn;
    notify(`Connected to ${conn.peer.substring(0, 6)}...`);
  });

  conn.on('data', (data) => {
    handleIncomingData(data, conn);
  });

  conn.on('close', () => {
    delete connections[conn.peer];
    notify('Connection closed');
  });
}

function connectToPeer() {
  const remoteId = remoteIdInput.value.trim();
  if (!remoteId) return;
  
  const conn = peer.connect(remoteId);
  setupConnection(conn);
}

// --- File Handling ---
function handleIncomingData(data, conn) {
  if (data.type === 'file-start') {
    createTransferItem(data.id, data.name, data.size, 'download');
  } else if (data.type === 'file-chunk') {
    updateTransferProgress(data.id, data.chunk, data.totalChunks, data.data);
  }
}

const activeTransfers = {};

function createTransferItem(id, name, size, mode) {
  const item = document.createElement('div');
  item.className = 'transfer-item';
  item.id = `transfer-${id}`;
  item.innerHTML = `
    <div class="transfer-info">
      <span>${mode === 'upload' ? 'Sending' : 'Receiving'}: ${name}</span>
      <span class="percentage">0%</span>
    </div>
    <div class="progress-bar">
      <div class="progress-fill"></div>
    </div>
  `;
  transferList.prepend(item);
  
  activeTransfers[id] = {
    name,
    size,
    mode,
    chunks: [],
    receivedSize: 0,
    element: item
  };
}

function updateTransferProgress(id, chunkIdx, totalChunks, data) {
  const transfer = activeTransfers[id];
  if (!transfer) return;

  transfer.chunks[chunkIdx] = data;
  transfer.receivedSize += data.byteLength || data.size || 0;
  
  const progress = Math.round((transfer.chunks.filter(Boolean).length / totalChunks) * 100);
  const fill = transfer.element.querySelector('.progress-fill');
  const perc = transfer.element.querySelector('.percentage');
  
  fill.style.width = `${progress}%`;
  perc.textContent = `${progress}%`;

  if (transfer.chunks.filter(Boolean).length === totalChunks) {
    completeTransfer(id);
  }
}

function completeTransfer(id) {
  const transfer = activeTransfers[id];
  if (transfer.mode === 'download') {
    const blob = new Blob(transfer.chunks);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = transfer.name;
    a.click();
    URL.revokeObjectURL(url);
  }
  
  transfer.element.style.borderColor = '#00FF94';
  const info = transfer.element.querySelector('.transfer-info span');
  info.textContent = `Completed: ${transfer.name}`;
}

async function sendFiles(files) {
  const conns = Object.values(connections);
  if (conns.length === 0) {
    notify('No peers connected!');
    return;
  }

  for (const file of files) {
    const id = Math.random().toString(36).substr(2, 9);
    createTransferItem(id, file.name, file.size, 'upload');
    
    for (const conn of conns) {
      conn.send({
        type: 'file-start',
        id,
        name: file.name,
        size: file.size
      });

      const chunkSize = 16384; // 16KB
      const totalChunks = Math.ceil(file.size / chunkSize);
      
      for (let i = 0; i < totalChunks; i++) {
        const start = i * chunkSize;
        const end = Math.min(file.size, start + chunkSize);
        const chunk = file.slice(start, end);
        const buffer = await chunk.arrayBuffer();
        
        conn.send({
          type: 'file-chunk',
          id,
          chunk: i,
          totalChunks,
          data: buffer
        });
        
        // Update local UI
        updateTransferProgress(id, i, totalChunks, { byteLength: buffer.byteLength });
      }
    }
  }
}

// --- Liquid Physics ---
let mouseX = 0;
let mouseY = 0;
let isOverZone = false;

class Blob {
  constructor(x, y, radius, color, isCore = false) {
    this.x = x;
    this.y = y;
    this.radius = radius;
    this.baseRadius = radius;
    this.color = color;
    this.vx = (Math.random() - 0.5) * 1.5;
    this.vy = (Math.random() - 0.5) * 1.5;
    this.targetRadius = radius;
    this.isCore = isCore;
  }

  update() {
    // Movement
    this.x += this.vx;
    this.y += this.vy;

    // Attract to core if not core
    if (!this.isCore) {
      const dx = -this.x;
      const dy = -this.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > 50) {
        this.vx += dx * 0.001;
        this.vy += dy * 0.001;
      }
      
      // Attract to mouse if over zone
      if (isOverZone) {
        const mdx = mouseX - (canvas.width / 2 + this.x);
        const mdy = mouseY - (canvas.height / 2 + this.y);
        const mdist = Math.sqrt(mdx * mdx + mdy * mdy);
        if (mdist < 200) {
          this.vx += mdx * 0.005;
          this.vy += mdy * 0.005;
        }
      }
    }

    // Friction
    this.vx *= 0.95;
    this.vy *= 0.95;

    // Bounce off limits
    const limit = canvas.width / 2 - this.radius;
    const dist = Math.sqrt(this.x * this.x + this.y * this.y);
    if (dist > limit) {
      const angle = Math.atan2(this.y, this.x);
      this.x = Math.cos(angle) * limit;
      this.y = Math.sin(angle) * limit;
      this.vx *= -0.5;
      this.vy *= -0.5;
    }

    // Smooth radius change
    this.radius += (this.targetRadius - this.radius) * 0.1;
  }

  draw() {
    ctx.beginPath();
    ctx.arc(canvas.width / 2 + this.x, canvas.height / 2 + this.y, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.fill();
  }
}

function initPhysics() {
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  // Core blob
  blobs.push(new Blob(0, 0, 110, '#7000FF', true));
  
  // Decorative floating blobs
  for (let i = 0; i < 6; i++) {
    blobs.push(new Blob(
      (Math.random() - 0.5) * 200,
      (Math.random() - 0.5) * 200,
      Math.random() * 40 + 30,
      i % 2 === 0 ? '#00D1FF' : '#7000FF'
    ));
  }

  animate();
}

function resizeCanvas() {
  const rect = liquidZone.getBoundingClientRect();
  canvas.width = rect.width;
  canvas.height = rect.height;
}

function animate() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  blobs.forEach(blob => {
    blob.update();
    blob.draw();
  });

  requestAnimationFrame(animate);
}

// --- Interaction ---
liquidZone.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  mouseX = e.clientX - rect.left;
  mouseY = e.clientY - rect.top;
  isOverZone = true;
});

liquidZone.addEventListener('mouseleave', () => {
  isOverZone = false;
  blobs[0].targetRadius = 110;
});

liquidZone.addEventListener('mouseenter', () => {
  isOverZone = true;
  blobs[0].targetRadius = 130;
});

copyIdBtn.addEventListener('click', () => {
  navigator.clipboard.writeText(myIdEl.textContent);
  notify('ID Copied!');
});

connectBtn.addEventListener('click', connectToPeer);

liquidZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  blobs[0].targetRadius = 130;
  liquidZone.style.transform = 'scale(1.02)';
});

liquidZone.addEventListener('dragleave', () => {
  blobs[0].targetRadius = 110;
  liquidZone.style.transform = 'scale(1)';
});

liquidZone.addEventListener('drop', (e) => {
  e.preventDefault();
  blobs[0].targetRadius = 110;
  liquidZone.style.transform = 'scale(1)';
  const files = e.dataTransfer.files;
  if (files.length > 0) {
    sendFiles(files);
    // Visual feedback
    createImpactBlob();
  }
});

liquidZone.addEventListener('click', () => {
  fileInput.click();
});

fileInput.addEventListener('change', () => {
  if (fileInput.files.length > 0) {
    sendFiles(fileInput.files);
    createImpactBlob();
  }
});

function createImpactBlob() {
  const b = new Blob(0, 0, 10, '#fff');
  b.targetRadius = 150;
  blobs.push(b);
  setTimeout(() => {
    b.targetRadius = 0;
    setTimeout(() => {
      const idx = blobs.indexOf(b);
      if (idx > -1) blobs.splice(idx, 1);
    }, 500);
  }, 200);
}

function notify(msg) {
  const toast = document.createElement('div');
  toast.className = 'badge online';
  toast.style.position = 'fixed';
  toast.style.bottom = '20px';
  toast.style.left = '50%';
  toast.style.transform = 'translateX(-50%)';
  toast.style.zIndex = '1000';
  toast.textContent = msg;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

// Start
initPeer();
initPhysics();
canvas.style.filter = 'url(#goo)';
