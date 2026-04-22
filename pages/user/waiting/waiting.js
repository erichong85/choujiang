const { ActivityStore, ParticipantStore, CloudSync } = require('../../../utils/storage')

Page({
  data: {
    activity: null,
    participantCount: 0,
    myStatus: 'active', // active / won / not_won
    myParticipant: null,
    pollTimer: null
  },

  async onLoad(options) {
    if (options.activityId) {
      wx.showLoading({ title: '同步排队中...' })
      await CloudSync.pull()
      wx.hideLoading()

      this.loadData(options.activityId)
      // 轮询刷新状态
      const timer = setInterval(async () => {
        await CloudSync.pull()
        this.loadData(options.activityId)
      }, 3000)
      this.setData({ pollTimer: timer })
    }
  },

  onUnload() {
    if (this.data.pollTimer) clearInterval(this.data.pollTimer)
  },

  loadData(activityId) {
    const activity = ActivityStore.getById(activityId)
    if (!activity) return

    const count = ParticipantStore.getCount(activityId)
    const myOpenId = wx.getStorageSync('myOpenId')
    let myStatus = 'active'
    let myParticipant = null

    if (myOpenId) {
      myParticipant = ParticipantStore.findByOpenId(activityId, myOpenId)
      if (myParticipant) {
        myStatus = myParticipant.status
      }
    }

    this.setData({ activity, participantCount: count, myStatus, myParticipant })

    // 自动跳转到结果页
    if (myStatus === 'won' || (myStatus === 'not_won' && activity.status === 'ended')) {
      // 不自动跳转，显示按钮让用户点击
    }
  },

  goResult() {
    wx.navigateTo({
      url: `/pages/user/result/result?activityId=${this.data.activity.id}`
    })
  }
})
