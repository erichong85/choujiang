const { ActivityStore, ParticipantStore, CloudSync } = require('../../../utils/storage')

Page({
  data: {
    activities: [],
    statusMap: {
      draft: '草稿',
      published: '已发布',
      active: '进行中',
      ended: '已结束'
    }
  },

  async onShow() {
    wx.showNavigationBarLoading()
    await CloudSync.pull()
    wx.hideNavigationBarLoading()
    this.loadActivities()
  },

  loadActivities() {
    const activities = ActivityStore.getAll().map(a => ({
      ...a,
      participantCount: ParticipantStore.getCount(a.id)
    }))
    this.setData({ activities })
  },

  goCreate() {
    wx.navigateTo({ url: '/pages/admin/create/create' })
  },

  goConsole(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/admin/console/console?activityId=${id}` })
  },

  goQrcode(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/admin/qrcode/qrcode?activityId=${id}` })
  },

  goDetail(e) {
    const id = e.currentTarget.dataset.id
    const activity = ActivityStore.getById(id)
    if (activity && activity.status === 'draft') {
      // 草稿状态进入编辑
      wx.navigateTo({ url: `/pages/admin/create/create?activityId=${id}` })
    }
  },

  deleteActivity(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '确认删除',
      content: '删除后不可恢复，确定要删除这个活动吗？',
      confirmColor: '#ef4444',
      success: (res) => {
        if (res.confirm) {
          ActivityStore.delete(id)
          this.loadActivities()
          wx.showToast({ title: '已删除', icon: 'success' })
        }
      }
    })
  }
})
