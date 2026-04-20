App({
  onLaunch: function() {
    console.log('蛇蛇大乱斗启动');
  },
  globalData: {
    continuePoint: null, // 复活点坐标
    score: 0, // 当前分数
    highScore: 0 // 最高分
  }
})
