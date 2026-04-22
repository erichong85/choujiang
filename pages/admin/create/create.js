const { ActivityStore } = require('../../../utils/storage')

Page({
  data: {
    currentStep: 1,
    editingId: null,
    totalPrizeCount: 0,
    form: {
      name: '',
      description: '',
      startDate: '',
      endDate: '',
      prizes: [
        { name: '', quantity: '', description: '' }
      ],
      hasParticipationPrize: false,
      participationPrizeName: '',
      drawCountPerRound: '1',
      allowRepeatWin: false,
      wonJoinNext: false
    }
  },

  onLoad(options) {
    if (options.activityId) {
      // 编辑模式
      const activity = ActivityStore.getById(options.activityId)
      if (activity) {
        this.setData({
          editingId: activity.id,
          form: {
            name: activity.name,
            description: activity.description,
            startDate: activity.startTime,
            endDate: activity.endTime,
            prizes: activity.prizes.length > 0 ? activity.prizes : [{ name: '', quantity: '', description: '' }],
            hasParticipationPrize: activity.hasParticipationPrize,
            participationPrizeName: activity.participationPrizeName || '',
            drawCountPerRound: String(activity.drawCountPerRound || 1),
            allowRepeatWin: activity.allowRepeatWin,
            wonJoinNext: activity.wonJoinNext
          }
        })
        this.calcTotalPrize()
      }
    }
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field
    this.setData({ [`form.${field}`]: e.detail.value })
  },

  onDateChange(e) {
    const field = e.currentTarget.dataset.field
    this.setData({ [`form.${field}`]: e.detail.value })
  },

  onPrizeInput(e) {
    const { index, field } = e.currentTarget.dataset
    this.setData({ [`form.prizes[${index}].${field}`]: e.detail.value })
    if (field === 'quantity') this.calcTotalPrize()
  },

  onSwitchChange(e) {
    const field = e.currentTarget.dataset.field
    this.setData({ [`form.${field}`]: e.detail.value })
  },

  toggleParticipationPrize(e) {
    this.setData({ 'form.hasParticipationPrize': e.detail.value })
  },

  addPrize() {
    const prizes = this.data.form.prizes
    if (prizes.length >= 10) {
      wx.showToast({ title: '最多10个等级', icon: 'none' })
      return
    }
    prizes.push({ name: '', quantity: '', description: '' })
    this.setData({ 'form.prizes': prizes })
  },

  removePrize(e) {
    const idx = e.currentTarget.dataset.index
    const prizes = this.data.form.prizes
    prizes.splice(idx, 1)
    this.setData({ 'form.prizes': prizes })
    this.calcTotalPrize()
  },

  calcTotalPrize() {
    const total = this.data.form.prizes.reduce((sum, p) => sum + (parseInt(p.quantity) || 0), 0)
    this.setData({ totalPrizeCount: total })
  },

  goStep(e) {
    const step = parseInt(e.currentTarget.dataset.step)
    if (step <= this.data.currentStep) {
      this.setData({ currentStep: step })
    }
  },

  prevStep() {
    if (this.data.currentStep > 1) {
      this.setData({ currentStep: this.data.currentStep - 1 })
    }
  },

  nextStep() {
    const { currentStep, form } = this.data

    // 校验
    if (currentStep === 1) {
      if (!form.name.trim()) {
        wx.showToast({ title: '请输入活动名称', icon: 'none' })
        return
      }
      if (!form.startDate || !form.endDate) {
        wx.showToast({ title: '请选择活动时间', icon: 'none' })
        return
      }
      if (form.endDate < form.startDate) {
        wx.showToast({ title: '结束时间须晚于开始时间', icon: 'none' })
        return
      }
    }

    if (currentStep === 2) {
      const validPrizes = form.prizes.filter(p => p.name.trim() && parseInt(p.quantity) > 0)
      if (validPrizes.length === 0) {
        wx.showToast({ title: '请至少配置一个奖品', icon: 'none' })
        return
      }
    }

    if (currentStep < 3) {
      this.setData({ currentStep: currentStep + 1 })
      this.calcTotalPrize()
    } else {
      this.publishActivity()
    }
  },

  publishActivity() {
    const { form, editingId } = this.data
    const prizes = form.prizes
      .filter(p => p.name.trim() && parseInt(p.quantity) > 0)
      .map((p, i) => ({
        name: p.name.trim(),
        quantity: parseInt(p.quantity),
        description: p.description || '',
        levelOrder: i + 1
      }))

    const data = {
      name: form.name.trim(),
      description: form.description.trim(),
      startTime: form.startDate,
      endTime: form.endDate,
      prizes,
      hasParticipationPrize: form.hasParticipationPrize,
      participationPrizeName: form.participationPrizeName,
      drawCountPerRound: parseInt(form.drawCountPerRound) || 1,
      allowRepeatWin: form.allowRepeatWin,
      wonJoinNext: form.wonJoinNext
    }

    let activity
    if (editingId) {
      activity = ActivityStore.update(editingId, { ...data, status: 'published' })
    } else {
      activity = ActivityStore.create(data)
      ActivityStore.updateStatus(activity.id, 'published')
    }

    wx.showToast({ title: '活动已发布！', icon: 'success' })
    setTimeout(() => {
      wx.redirectTo({ url: `/pages/admin/qrcode/qrcode?activityId=${activity.id}` })
    }, 1500)
  }
})
