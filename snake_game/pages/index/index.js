Page({
  data: {
    gameStarted: false,
    gameOver: false,
    isPaused: false,
    score: 0,
    highScore: 0,
    canvasWidth: 300,
    canvasHeight: 400,
    canContinue: false,
    adLoaded: false
  },

  // 游戏相关变量
  snake: [],
  direction: 'right',
  nextDirection: 'right',
  food: null,
  gameLoop: null,
  ctx: null,
  canvas: null,
  gridSize: 20,
  gridCountX: 0,
  gridCountY: 0,
  colors: {
    snakeHead: ['#667eea', '#764ba2'],
    snakeBody: ['#f093fb', '#f5576c', '#4facfe', '#00f2fe', '#43e97b', '#38f9d7'],
    food: ['#ffd700', '#ff6b6b', '#4ecdc4', '#ffe66d']
  },

  onLoad: function() {
    const app = getApp();
    this.setData({
      highScore: app.globalData.highScore || 0
    });
    
    // 获取系统信息设置画布大小
    const sysInfo = wx.getSystemInfoSync();
    const screenWidth = sysInfo.windowWidth;
    const screenHeight = sysInfo.windowHeight;
    
    const canvasWidth = Math.min(screenWidth - 40, 350);
    const canvasHeight = Math.min(screenHeight * 0.6, 500);
    
    this.setData({
      canvasWidth: canvasWidth,
      canvasHeight: canvasHeight
    });
    
    this.gridCountX = Math.floor(canvasWidth / this.gridSize);
    this.gridCountY = Math.floor(canvasHeight / this.gridSize);
  },

  onReady: function() {
    this.initCanvas();
  },

  initCanvas: function() {
    const query = wx.createSelectorQuery();
    query.select('#gameCanvas')
      .fields({ node: true, size: true })
      .exec((res) => {
        if (res[0]) {
          this.canvas = res[0].node;
          this.ctx = this.canvas.getContext('2d');
          
          const dpr = wx.getSystemInfoSync().pixelRatio;
          this.canvas.width = this.data.canvasWidth * dpr;
          this.canvas.height = this.data.canvasHeight * dpr;
          this.ctx.scale(dpr, dpr);
        }
      });
  },

  startGame: function() {
    this.resetGame();
    this.setData({
      gameStarted: true,
      gameOver: false,
      isPaused: false,
      score: 0
    });
    
    this.initGame();
    this.startGameLoop();
  },

  resetGame: function() {
    const app = getApp();
    app.globalData.continuePoint = null;
    this.setData({
      canContinue: false
    });
  },

  initGame: function(continuePoint = null) {
    // 初始化蛇
    const startX = Math.floor(this.gridCountX / 2);
    const startY = Math.floor(this.gridCountY / 2);
    
    if (continuePoint) {
      // 从复活点继续
      this.snake = [
        { x: continuePoint.x, y: continuePoint.y },
        { x: continuePoint.x - 1, y: continuePoint.y },
        { x: continuePoint.x - 2, y: continuePoint.y }
      ];
      this.direction = 'right';
      this.nextDirection = 'right';
    } else {
      // 新游戏
      this.snake = [
        { x: startX, y: startY },
        { x: startX - 1, y: startY },
        { x: startX - 2, y: startY }
      ];
      this.direction = 'right';
      this.nextDirection = 'right';
    }
    
    this.spawnFood();
    this.draw();
  },

  spawnFood: function() {
    let newFood;
    do {
      newFood = {
        x: Math.floor(Math.random() * this.gridCountX),
        y: Math.floor(Math.random() * this.gridCountY),
        color: this.colors.food[Math.floor(Math.random() * this.colors.food.length)]
      };
    } while (this.isSnakePosition(newFood.x, newFood.y));
    
    this.food = newFood;
  },

  isSnakePosition: function(x, y) {
    return this.snake.some(segment => segment.x === x && segment.y === y);
  },

  startGameLoop: function() {
    if (this.gameLoop) {
      clearInterval(this.gameLoop);
    }
    
    const speed = Math.max(80, 150 - Math.floor(this.data.score / 5) * 5);
    
    this.gameLoop = setInterval(() => {
      if (!this.data.isPaused && !this.data.gameOver) {
        this.update();
      }
    }, speed);
  },

  update: function() {
    this.direction = this.nextDirection;
    
    const head = { ...this.snake[0] };
    
    switch (this.direction) {
      case 'up':
        head.y -= 1;
        break;
      case 'down':
        head.y += 1;
        break;
      case 'left':
        head.x -= 1;
        break;
      case 'right':
        head.x += 1;
        break;
    }
    
    // 检查碰撞
    if (this.checkCollision(head)) {
      this.gameOverHandler();
      return;
    }
    
    this.snake.unshift(head);
    
    // 检查是否吃到食物
    if (head.x === this.food.x && head.y === this.food.y) {
      const newScore = this.data.score + 10;
      this.setData({ score: newScore });
      
      // 更新最高分
      if (newScore > this.data.highScore) {
        const app = getApp();
        app.globalData.highScore = newScore;
        this.setData({ highScore: newScore });
      }
      
      this.spawnFood();
      this.startGameLoop(); // 重新计算速度
    } else {
      this.snake.pop();
    }
    
    this.draw();
  },

  checkCollision: function(head) {
    // 撞墙
    if (head.x < 0 || head.x >= this.gridCountX || 
        head.y < 0 || head.y >= this.gridCountY) {
      return true;
    }
    
    // 撞自己
    return this.snake.some((segment, index) => {
      if (index === 0) return false;
      return segment.x === head.x && segment.y === head.y;
    });
  },

  draw: function() {
    if (!this.ctx) return;
    
    const ctx = this.ctx;
    const gridSize = this.gridSize;
    
    // 清空画布 - 使用渐变背景
    const gradient = ctx.createLinearGradient(0, 0, this.data.canvasWidth, this.data.canvasHeight);
    gradient.addColorStop(0, '#1a1a2e');
    gradient.addColorStop(1, '#16213e');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.data.canvasWidth, this.data.canvasHeight);
    
    // 绘制网格线（淡色）
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= this.gridCountX; i++) {
      ctx.beginPath();
      ctx.moveTo(i * gridSize, 0);
      ctx.lineTo(i * gridSize, this.data.canvasHeight);
      ctx.stroke();
    }
    for (let j = 0; j <= this.gridCountY; j++) {
      ctx.beginPath();
      ctx.moveTo(0, j * gridSize);
      ctx.lineTo(this.data.canvasWidth, j * gridSize);
      ctx.stroke();
    }
    
    // 绘制食物（发光效果）
    if (this.food) {
      const foodX = this.food.x * gridSize + gridSize / 2;
      const foodY = this.food.y * gridSize + gridSize / 2;
      
      // 外发光
      ctx.shadowColor = this.food.color;
      ctx.shadowBlur = 15;
      
      ctx.beginPath();
      ctx.arc(foodX, foodY, gridSize / 2 - 2, 0, Math.PI * 2);
      ctx.fillStyle = this.food.color;
      ctx.fill();
      
      // 内高光
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(foodX - 2, foodY - 2, gridSize / 4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.fill();
    }
    
    // 绘制蛇
    this.snake.forEach((segment, index) => {
      const segX = segment.x * gridSize;
      const segY = segment.y * gridSize;
      
      if (index === 0) {
        // 蛇头 - 渐变色
        const headGradient = ctx.createLinearGradient(segX, segY, segX + gridSize, segY + gridSize);
        headGradient.addColorStop(0, this.colors.snakeHead[0]);
        headGradient.addColorStop(1, this.colors.snakeHead[1]);
        
        ctx.shadowColor = this.colors.snakeHead[0];
        ctx.shadowBlur = 10;
        
        // 圆角矩形蛇头
        this.roundRect(ctx, segX + 1, segY + 1, gridSize - 2, gridSize - 2, 8);
        ctx.fillStyle = headGradient;
        ctx.fill();
        
        // 眼睛
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'white';
        
        let eyeOffset1, eyeOffset2;
        switch (this.direction) {
          case 'up':
            eyeOffset1 = { x: 5, y: 5 };
            eyeOffset2 = { x: 15, y: 5 };
            break;
          case 'down':
            eyeOffset1 = { x: 5, y: 15 };
            eyeOffset2 = { x: 15, y: 15 };
            break;
          case 'left':
            eyeOffset1 = { x: 5, y: 5 };
            eyeOffset2 = { x: 5, y: 15 };
            break;
          case 'right':
          default:
            eyeOffset1 = { x: 15, y: 5 };
            eyeOffset2 = { x: 15, y: 15 };
            break;
        }
        
        ctx.beginPath();
        ctx.arc(segX + eyeOffset1.x, segY + eyeOffset1.y, 3, 0, Math.PI * 2);
        ctx.arc(segX + eyeOffset2.x, segY + eyeOffset2.y, 3, 0, Math.PI * 2);
        ctx.fill();
        
        // 眼珠
        ctx.fillStyle = 'black';
        ctx.beginPath();
        ctx.arc(segX + eyeOffset1.x, segY + eyeOffset1.y, 1.5, 0, Math.PI * 2);
        ctx.arc(segX + eyeOffset2.x, segY + eyeOffset2.y, 1.5, 0, Math.PI * 2);
        ctx.fill();
        
      } else {
        // 蛇身 - 彩虹渐变色
        const colorIndex = index % this.colors.snakeBody.length;
        const bodyGradient = ctx.createLinearGradient(segX, segY, segX + gridSize, segY + gridSize);
        bodyGradient.addColorStop(0, this.colors.snakeBody[colorIndex]);
        bodyGradient.addColorStop(1, this.colors.snakeBody[(colorIndex + 1) % this.colors.snakeBody.length]);
        
        ctx.shadowColor = this.colors.snakeBody[colorIndex];
        ctx.shadowBlur = 8;
        
        // 圆形蛇身
        ctx.beginPath();
        ctx.arc(segX + gridSize / 2, segY + gridSize / 2, gridSize / 2 - 1, 0, Math.PI * 2);
        ctx.fillStyle = bodyGradient;
        ctx.fill();
        
        // 高光
        ctx.shadowBlur = 0;
        ctx.beginPath();
        ctx.arc(segX + gridSize / 2 - 2, segY + gridSize / 2 - 2, gridSize / 4, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.fill();
      }
    });
    
    ctx.shadowBlur = 0;
  },

  roundRect: function(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  },

  gameOverHandler: function() {
    clearInterval(this.gameLoop);
    
    const app = getApp();
    // 保存死亡位置作为复活点
    app.globalData.continuePoint = { ...this.snake[0] };
    
    this.setData({
      gameOver: true,
      canContinue: true
    });
  },

  restartGame: function() {
    this.setData({
      gameOver: false,
      canContinue: false,
      score: 0
    });
    
    const app = getApp();
    app.globalData.continuePoint = null;
    
    this.initGame();
    this.startGameLoop();
  },

  togglePause: function() {
    if (!this.data.gameStarted || this.data.gameOver) return;
    
    const newPaused = !this.data.isPaused;
    this.setData({ isPaused: newPaused });
    
    if (newPaused) {
      clearInterval(this.gameLoop);
    } else {
      this.startGameLoop();
    }
  },

  // 广告相关逻辑
  showAdToContinue: function() {
    const app = getApp();
    const continuePoint = app.globalData.continuePoint;
    
    if (!continuePoint) {
      wx.showToast({
        title: '无法复活',
        icon: 'none'
      });
      return;
    }
    
    // 创建激励视频广告
    this.showRewardedAd(continuePoint);
  },

  showRewardedAd: function(continuePoint) {
    // 注意：实际使用时需要替换为真实的广告 ID
    // 微粒贷广告 ID（示例，需要替换为真实 ID）
    const adUnitId = 'adunit-0000000000000000'; // 替换为你的微粒贷广告 ID
    
    // 检查广告是否已加载
    if (this.adInstance) {
      this.adInstance.destroy();
      this.adInstance = null;
    }
    
    // 创建激励视频广告实例
    try {
      this.adInstance = wx.createRewardedVideoAd({
        adUnitId: adUnitId
      });
      
      // 广告加载成功
      this.adInstance.onLoad(() => {
        console.log('广告加载成功');
        this.setData({ adLoaded: true });
        this.adInstance.show().catch(() => {
          // 显示失败，重新加载
          this.adInstance.load();
        });
      });
      
      // 广告加载失败
      this.adInstance.onError((err) => {
        console.error('广告加载失败', err);
        this.setData({ adLoaded: false });
        
        wx.showToast({
          title: '广告加载失败，重试中...',
          icon: 'none'
        });
        
        // 延迟后重新加载
        setTimeout(() => {
          this.showRewardedAd(continuePoint);
        }, 2000);
      });
      
      // 用户观看完广告
      this.adInstance.onClose((res) => {
        console.log('广告关闭', res);
        
        if (res && res.isEnded) {
          // 完整观看了广告，发放奖励
          console.log('完整观看广告，发放复活奖励');
          
          wx.showToast({
            title: '复活成功！',
            icon: 'success'
          });
          
          this.setData({
            gameOver: false,
            canContinue: false
          });
          
          // 在死亡位置继续游戏
          this.initGame(continuePoint);
          this.startGameLoop();
        } else {
          // 中途退出，不发放奖励
          console.log('中途退出，不发放奖励');
          
          wx.showToast({
            title: '未完整观看广告',
            icon: 'none'
          });
        }
      });
      
      // 主动加载广告
      this.adInstance.load();
      
    } catch (error) {
      console.error('创建广告失败', error);
      
      // 模拟器环境下使用模拟广告
      this.showMockAd(continuePoint);
    }
  },

  // 模拟广告（用于开发测试）
  showMockAd: function(continuePoint) {
    wx.showModal({
      title: '微粒贷广告',
      content: '模拟观看广告：点击确定表示完整观看，取消表示中途退出',
      confirmText: '完整观看',
      cancelText: '中途退出',
      success: (res) => {
        if (res.confirm) {
          // 完整观看了广告，发放奖励
          wx.showToast({
            title: '复活成功！',
            icon: 'success'
          });
          
          this.setData({
            gameOver: false,
            canContinue: false
          });
          
          this.initGame(continuePoint);
          this.startGameLoop();
        } else if (res.cancel) {
          // 中途退出，不发放奖励
          wx.showToast({
            title: '未完整观看广告',
            icon: 'none'
          });
        }
      }
    });
  },

  // 触摸控制
  touchStartX: 0,
  touchStartY: 0,

  onTouchStart: function(e) {
    this.touchStartX = e.touches[0].clientX;
    this.touchStartY = e.touches[0].clientY;
  },

  onTouchMove: function(e) {
    e.preventDefault();
  },

  onTouchEnd: function(e) {
    if (this.data.isPaused || this.data.gameOver || !this.data.gameStarted) return;
    
    const touchEndX = e.changedTouches[0].clientX;
    const touchEndY = e.changedTouches[0].clientY;
    
    const deltaX = touchEndX - this.touchStartX;
    const deltaY = touchEndY - this.touchStartY;
    
    // 判断滑动方向
    if (Math.abs(deltaX) > Math.abs(deltaY)) {
      // 水平滑动
      if (deltaX > 0 && this.direction !== 'left') {
        this.nextDirection = 'right';
      } else if (deltaX < 0 && this.direction !== 'right') {
        this.nextDirection = 'left';
      }
    } else {
      // 垂直滑动
      if (deltaY > 0 && this.direction !== 'up') {
        this.nextDirection = 'down';
      } else if (deltaY < 0 && this.direction !== 'down') {
        this.nextDirection = 'up';
      }
    }
  },

  onUnload: function() {
    if (this.gameLoop) {
      clearInterval(this.gameLoop);
    }
    if (this.adInstance) {
      this.adInstance.destroy();
      this.adInstance = null;
    }
  }
})
