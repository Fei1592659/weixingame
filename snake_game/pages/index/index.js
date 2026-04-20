// pages/index/index.js
Page({
  data: {
    gameState: 'start',
    score: 0,
    highScore: 0,
    reviveCount: 0,
    canRevive: false
  },

  canvas: null,
  ctx: null,
  gridSize: 20,
  snake: [],
  direction: { x: 1, y: 0 },
  nextDirection: { x: 1, y: 0 },
  food: null,
  gameLoop: null,
  gameSpeed: 200,
  isGameOver: false,

  onLoad() {
    const highScore = wx.getStorageSync('highScore') || 0;
    this.setData({ highScore });
    
    const reviveCount = wx.getStorageSync('reviveCount') || 0;
    this.setData({ reviveCount });
  },

  onReady() {
    this.canvas = wx.createSelectorQuery().select('#gameCanvas');
    this.canvas.fields({ node: true, size: true }).exec((res) => {
      if (res[0]) {
        this.canvasNode = res[0].node;
        this.ctx = this.canvasNode.getContext('2d');
        
        const dpr = wx.getWindowInfo().pixelRatio;
        this.canvasNode.width = res[0].width * dpr;
        this.canvasNode.height = res[0].height * dpr;
        this.ctx.scale(dpr, dpr);
        
        this.gridWidth = Math.floor(res[0].width / this.gridSize);
        this.gridHeight = Math.floor(res[0].height / this.gridSize);
        
        this.initGame();
        this.draw();
      }
    });

    this.touchStartX = 0;
    this.touchStartY = 0;
  },

  initGame() {
    const centerX = Math.floor(this.gridWidth / 2);
    const centerY = Math.floor(this.gridHeight / 2);
    
    this.snake = [
      { x: centerX, y: centerY },
      { x: centerX - 1, y: centerY },
      { x: centerX - 2, y: centerY }
    ];
    
    this.direction = { x: 1, y: 0 };
    this.nextDirection = { x: 1, y: 0 };
    this.isGameOver = false;
    this.gameSpeed = 200;
    this.placeFood();
  },

  placeFood() {
    let newFood;
    do {
      newFood = {
        x: Math.floor(Math.random() * this.gridWidth),
        y: Math.floor(Math.random() * this.gridHeight)
      };
    } while (this.snake.some(segment => segment.x === newFood.x && segment.y === newFood.y));
    
    this.food = newFood;
  },

  startGame() {
    this.initGame();
    this.setData({ 
      gameState: 'playing',
      score: 0,
      canRevive: false
    });
    
    if (this.gameLoop) {
      clearInterval(this.gameLoop);
    }
    
    this.gameLoop = setInterval(() => this.update(), this.gameSpeed);
  },

  update() {
    if (this.isGameOver) return;

    this.direction = this.nextDirection;
    
    const head = { ...this.snake[0] };
    head.x += this.direction.x;
    head.y += this.direction.y;

    if (head.x < 0) head.x = this.gridWidth - 1;
    if (head.x >= this.gridWidth) head.x = 0;
    if (head.y < 0) head.y = this.gridHeight - 1;
    if (head.y >= this.gridHeight) head.y = 0;

    if (this.snake.some(segment => segment.x === head.x && segment.y === head.y)) {
      this.handleGameOver();
      return;
    }

    this.snake.unshift(head);

    if (head.x === this.food.x && head.y === this.food.y) {
      const newScore = this.data.score + 10;
      this.setData({ score: newScore });
      
      if (this.gameSpeed > 80) {
        this.gameSpeed -= 5;
        clearInterval(this.gameLoop);
        this.gameLoop = setInterval(() => this.update(), this.gameSpeed);
      }
      
      this.placeFood();
    } else {
      this.snake.pop();
    }

    this.draw();
  },

  draw() {
    if (!this.ctx) return;

    const width = this.canvasNode.width / wx.getWindowInfo().pixelRatio;
    const height = this.canvasNode.height / wx.getWindowInfo().pixelRatio;
    
    this.ctx.fillStyle = '#1a1a2e';
    this.ctx.fillRect(0, 0, width, height);

    this.ctx.strokeStyle = '#2a2a4e';
    this.ctx.lineWidth = 0.5;
    for (let i = 0; i <= this.gridWidth; i++) {
      this.ctx.beginPath();
      this.ctx.moveTo(i * this.gridSize, 0);
      this.ctx.lineTo(i * this.gridSize, height);
      this.ctx.stroke();
    }
    for (let j = 0; j <= this.gridHeight; j++) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, j * this.gridSize);
      this.ctx.lineTo(width, j * this.gridSize);
      this.ctx.stroke();
    }

    if (this.food) {
      const gradient = this.ctx.createRadialGradient(
        this.food.x * this.gridSize + this.gridSize / 2,
        this.food.y * this.gridSize + this.gridSize / 2,
        0,
        this.food.x * this.gridSize + this.gridSize / 2,
        this.food.y * this.gridSize + this.gridSize / 2,
        this.gridSize
      );
      gradient.addColorStop(0, '#ff6b6b');
      gradient.addColorStop(0.5, '#ee5a5a');
      gradient.addColorStop(1, 'rgba(238, 90, 90, 0)');
      
      this.ctx.fillStyle = gradient;
      this.ctx.beginPath();
      this.ctx.arc(
        this.food.x * this.gridSize + this.gridSize / 2,
        this.food.y * this.gridSize + this.gridSize / 2,
        this.gridSize,
        0,
        Math.PI * 2
      );
      this.ctx.fill();

      this.ctx.fillStyle = '#ff6b6b';
      this.ctx.beginPath();
      this.ctx.arc(
        this.food.x * this.gridSize + this.gridSize / 2,
        this.food.y * this.gridSize + this.gridSize / 2,
        this.gridSize / 2 - 2,
        0,
        Math.PI * 2
      );
      this.ctx.fill();
    }

    this.snake.forEach((segment, index) => {
      const isHead = index === 0;
      
      const gradient = this.ctx.createLinearGradient(
        segment.x * this.gridSize,
        segment.y * this.gridSize,
        (segment.x + 1) * this.gridSize,
        (segment.y + 1) * this.gridSize
      );
      
      if (isHead) {
        gradient.addColorStop(0, '#4facfe');
        gradient.addColorStop(1, '#00f2fe');
      } else {
        const ratio = index / this.snake.length;
        gradient.addColorStop(0, `rgba(79, 172, 254, ${1 - ratio * 0.5})`);
        gradient.addColorStop(1, `rgba(0, 242, 254, ${1 - ratio * 0.5})`);
      }
      
      this.ctx.fillStyle = gradient;
      
      const padding = 1;
      const radius = isHead ? 8 : 6;
      const x = segment.x * this.gridSize + padding;
      const y = segment.y * this.gridSize + padding;
      const w = this.gridSize - padding * 2;
      const h = this.gridSize - padding * 2;
      
      this.ctx.beginPath();
      this.ctx.roundRect(x, y, w, h, radius);
      this.ctx.fill();

      if (isHead) {
        this.ctx.fillStyle = 'white';
        const eyeOffsetX = this.direction.x !== 0 ? this.direction.x * 4 : 6;
        const eyeOffsetY = this.direction.y !== 0 ? this.direction.y * 4 : 6;
        
        this.ctx.beginPath();
        this.ctx.arc(
          segment.x * this.gridSize + this.gridSize / 2 + eyeOffsetX - (this.direction.y !== 0 ? 4 : 0),
          segment.y * this.gridSize + this.gridSize / 2 + eyeOffsetY - (this.direction.x !== 0 ? 4 : 0),
          3,
          0,
          Math.PI * 2
        );
        this.ctx.fill();
        
        this.ctx.beginPath();
        this.ctx.arc(
          segment.x * this.gridSize + this.gridSize / 2 + eyeOffsetX + (this.direction.y !== 0 ? 4 : 0),
          segment.y * this.gridSize + this.gridSize / 2 + eyeOffsetY + (this.direction.x !== 0 ? 4 : 0),
          3,
          0,
          Math.PI * 2
        );
        this.ctx.fill();
        
        this.ctx.fillStyle = 'black';
        this.ctx.beginPath();
        this.ctx.arc(
          segment.x * this.gridSize + this.gridSize / 2 + eyeOffsetX * 1.3 - (this.direction.y !== 0 ? 4 : 0),
          segment.y * this.gridSize + this.gridSize / 2 + eyeOffsetY * 1.3 - (this.direction.x !== 0 ? 4 : 0),
          1.5,
          0,
          Math.PI * 2
        );
        this.ctx.fill();
        
        this.ctx.beginPath();
        this.ctx.arc(
          segment.x * this.gridSize + this.gridSize / 2 + eyeOffsetX * 1.3 + (this.direction.y !== 0 ? 4 : 0),
          segment.y * this.gridSize + this.gridSize / 2 + eyeOffsetY * 1.3 + (this.direction.x !== 0 ? 4 : 0),
          1.5,
          0,
          Math.PI * 2
        );
        this.ctx.fill();
      }
    });
  },

  handleGameOver() {
    this.isGameOver = true;
    clearInterval(this.gameLoop);
    this.gameLoop = null;

    if (this.data.score > this.data.highScore) {
      wx.setStorageSync('highScore', this.data.score);
      this.setData({ highScore: this.data.score });
    }

    const canRevive = this.data.reviveCount > 0;
    this.setData({ 
      gameState: 'gameover',
      canRevive: canRevive
    });
  },

  continueGame() {
    if (this.data.reviveCount > 0) {
      const newReviveCount = this.data.reviveCount - 1;
      this.setData({ 
        reviveCount: newReviveCount,
        gameState: 'playing',
        canRevive: false
      });
      wx.setStorageSync('reviveCount', newReviveCount);
      
      const centerX = Math.floor(this.gridWidth / 2);
      const centerY = Math.floor(this.gridHeight / 2);
      this.snake = [
        { x: centerX, y: centerY },
        { x: centerX - 1, y: centerY },
        { x: centerX - 2, y: centerY }
      ];
      this.direction = { x: 1, y: 0 };
      this.nextDirection = { x: 1, y: 0 };
      this.isGameOver = false;
      this.placeFood();
      
      this.gameLoop = setInterval(() => this.update(), this.gameSpeed);
    }
  },

  restartGame() {
    this.startGame();
  },

  onTouchStart(e) {
    this.touchStartX = e.touches[0].clientX;
    this.touchStartY = e.touches[0].clientY;
  },

  onTouchMove(e) {
    e.preventDefault();
  },

  onTouchEnd(e) {
    if (this.data.gameState !== 'playing') return;

    const touchEndX = e.changedTouches[0].clientX;
    const touchEndY = e.changedTouches[0].clientY;
    
    const diffX = touchEndX - this.touchStartX;
    const diffY = touchEndY - this.touchStartY;
    
    if (Math.abs(diffX) > Math.abs(diffY)) {
      if (diffX > 0 && this.direction.x !== -1) {
        this.nextDirection = { x: 1, y: 0 };
      } else if (diffX < 0 && this.direction.x !== 1) {
        this.nextDirection = { x: -1, y: 0 };
      }
    } else {
      if (diffY > 0 && this.direction.y !== -1) {
        this.nextDirection = { x: 0, y: 1 };
      } else if (diffY < 0 && this.direction.y !== 1) {
        this.nextDirection = { x: 0, y: -1 };
      }
    }
  },

  followOfficialAccount() {
    wx.showModal({
      title: '关注公众号',
      content: '已复制公众号"Fei888888"到剪贴板，请在微信中搜索并关注，即可获得2次免费复活机会！',
      confirmText: '好的',
      success: (res) => {
        if (res.confirm) {
          wx.setClipboardData({
            data: 'Fei888888',
            success: () => {
              const newReviveCount = this.data.reviveCount + 2;
              this.setData({ reviveCount: newReviveCount });
              wx.setStorageSync('reviveCount', newReviveCount);
              
              wx.showToast({
                title: '已获得 2 次复活机会！',
                icon: 'success'
              });
            }
          });
        }
      }
    });
  },

  onUnload() {
    if (this.gameLoop) {
      clearInterval(this.gameLoop);
    }
  }
});
