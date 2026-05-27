const sfx = window.sfx;
window.Puzzle = class Puzzle {
  constructor(container, options = {}) {
    this.container = container; // The .puzzle-workspace container
    this.rows = options.rows || 6;
    this.cols = options.cols || 6;
    this.imageSrc = options.imageSrc;
    this.onProgress = options.onProgress || (() => {});
    this.onComplete = options.onComplete || (() => {});
    this.onMove = options.onMove || (() => {});
    
    this.boardWidth = 600;
    this.boardHeight = 600;
    this.workspaceWidth = 1100;
    this.workspaceHeight = 650;
    
    this.img = new Image();
    this.pieces = [];
    this.isPaused = false;
    this.activePointerId = null;
    this.draggedPiece = null;
    this.dragOffset = { x: 0, y: 0 };
    
    // Create board visual slots once image is loaded
    this.img.onload = () => this.initPuzzle();
    this.img.onerror = (err) => {
      console.error('Failed to load image:', this.imageSrc, err);
      alert('画像の読み込みに失敗しました。\n「' + this.imageSrc + '」が正しく配置されているか確認してください。');
    };
  }

  start() {
    this.img.src = this.imageSrc;
  }

  setPaused(paused) {
    this.isPaused = paused;
    this.pieces.forEach(p => {
      if (!p.isLocked) {
        p.el.style.pointerEvents = paused ? 'none' : 'auto';
      }
    });
  }

  initPuzzle() {
    // Clear workspace
    this.container.querySelectorAll('.puzzle-piece').forEach(el => el.remove());
    this.pieces = [];
    
    const pieceWidth = this.boardWidth / this.cols;
    const pieceHeight = this.boardHeight / this.rows;
    
    // Create pieces
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const canvas = document.createElement('canvas');
        canvas.width = pieceWidth;
        canvas.height = pieceHeight;
        canvas.className = 'puzzle-piece';
        
        const ctx = canvas.getContext('2d');
        
        // Source coordinates
        const srcX = c * (this.img.naturalWidth / this.cols);
        const srcY = r * (this.img.naturalHeight / this.rows);
        const srcW = this.img.naturalWidth / this.cols;
        const srcH = this.img.naturalHeight / this.rows;
        
        // Draw slice
        ctx.drawImage(this.img, srcX, srcY, srcW, srcH, 0, 0, pieceWidth, pieceHeight);
        
        // Correct position relative to workspace (.puzzle-workspace)
        // Board is at left: 0, top: 25px
        const correctX = c * pieceWidth;
        const correctY = 25 + r * pieceHeight;
        
        const piece = {
          row: r,
          col: c,
          correctX,
          correctY,
          width: pieceWidth,
          height: pieceHeight,
          el: canvas,
          isLocked: false
        };
        
        this.pieces.push(piece);
        this.container.appendChild(canvas);
        
        // Event listeners
        canvas.addEventListener('pointerdown', (e) => this.onPointerDown(e, piece));
      }
    }

    // Global drag event listeners on container for smoother dragging
    this.container.addEventListener('pointermove', (e) => this.onPointerMove(e));
    this.container.addEventListener('pointerup', (e) => this.onPointerUp(e));
    this.container.addEventListener('pointercancel', (e) => this.onPointerUp(e));

    this.shufflePieces();
    this.onProgress(0, this.pieces.length);
  }

  shufflePieces() {
    const pieceWidth = this.boardWidth / this.cols;
    const pieceHeight = this.boardHeight / this.rows;
    
    // Pool dimensions: X from 650 to 1100 - width, Y from 25 to 625 - height
    const minX = 650;
    const maxX = this.workspaceWidth - pieceWidth;
    const minY = 25;
    const maxY = this.workspaceHeight - pieceHeight - 25;

    this.pieces.forEach(p => {
      if (!p.isLocked) {
        // Random position in pool
        const randX = minX + Math.random() * (maxX - minX);
        const randY = minY + Math.random() * (maxY - minY);
        
        p.el.style.left = `${randX}px`;
        p.el.style.top = `${randY}px`;
        p.el.classList.remove('locked');
        p.el.style.pointerEvents = 'auto';
      }
    });
  }

  onPointerDown(e, piece) {
    if (this.isPaused || piece.isLocked) return;
    if (this.draggedPiece) return; // Allow single piece drag

    this.draggedPiece = piece;
    this.activePointerId = e.pointerId;
    piece.el.setPointerCapture(e.pointerId);
    
    piece.el.classList.add('dragging');
    sfx.playClick();
    
    // Calculate click offset relative to piece top-left
    const rect = piece.el.getBoundingClientRect();
    this.dragOffset.x = e.clientX - rect.left;
    this.dragOffset.y = e.clientY - rect.top;
    
    // Bring to front
    // Find highest z-index among pieces to keep them layered
    const activePieces = this.pieces.filter(p => !p.isLocked);
    activePieces.forEach(p => {
      p.el.style.zIndex = '50';
    });
    piece.el.style.zIndex = '100';
  }

  onPointerMove(e) {
    if (!this.draggedPiece || e.pointerId !== this.activePointerId) return;
    
    const piece = this.draggedPiece;
    
    // Get mouse position relative to workspace container
    const containerRect = this.container.getBoundingClientRect();
    let x = e.clientX - containerRect.left - this.dragOffset.x;
    let y = e.clientY - containerRect.top - this.dragOffset.y;
    
    // Constrain within workspace bounds
    x = Math.max(0, Math.min(this.workspaceWidth - piece.width, x));
    y = Math.max(0, Math.min(this.workspaceHeight - piece.height, y));
    
    piece.el.style.left = `${x}px`;
    piece.el.style.top = `${y}px`;
  }

  onPointerUp(e) {
    if (!this.draggedPiece || e.pointerId !== this.activePointerId) return;
    
    const piece = this.draggedPiece;
    piece.el.releasePointerCapture(e.pointerId);
    piece.el.classList.remove('dragging');
    
    this.draggedPiece = null;
    this.activePointerId = null;
    
    // Increments moves count
    this.onMove();
    
    // Get current style position
    const currentX = parseFloat(piece.el.style.left);
    const currentY = parseFloat(piece.el.style.top);
    
    // Check snap distance
    // Snap threshold: 25px
    const snapThreshold = 25;
    const distance = Math.hypot(currentX - piece.correctX, currentY - piece.correctY);
    
    if (distance < snapThreshold) {
      // Snap to correct position
      piece.el.style.left = `${piece.correctX}px`;
      piece.el.style.top = `${piece.correctY}px`;
      piece.el.classList.add('locked');
      piece.el.style.zIndex = '10';
      piece.isLocked = true;
      
      // Visual feedback: simple bounce animation
      piece.el.style.animation = 'snap-bounce 0.2s ease-out';
      piece.el.addEventListener('animationend', () => {
        piece.el.style.animation = '';
      }, { once: true });
      
      sfx.playSnap();
      
      const lockedCount = this.pieces.filter(p => p.isLocked).length;
      this.onProgress(lockedCount, this.pieces.length);
      
      if (lockedCount === this.pieces.length) {
        this.onComplete();
      }
    } else {
      // Dropped somewhere, check if it went back out of bounds, make sure it stays in pool/workspace
      // Soft drop sound can be represented by a small click
      sfx.playClick();
    }
  }

  // Get current state
  getProgressPercentage() {
    const lockedCount = this.pieces.filter(p => p.isLocked).length;
    return Math.floor((lockedCount / this.pieces.length) * 100);
  }
}
