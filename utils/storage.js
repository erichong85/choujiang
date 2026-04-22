/**
 * 本地存储封装 - 模拟后端数据层
 * 数据结构对齐 PRD 6.1 数据模型
 */

const KEYS = {
  ACTIVITIES: 'activities',
  PARTICIPANTS: 'participants',
  DRAW_RECORDS: 'drawRecords'
}

// ========== 通用存储操作 ==========
let cloudInitialized = false;
function initCloud() {
  if (!cloudInitialized && wx.cloud) {
    wx.cloud.init({ env: 'cloud1-4gxot3r1fad62776', traceUser: true })
    cloudInitialized = true
  }
}

const CloudSync = {
  async pull() {
    initCloud()
    try {
      const res = await wx.cloud.callFunction({ name: 'db_sync', data: { action: 'pull' } })
      if (res.result && res.result.success && res.result.data) {
        wx.setStorageSync(KEYS.ACTIVITIES, res.result.data.activities || [])
        wx.setStorageSync(KEYS.PARTICIPANTS, res.result.data.participants || [])
        wx.setStorageSync(KEYS.DRAW_RECORDS, res.result.data.drawRecords || [])
      }
    } catch (err) {
      console.error('Cloud pull error', err)
    }
  },
  push() {
    initCloud()
    const data = {
      activities: wx.getStorageSync(KEYS.ACTIVITIES) || [],
      participants: wx.getStorageSync(KEYS.PARTICIPANTS) || [],
      drawRecords: wx.getStorageSync(KEYS.DRAW_RECORDS) || []
    }
    wx.cloud.callFunction({ name: 'db_sync', data: { action: 'push', data } }).catch(console.error)
  }
}

function getList(key) {
  return wx.getStorageSync(key) || []
}

function saveList(key, list) {
  wx.setStorageSync(key, list)
  CloudSync.push() // 自动静默触发云端同步
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9)
}

// ========== Activity ==========
const ActivityStore = {
  getAll() {
    return getList(KEYS.ACTIVITIES)
  },

  getById(id) {
    return this.getAll().find(a => a.id === id) || null
  },

  create(data) {
    const activities = this.getAll()
    const activity = {
      id: generateId(),
      name: data.name || '',
      description: data.description || '',
      coverImage: data.coverImage || '',
      startTime: data.startTime || '',
      endTime: data.endTime || '',
      status: 'draft', // draft / published / active / ended
      themeId: 'default',
      allowRepeatWin: data.allowRepeatWin || false,
      wonJoinNext: data.wonJoinNext || false,
      drawCountPerRound: data.drawCountPerRound || 1,
      maxDraws: data.maxDraws || 0, // 0 = 不限
      hasParticipationPrize: data.hasParticipationPrize || false,
      participationPrizeName: data.participationPrizeName || '',
      prizes: data.prizes || [],
      currentRound: 0,
      createdBy: data.createdBy || '',
      createdAt: Date.now(),
      updatedAt: Date.now()
    }
    activities.unshift(activity)
    saveList(KEYS.ACTIVITIES, activities)
    return activity
  },

  update(id, data) {
    const activities = this.getAll()
    const idx = activities.findIndex(a => a.id === id)
    if (idx === -1) return null
    activities[idx] = { ...activities[idx], ...data, updatedAt: Date.now() }
    saveList(KEYS.ACTIVITIES, activities)
    return activities[idx]
  },

  updateStatus(id, status) {
    return this.update(id, { status })
  },

  delete(id) {
    const activities = this.getAll().filter(a => a.id !== id)
    saveList(KEYS.ACTIVITIES, activities)
  },

  // 获取某个活动的奖品的剩余数量
  getPrizeRemaining(activityId, prizeIndex) {
    const activity = this.getById(activityId)
    if (!activity || !activity.prizes[prizeIndex]) return 0
    const prize = activity.prizes[prizeIndex]
    const records = DrawRecordStore.getByActivity(activityId)
    const usedCount = records.filter(r => r.prizeIndex === prizeIndex)
      .reduce((sum, r) => sum + r.winnerIds.length, 0)
    return prize.quantity - usedCount
  }
}

// ========== Participant ==========
const ParticipantStore = {
  getAll() {
    return getList(KEYS.PARTICIPANTS)
  },

  getByActivity(activityId) {
    return this.getAll().filter(p => p.activityId === activityId)
  },

  getActiveByActivity(activityId) {
    return this.getByActivity(activityId).filter(p => p.status === 'active')
  },

  findByOpenId(activityId, openid) {
    return this.getByActivity(activityId).find(p => p.openid === openid) || null
  },

  add(data) {
    const participants = this.getAll()
    // 检查是否已存在
    const existing = participants.find(
      p => p.activityId === data.activityId && p.openid === data.openid
    )
    if (existing) return existing

    const participant = {
      id: generateId(),
      activityId: data.activityId,
      openid: data.openid || generateId(),
      nickname: data.nickname || '匿名用户',
      avatarUrl: data.avatarUrl || '',
      phone: data.phone || '',
      department: data.department || '',
      joinTime: Date.now(),
      status: 'active', // active / won / not_won / removed
      source: data.source || 'scan',
      wonPrizes: []
    }
    participants.push(participant)
    saveList(KEYS.PARTICIPANTS, participants)
    return participant
  },

  updateStatus(id, status) {
    const participants = this.getAll()
    const idx = participants.findIndex(p => p.id === id)
    if (idx === -1) return
    participants[idx].status = status
    saveList(KEYS.PARTICIPANTS, participants)
    return participants[idx]
  },

  update(id, data) {
    const participants = this.getAll()
    const idx = participants.findIndex(p => p.id === id)
    if (idx === -1) return null
    participants[idx] = { ...participants[idx], ...data }
    saveList(KEYS.PARTICIPANTS, participants)
    return participants[idx]
  },

  addWonPrize(id, prizeInfo) {
    const participants = this.getAll()
    const idx = participants.findIndex(p => p.id === id)
    if (idx === -1) return
    participants[idx].status = 'won'
    participants[idx].wonPrizes.push(prizeInfo)
    saveList(KEYS.PARTICIPANTS, participants)
    return participants[idx]
  },

  markNotWon(activityId) {
    const participants = this.getAll()
    participants.forEach(p => {
      if (p.activityId === activityId && p.status === 'active') {
        p.status = 'not_won'
      }
    })
    saveList(KEYS.PARTICIPANTS, participants)
  },

  remove(id) {
    const participants = this.getAll()
    const idx = participants.findIndex(p => p.id === id)
    if (idx === -1) return
    participants[idx].status = 'removed'
    saveList(KEYS.PARTICIPANTS, participants)
  },

  getCount(activityId) {
    return this.getByActivity(activityId).filter(p => p.status !== 'removed').length
  }
}

// ========== DrawRecord ==========
const DrawRecordStore = {
  getAll() {
    return getList(KEYS.DRAW_RECORDS)
  },

  getByActivity(activityId) {
    return this.getAll().filter(r => r.activityId === activityId)
  },

  add(data) {
    const records = this.getAll()
    const record = {
      id: generateId(),
      activityId: data.activityId,
      prizeIndex: data.prizeIndex,
      prizeName: data.prizeName || '',
      roundNumber: data.roundNumber || 1,
      winnerIds: data.winnerIds || [],
      winnerNames: data.winnerNames || [],
      drawTime: Date.now(),
      isManualOverride: data.isManualOverride || false
    }
    records.push(record)
    saveList(KEYS.DRAW_RECORDS, records)
    return record
  },

  getMaxRound(activityId) {
    const records = this.getByActivity(activityId)
    if (records.length === 0) return 0
    return Math.max(...records.map(r => r.roundNumber))
  }
}

module.exports = {
  ActivityStore,
  ParticipantStore,
  DrawRecordStore,
  generateId,
  CloudSync
}
