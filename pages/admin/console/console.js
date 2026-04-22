const { ActivityStore, ParticipantStore, DrawRecordStore, CloudSync } = require('../../../utils/storage')
const { executeDraw, filterEligible } = require('../../../utils/lottery')
const { soundManager } = require('../../../utils/sound')

Page({
  data: {
    activity: null,
    participants: [],
    eligible: [],
    eligibleCount: 0,
    drawRecords: [],
    currentRound: 1,
    completedRounds: 0,
    totalRounds: 0,
    currentPrizeIndex: -1,
    currentPrizeName: '',
    currentWinners: [],
    drawCount: 1,
    drawState: 'idle', // idle / spinning / result
    animState: 'idle',
    highlightIndex: -1,
    soundEnabled: true,
    showHistory: false,
    prizesWithRemaining: [],
    refreshTimer: null
  },

  onLoad(options) {
    soundManager.init()
    if (options.activityId) {
      this.loadActivity(options.activityId)
    }
  },

  async onShow() {
    if (this.data.activity) {
      wx.showNavigationBarLoading()
      await CloudSync.pull()
      wx.hideNavigationBarLoading()
      this.refreshData()
    }
  },

  onUnload() {
    soundManager.destroy()
    if (this.data.refreshTimer) clearInterval(this.data.refreshTimer)
  },

  loadActivity(activityId) {
    const activity = ActivityStore.getById(activityId)
    if (!activity) {
      wx.showToast({ title: '活动不存在', icon: 'none' })
      return
    }

    // 如果还是published状态，切换为active
    if (activity.status === 'published') {
      ActivityStore.updateStatus(activityId, 'active')
      activity.status = 'active'
    }

    this.setData({ activity })
    this.refreshData()

    // 定时刷新参与者（模拟实时）
    const timer = setInterval(async () => {
      if (this.data.drawState === 'idle') {
        await CloudSync.pull()
        this.refreshData()
      }
    }, 3000)
    this.setData({ refreshTimer: timer })
  },

  refreshData() {
    const { activity } = this.data
    if (!activity) return

    const participants = ParticipantStore.getByActivity(activity.id)
    const eligible = filterEligible(participants, {
      allowRepeatWin: activity.allowRepeatWin,
      wonJoinNext: activity.wonJoinNext
    })
    const drawRecords = DrawRecordStore.getByActivity(activity.id)
    const currentRound = drawRecords.length + 1
    const completedRounds = drawRecords.length

    // 计算奖品剩余
    const prizesWithRemaining = activity.prizes.map((p, i) => {
      const used = drawRecords
        .filter(r => r.prizeIndex === i)
        .reduce((sum, r) => sum + r.winnerIds.length, 0)
      return { ...p, remaining: p.quantity - used }
    })

    // 总轮次 = 所有奖品总数
    const totalRounds = activity.prizes.reduce((sum, p) => sum + Math.ceil(p.quantity / (activity.drawCountPerRound || 1)), 0)

    this.setData({
      participants,
      eligible,
      eligibleCount: eligible.length,
      drawRecords: drawRecords.reverse(),
      currentRound,
      completedRounds,
      totalRounds,
      prizesWithRemaining,
      drawCount: activity.drawCountPerRound || 1
    })
  },

  selectPrize(e) {
    const index = e.currentTarget.dataset.index
    const prize = this.data.prizesWithRemaining[index]
    if (prize.remaining <= 0) return

    this.setData({
      currentPrizeIndex: index,
      currentPrizeName: prize.name,
      drawCount: Math.min(this.data.activity.drawCountPerRound || 1, prize.remaining)
    })
  },

  startDraw() {
    const { currentPrizeIndex, eligible, eligibleCount, drawCount, soundEnabled } = this.data
    if (currentPrizeIndex < 0) {
      wx.showToast({ title: '请先选择奖品', icon: 'none' })
      return
    }
    if (eligibleCount === 0) {
      wx.showToast({ title: '无可抽人员', icon: 'none' })
      return
    }

    // 提示人数不足
    if (eligibleCount < drawCount) {
      wx.showModal({
        title: '提示',
        content: `当前可抽人数(${eligibleCount})少于计划抽取人数(${drawCount})，将以实际人数为准`,
        showCancel: false
      })
    }

    this.setData({ drawState: 'spinning', animState: 'spinning' })

    if (soundEnabled) {
      soundManager.playDrawStart()
      setTimeout(() => soundManager.playSpinning(), 800)
    }
  },

  stopDraw() {
    const { activity, eligible, drawCount, currentPrizeIndex, soundEnabled } = this.data

    if (soundEnabled) {
      soundManager.playSlowdown()
    }

    // 执行抽奖算法
    const result = executeDraw(eligible, {
      drawCount,
      allowRepeatWin: activity.allowRepeatWin,
      wonJoinNext: activity.wonJoinNext
    })

    // 先执行减速动画
    const animComp = this.selectComponent('#drawAnim')
    if (animComp) {
      animComp.slowDown(() => {
        this.setData({
          drawState: 'result',
          animState: 'result',
          currentWinners: result.winners
        })

        if (soundEnabled) {
          soundManager.playWinner(currentPrizeIndex === 0)
        }
      })
    } else {
      // 降级：直接显示结果
      setTimeout(() => {
        this.setData({
          drawState: 'result',
          animState: 'result',
          currentWinners: result.winners
        })
        if (soundEnabled) {
          soundManager.playWinner(currentPrizeIndex === 0)
        }
      }, 1500)
    }
  },

  confirmWinners() {
    const { activity, currentWinners, currentPrizeIndex, currentPrizeName, currentRound } = this.data

    // 保存抽奖记录
    DrawRecordStore.add({
      activityId: activity.id,
      prizeIndex: currentPrizeIndex,
      prizeName: currentPrizeName,
      roundNumber: currentRound,
      winnerIds: currentWinners.map(w => w.id),
      winnerNames: currentWinners.map(w => w.nickname)
    })

    // 更新参与者状态
    currentWinners.forEach(w => {
      ParticipantStore.addWonPrize(w.id, {
        prizeName: currentPrizeName,
        prizeIndex: currentPrizeIndex,
        round: currentRound,
        time: Date.now()
      })
    })

    wx.showToast({ title: '已确认', icon: 'success' })

    // 重置状态
    this.setData({
      drawState: 'idle',
      animState: 'idle',
      currentWinners: [],
      currentPrizeIndex: -1,
      currentPrizeName: ''
    })

    soundManager.stopAll()
    this.refreshData()
  },

  reroll() {
    soundManager.stopAll()
    this.setData({
      drawState: 'idle',
      animState: 'idle',
      currentWinners: []
    })
  },

  toggleSound() {
    const enabled = !this.data.soundEnabled
    soundManager.toggle(enabled)
    this.setData({ soundEnabled: enabled })
  },

  toggleHistory() {
    this.setData({ showHistory: !this.data.showHistory })
  },

  endActivity() {
    wx.showModal({
      title: '结束活动',
      content: '确认结束活动？结束后将无法继续抽奖。',
      confirmColor: '#ef4444',
      success: (res) => {
        if (res.confirm) {
          ActivityStore.updateStatus(this.data.activity.id, 'ended')
          // 将所有 active 状态的参与者标记为 not_won
          ParticipantStore.markNotWon(this.data.activity.id)
          wx.showToast({ title: '活动已结束', icon: 'success' })
          setTimeout(() => {
            wx.redirectTo({ url: '/pages/admin/list/list' })
          }, 1500)
        }
      }
    })
  }
})
