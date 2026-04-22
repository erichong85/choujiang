Page({
  data: {
    features: [
      { icon: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' width='24' height='24'><path d='M13 2.05v8h6l-9 12v-8H4l9-12z' fill='%23fa5151' /></svg>", title: '极速配置', desc: '5分钟完成活动设置' },
      { icon: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' width='24' height='24'><path d='M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3z' fill='%23ffc300' /></svg>", title: '公平公正', desc: '安全随机算法' },
      { icon: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' width='24' height='24'><path d='M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z' fill='%236bb5ff' /></svg>", title: '音效氛围', desc: '沉浸式体验' },
      { icon: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' width='24' height='24'><path d='M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zM9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4z' fill='%2307c160' /></svg>", title: '数据留存', desc: '完整记录可追溯' }
    ]
  },

  goAdmin() {
    wx.navigateTo({ url: '/pages/admin/list/list' })
  },

  goScan() {
    wx.showActionSheet({
      itemList: ['📷 扫一扫二维码', '✍️ 手动输入活动ID'],
      success: (res) => {
        if (res.tapIndex === 0) {
          // 调用微信扫一扫
          wx.scanCode({
            success: (scanRes) => {
              const result = scanRes.result
              if (result && result.startsWith('lottery_activity:')) {
                const activityId = result.split(':')[1]
                wx.navigateTo({
                  url: `/pages/user/join/join?activityId=${activityId}`
                })
              } else {
                wx.showToast({ title: '无法识别此二维码', icon: 'none' })
              }
            }
          })
        } else if (res.tapIndex === 1) {
          // 原本的手动输入框
          wx.showModal({
            title: '参与抽奖',
            content: '请输入活动ID',
            editable: true,
            placeholderText: '输入活动ID',
            success: (modalRes) => {
              if (modalRes.confirm && modalRes.content) {
                wx.navigateTo({
                  url: `/pages/user/join/join?activityId=${modalRes.content.trim()}`
                })
              }
            }
          })
        }
      }
    })
  },

  onShareAppMessage() {
    return {
      title: '幸运抽奖 - 让每一次活动都充满惊喜',
      path: '/pages/index/index'
    }
  }
})
