const { ActivityStore } = require('../../../utils/storage')

Page({
  data: {
    activity: null
  },

  onLoad(options) {
    if (options.activityId) {
      const activity = ActivityStore.getById(options.activityId)
      this.setData({ activity })
    }
  },

  copyId() {
    if (!this.data.activity) return
    wx.setClipboardData({
      data: this.data.activity.id,
      success: () => {
        wx.showToast({ title: '已复制活动ID', icon: 'success' })
      }
    })
  },

  goConsole() {
    wx.redirectTo({
      url: `/pages/admin/console/console?activityId=${this.data.activity.id}`
    })
  },

  goBack() {
    wx.redirectTo({ url: '/pages/admin/list/list' })
  }
})
