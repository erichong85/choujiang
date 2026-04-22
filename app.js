// app.js
App({
  onLaunch() {
    // 初始化本地存储
    if (!wx.getStorageSync('activities')) {
      wx.setStorageSync('activities', [])
    }
    if (!wx.getStorageSync('participants')) {
      wx.setStorageSync('participants', [])
    }
    if (!wx.getStorageSync('drawRecords')) {
      wx.setStorageSync('drawRecords', [])
    }
  },

  globalData: {
    userInfo: null,
    currentActivity: null
  }
})
