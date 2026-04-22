const { ActivityStore, ParticipantStore, generateId, CloudSync } = require('../../../utils/storage')

Page({
  data: {
    activity: null,
    participantCount: 0,
    totalPrizes: 0,
    hasJoined: false,
    userInfo: { nickName: '', avatarUrl: '' },
    myParticipant: null,
    needSetupProfile: false
  },

  async onLoad(options) {
    wx.showLoading({ title: '连接云端数据中...' })
    await CloudSync.pull()
    wx.hideLoading()
    
    let activityId = options.activityId
    
    // 如果是通过微信原生扫码（小程序码）进入，参数可能在 scene 中
    if (options.scene) {
      const scene = decodeURIComponent(options.scene)
      // 如果是用我们那个扫一扫生成的，如果它被转成小程序码
      if (scene.startsWith('lottery_activity:')) {
        activityId = scene.split(':')[1]
      } else {
        activityId = scene
      }
    }

    if (activityId) {
      const activity = ActivityStore.getById(activityId)
      if (activity) {
        this.initActivity(activity)
      } else {
        wx.showToast({ title: '活动不存在', icon: 'error' })
      }
    }
  },

  initActivity(activity) {
    let count = ParticipantStore.getCount(activity.id)
    const total = activity.prizes.reduce((s, p) => s + p.quantity, 0)
    
    // 获取或生成当前用户的唯一标志
    let myOpenId = wx.getStorageSync('myOpenId')
    if (!myOpenId) {
      myOpenId = generateId()
      wx.setStorageSync('myOpenId', myOpenId)
    }

    // 获取缓存的头像昵称
    let savedUserInfo = wx.getStorageSync('myUserInfo') || { nickName: '', avatarUrl: '' }
    
    let participant = ParticipantStore.findByOpenId(activity.id, myOpenId)
    let hasJoined = !!participant
    let needSetupProfile = false

    if (!hasJoined) {
      // 🎉 自动加入抽奖
      participant = ParticipantStore.add({
        activityId: activity.id,
        openid: myOpenId,
        nickname: savedUserInfo.nickName || `观众${Math.floor(Math.random() * 9999)}`,
        avatarUrl: savedUserInfo.avatarUrl || '',
        source: 'scan'
      })
      hasJoined = true
      count += 1
      wx.showToast({ title: '已自动加入抽奖群', icon: 'success' })
    }

    // 检查是否需要完善信息
    if (!participant.nickname || participant.nickname.startsWith('观众') || !participant.avatarUrl) {
       needSetupProfile = true
    }

    this.setData({
      activity,
      participantCount: count,
      totalPrizes: total,
      hasJoined,
      myParticipant: participant,
      userInfo: {
        nickName: participant.nickname.startsWith('观众') ? '' : participant.nickname,
        avatarUrl: participant.avatarUrl
      },
      needSetupProfile
    })
  },

  onChooseAvatar(e) {
    const { avatarUrl } = e.detail
    this.setData({
      'userInfo.avatarUrl': avatarUrl
    })
    this.updateParticipantProfile()
  },

  onNicknameChange(e) {
    const nickName = e.detail.value
    this.setData({
      'userInfo.nickName': nickName
    })
    this.updateParticipantProfile()
  },

  updateParticipantProfile() {
    const { userInfo, myParticipant } = this.data
    
    // 只有都有值时才存入缓存，说明是个完整的简历
    if (userInfo.nickName && userInfo.avatarUrl) {
      wx.setStorageSync('myUserInfo', userInfo)
      // 更新状态，隐藏提示区
      this.setData({ needSetupProfile: false })
      wx.showToast({ title: '信息更新成功', icon: 'success' })
    }
    
    // 更新 ParticipantStore
    if (myParticipant) {
      const updated = ParticipantStore.update(myParticipant.id, {
        nickname: userInfo.nickName || myParticipant.nickname,
        avatarUrl: userInfo.avatarUrl || myParticipant.avatarUrl
      })
      this.setData({ myParticipant: updated })
    }
  },

  goWaiting() {
    wx.navigateTo({
      url: `/pages/user/waiting/waiting?activityId=${this.data.activity.id}`
    })
  },

  goHome() {
    wx.redirectTo({ url: '/pages/index/index' })
  },

  onShareAppMessage() {
    if (!this.data.activity) return
    return {
      title: `快来参与「${this.data.activity.name}」抽奖！`,
      path: `/pages/user/join/join?activityId=${this.data.activity.id}`
    }
  }
})
