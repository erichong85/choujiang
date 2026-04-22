const { ActivityStore, ParticipantStore } = require('../../../utils/storage')

Page({
  data: {
    activity: null,
    isWinner: false,
    wonPrizes: [],
    hasParticipationPrize: false,
    participationPrizeName: ''
  },

  onLoad(options) {
    if (options.activityId) {
      this.loadResult(options.activityId)
    }
  },

  loadResult(activityId) {
    const activity = ActivityStore.getById(activityId)
    if (!activity) return

    const myOpenId = wx.getStorageSync('myOpenId')
    let isWinner = false
    let wonPrizes = []

    if (myOpenId) {
      const participant = ParticipantStore.findByOpenId(activityId, myOpenId)
      if (participant && participant.status === 'won') {
        isWinner = true
        wonPrizes = participant.wonPrizes || []
      }
    }

    this.setData({
      activity,
      isWinner,
      wonPrizes,
      hasParticipationPrize: !isWinner && activity.hasParticipationPrize,
      participationPrizeName: activity.participationPrizeName || '精美小礼品'
    })
  },

  onShareAppMessage() {
    const { activity, isWinner } = this.data
    if (!activity) return
    return {
      title: isWinner
        ? `我在「${activity.name}」中奖啦！🎉`
        : `快来参与「${activity.name}」抽奖！`,
      path: `/pages/user/join/join?activityId=${activity.id}`
    }
  }
})
