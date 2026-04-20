Page({
  data: {
    gameStarted: false,
    showGameOver: false,
    score: 0,
    highScore: 0,
    canvasWidth: 300,
    canvasHeight: 400,
    snakeLength: 0,
    gameTime: 0,
    isNewRecord: false
  },

  // 游戏配置
  config: {
    gridSize: 20,
    initialSpeed: 150,
    speedDecrement: 2,
    minSpeed: 80
  },

  // 游戏状态
  gameState: {
    snake: [],
    direction: 'right',
    nextDirection: 'right',
    food: null,
    score: 0,
    gameLoop: null,
    speed: 150,
    startTime: 0,
    isPaused: false
  },

  // Canvas 上下文
  ctx: null,
  canvas: null,

  onLoad() {
    // 加载最高分
    const highScore = wx.getStorageSync('snakeHighScore') || 0
    this.setData({ highScore })
    
    // 获取系统信息设置画布大小
    const systemInfo = wx.getSystemInfoSync()
    const screenWidth = systemInfo.windowWidth
    const screenHeight = systemInfo.windowHeight
    
    // 计算合适的画布大小
    const canvasWidth = Math.min(screenWidth - 40, 350)
    const canvasHeight = screenHeight - 200
    
    this.setData({ canvasWidth, canvasHeight })
  },

  onReady() {
    this.initCanvas()
  },

  onUnload() {
    if (this.gameState.gameLoop) {
      clearInterval(this.gameState.gameLoop)
    }
  },

  // 初始化 Canvas
  initCanvas() {
    const query = wx.createSelectorQuery()
    query.select('#gameCanvas')
      .fields({ node: true, size: true })
      .exec((res) => {
        if (res[0]) {
          this.canvas = res[0].node
          this.ctx = this.canvas.getContext('2d')
          
          // 设置 Canvas 分辨率
          const dpr = wx.getSystemInfoSync().pixelRatio
          this.canvas.width = this.data.canvasWidth * dpr
          this.canvas.height = this.data.canvasHeight * dpr
          this.ctx.scale(dpr, dpr)
          
          // 绑定触摸事件
          this.bindTouchEvents()
        }
      })
  },

  // 绑定触摸事件
  bindTouchEvents() {
    let touchStartX = 0
    let touchStartY = 0

    this.canvas.onTouchStart = (e) => {
      touchStartX = e.touches[0].x
      touchStartY = e.touches[0].y
    }

    this.canvas.onTouchMove = (e) => {
      e.preventDefault()
    }

    this.canvas.onTouchEnd = (e) => {
      const touchEndX = e.changedTouches[0].x
      const touchEndY = e.changedTouches[0].y
      
      const deltaX = touchEndX - touchStartX
      const deltaY = touchEndY - touchStartY
      
      // 判断滑动方向
      if (Math.abs(deltaX) > Math.abs(deltaY)) {
        // 水平滑动
        if (deltaX > 0 && this.gameState.direction !== 'left') {
          this.gameState.nextDirection = 'right'
        } else if (deltaX < 0 && this.gameState.direction !== 'right') {
          this.gameState.nextDirection = 'left'
        }
      } else {
        // 垂直滑动
        if (deltaY > 0 && this.gameState.direction !== 'up') {
          this.gameState.nextDirection = 'down'
        } else if (deltaY < 0 && this.gameState.direction !== 'down') {
          this.gameState.nextDirection = 'up'
        }
      }
    }
  },

  // 开始游戏
  startGame() {
    this.setData({ 
      gameStarted: true,
      showGameOver: false
    })
    
    this.resetGame()
    this.gameLoop()
  },

  // 重置游戏
  resetGame() {
    const { canvasWidth, canvasHeight } = this.data
    const { gridSize } = this.config
    
    // 计算网格数量
    const gridWidth = Math.floor(canvasWidth / gridSize)
    const gridHeight = Math.floor(canvasHeight / gridSize)
    
    // 初始化蛇（从中间开始）
    const startX = Math.floor(gridWidth / 2)
    const startY = Math.floor(gridHeight / 2)
    
    this.gameState = {
      snake: [
        { x: startX, y: startY },
        { x: startX - 1, y: startY },
        { x: startX - 2, y: startY }
      ],
      direction: 'right',
      nextDirection: 'right',
      food: this.generateFood(gridWidth, gridHeight),
      score: 0,
      gameLoop: null,
      speed: this.config.initialSpeed,
      startTime: Date.now(),
      isPaused: false,
      gridWidth,
      gridHeight
    }
    
    this.setData({ 
      score: 0,
      snakeLength: 3,
      gameTime: 0,
      isNewRecord: false
    })
    
    this.draw()
  },

  // 生成食物
  generateFood(gridWidth, gridHeight) {
    let food
    do {
      food = {
        x: Math.floor(Math.random() * gridWidth),
        y: Math.floor(Math.random() * gridHeight)
      }
    } while (this.isCollisionWithSnake(food))
    
    return food
  },

  // 检查是否与蛇身碰撞
  isCollisionWithSnake(position) {
    return this.gameState.snake.some(segment => 
      segment.x === position.x && segment.y === position.y
    )
  },

  // 游戏主循环
  gameLoop() {
    if (this.gameState.gameLoop) {
      clearInterval(this.gameState.gameLoop)
    }
    
    this.gameState.gameLoop = setInterval(() => {
      if (!this.gameState.isPaused) {
        this.update()
        this.draw()
      }
    }, this.gameState.speed)
  },

  // 更新游戏状态
  update() {
    const { snake, direction, nextDirection, food, gridWidth, gridHeight } = this.gameState
    
    // 更新方向
    this.gameState.direction = nextDirection
    
    // 计算新头部位置
    const head = { ...snake[0] }
    
    switch (nextDirection) {
      case 'up':
        head.y -= 1
        break
      case 'down':
        head.y += 1
        break
      case 'left':
        head.x -= 1
        break
      case 'right':
        head.x += 1
        break
    }
    
    // 检查碰撞
    if (this.checkCollision(head, gridWidth, gridHeight)) {
      this.gameOver()
      return
    }
    
    // 移动蛇
    snake.unshift(head)
    
    // 检查是否吃到食物
    if (head.x === food.x && head.y === food.y) {
      this.gameState.score += 10
      this.gameState.food = this.generateFood(gridWidth, gridHeight)
      
      // 加速
      if (this.gameState.speed > this.config.minSpeed) {
        this.gameState.speed -= this.config.speedDecrement
        this.gameLoop() // 重新设置循环速度
      }
      
      this.setData({ 
        score: this.gameState.score,
        snakeLength: snake.length
      })
    } else {
      snake.pop()
    }
    
    // 更新时间
    const elapsedTime = Math.floor((Date.now() - this.gameState.startTime) / 1000)
    this.setData({ gameTime: elapsedTime })
  },

  // 检查碰撞
  checkCollision(head, gridWidth, gridHeight) {
    // 撞墙
    if (head.x < 0 || head.x >= gridWidth || head.y < 0 || head.y >= gridHeight) {
      return true
    }
    
    // 撞自己
    for (let i = 0; i < this.gameState.snake.length; i++) {
      if (this.gameState.snake[i].x === head.x && this.gameState.snake[i].y === head.y) {
        return true
      }
    }
    
    return false
  },

  // 绘制游戏
  draw() {
    if (!this.ctx) return
    
    const { canvasWidth, canvasHeight } = this.data
    const { gridSize } = this.config
    
    // 清空画布
    this.ctx.fillStyle = '#1a1a2e'
    this.ctx.fillRect(0, 0, canvasWidth, canvasHeight)
    
    // 绘制网格背景（可选，增加视觉效果）
    this.drawGrid()
    
    // 绘制食物
    this.drawFood()
    
    // 绘制蛇
    this.drawSnake()
  },

  // 绘制网格
  drawGrid() {
    const { canvasWidth, canvasHeight } = this.data
    const { gridSize } = this.config
    
    this.ctx.strokeStyle = 'rgba(102, 126, 234, 0.1)'
    this.ctx.lineWidth = 0.5
    
    for (let x = 0; x <= canvasWidth; x += gridSize) {
      this.ctx.beginPath()
      this.ctx.moveTo(x, 0)
      this.ctx.lineTo(x, canvasHeight)
      this.ctx.stroke()
    }
    
    for (let y = 0; y <= canvasHeight; y += gridSize) {
      this.ctx.beginPath()
      this.ctx.moveTo(0, y)
      this.ctx.lineTo(canvasWidth, y)
      this.ctx.stroke()
    }
  },

  // 绘制食物
  drawFood() {
    const { food } = this.gameState
    const { gridSize } = this.config
    
    if (!food) return
    
    const x = food.x * gridSize + gridSize / 2
    const y = food.y * gridSize + gridSize / 2
    const radius = gridSize / 2 - 2
    
    // 发光效果
    const gradient = this.ctx.createRadialGradient(x, y, 0, x, y, radius)
    gradient.addColorStop(0, '#ff6b6b')
    gradient.addColorStop(0.5, '#ee5a5a')
    gradient.addColorStop(1, '#ff6b6b')
    
    this.ctx.fillStyle = gradient
    this.ctx.beginPath()
    this.ctx.arc(x, y, radius, 0, Math.PI * 2)
    this.ctx.fill()
    
    // 外发光
    this.ctx.shadowColor = '#ff6b6b'
    this.ctx.shadowBlur = 15
    this.ctx.beginPath()
    this.ctx.arc(x, y, radius, 0, Math.PI * 2)
    this.ctx.fill()
    this.ctx.shadowBlur = 0
  },

  // 绘制蛇
  drawSnake() {
    const { snake } = this.gameState
    const { gridSize } = this.config
    
    snake.forEach((segment, index) => {
      const x = segment.x * gridSize
      const y = segment.y * gridSize
      const size = gridSize - 2
      
      // 渐变色蛇身
      const hue = (index * 10 + 240) % 360
      const saturation = 70 + Math.sin(index * 0.5) * 20
      const lightness = 50 + Math.sin(index * 0.3) * 10
      
      // 创建渐变
      const gradient = this.ctx.createLinearGradient(
        x, y, 
        x + size, y + size
      )
      gradient.addColorStop(0, `hsl(${hue}, ${saturation}%, ${lightness}%)`)
      gradient.addColorStop(1, `hsl(${(hue + 30) % 360}, ${saturation}%, ${lightness - 10}%)`)
      
      this.ctx.fillStyle = gradient
      
      // 圆角矩形
      const radius = index === 0 ? size / 2 : size / 3
      this.roundRect(x + 1, y + 1, size, size, radius)
      this.ctx.fill()
      
      // 头部特殊处理
      if (index === 0) {
        this.drawSnakeHead(x, y, size)
      }
      
      // 身体光晕
      if (index % 2 === 0) {
        this.ctx.shadowColor = `hsl(${hue}, ${saturation}%, ${lightness}%)`
        this.ctx.shadowBlur = 8
        this.ctx.fill()
        this.ctx.shadowBlur = 0
      }
    })
  },

  // 绘制蛇头
  drawSnakeHead(x, y, size) {
    const { direction } = this.gameState
    
    this.ctx.fillStyle = '#fff'
    
    // 眼睛位置根据方向调整
    let eyeOffset1, eyeOffset2
    
    switch (direction) {
      case 'up':
        eyeOffset1 = { x: size * 0.25, y: size * 0.3 }
        eyeOffset2 = { x: size * 0.75, y: size * 0.3 }
        break
      case 'down':
        eyeOffset1 = { x: size * 0.25, y: size * 0.7 }
        eyeOffset2 = { x: size * 0.75, y: size * 0.7 }
        break
      case 'left':
        eyeOffset1 = { x: size * 0.3, y: size * 0.25 }
        eyeOffset2 = { x: size * 0.3, y: size * 0.75 }
        break
      case 'right':
        eyeOffset1 = { x: size * 0.7, y: size * 0.25 }
        eyeOffset2 = { x: size * 0.7, y: size * 0.75 }
        break
    }
    
    // 绘制眼睛
    this.ctx.beginPath()
    this.ctx.arc(x + eyeOffset1.x, y + eyeOffset1.y, size * 0.15, 0, Math.PI * 2)
    this.ctx.arc(x + eyeOffset2.x, y + eyeOffset2.y, size * 0.15, 0, Math.PI * 2)
    this.ctx.fill()
    
    // 瞳孔
    this.ctx.fillStyle = '#000'
    this.ctx.beginPath()
    this.ctx.arc(x + eyeOffset1.x, y + eyeOffset1.y, size * 0.08, 0, Math.PI * 2)
    this.ctx.arc(x + eyeOffset2.x, y + eyeOffset2.y, size * 0.08, 0, Math.PI * 2)
    this.ctx.fill()
  },

  // 绘制圆角矩形
  roundRect(x, y, width, height, radius) {
    this.ctx.beginPath()
    this.ctx.moveTo(x + radius, y)
    this.ctx.lineTo(x + width - radius, y)
    this.ctx.quadraticCurveTo(x + width, y, x + width, y + radius)
    this.ctx.lineTo(x + width, y + height - radius)
    this.ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height)
    this.ctx.lineTo(x + radius, y + height)
    this.ctx.quadraticCurveTo(x, y + height, x, y + height - radius)
    this.ctx.lineTo(x, y + radius)
    this.ctx.quadraticCurveTo(x, y, x + radius, y)
    this.ctx.closePath()
  },

  // 游戏结束
  gameOver() {
    if (this.gameState.gameLoop) {
      clearInterval(this.gameState.gameLoop)
      this.gameState.gameLoop = null
    }
    
    const { score, highScore } = this.data
    const isNewRecord = score > highScore
    
    if (isNewRecord) {
      wx.setStorageSync('snakeHighScore', score)
      this.setData({ highScore: score })
    }
    
    this.setData({
      showGameOver: true,
      isNewRecord,
      snakeLength: this.gameState.snake.length
    })
  },

  // 继续游戏
  continueGame() {
    this.setData({ showGameOver: false })
    
    // 保持当前状态继续
    this.gameState.isPaused = false
    this.gameLoop()
  },

  // 重新开始
  restartGame() {
    this.setData({ showGameOver: false })
    this.resetGame()
    this.gameLoop()
  },

  // 关注公众号
  followOfficialAccount() {
    wx.showModal({
      title: '关注公众号',
      content: '正在跳转至 Fei888888 公众号...',
      showCancel: false,
      success: () => {
        // 这里可以添加复制公众号名称的功能
        wx.setClipboardData({
          data: 'Fei888888',
          success: () => {
            wx.showToast({
              title: '公众号已复制，请在微信中搜索关注',
              icon: 'success',
              duration: 2000
            })
          }
        })
      }
    })
  }
})
