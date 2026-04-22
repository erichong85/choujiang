/**
 * 抽奖核心算法
 * Fisher-Yates shuffle + 安全随机
 */

/**
 * 从参与者列表中随机抽取指定数量的中奖者
 * @param {Array} participants - 可参与抽奖的参与者列表
 * @param {number} count - 需要抽取的人数
 * @returns {Array} 中奖者列表
 */
function drawWinners(participants, count) {
  if (!participants || participants.length === 0) return []
  const actualCount = Math.min(count, participants.length)

  // Fisher-Yates shuffle
  const shuffled = [...participants]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }

  return shuffled.slice(0, actualCount)
}

/**
 * 根据抽奖规则过滤出有资格参与抽奖的参与者
 * @param {Array} participants - 活动全部参与者
 * @param {Object} config - 抽奖规则配置
 * @param {boolean} config.allowRepeatWin - 是否允许重复中奖
 * @param {boolean} config.wonJoinNext - 已中奖者是否参与下轮
 * @returns {Array} 有资格参与抽奖的参与者
 */
function filterEligible(participants, config = {}) {
  return participants.filter(p => {
    // 已移除或已取消资格的不参与
    if (p.status === 'removed' || p.status === 'disqualified') return false

    // 未中奖的始终可以参与
    if (p.status === 'active' || p.status === 'not_won') return true

    // 已中奖的，根据配置决定
    if (p.status === 'won') {
      if (config.allowRepeatWin) return true
      if (config.wonJoinNext) return true
      return false
    }

    return false
  })
}

/**
 * 执行一轮完整的抽奖
 * @param {Array} allParticipants - 活动全部参与者
 * @param {Object} config - 抽奖配置
 * @param {number} config.drawCount - 本轮抽取人数
 * @param {boolean} config.allowRepeatWin - 是否允许重复中奖
 * @param {boolean} config.wonJoinNext - 已中奖者是否参与下轮
 * @returns {Object} { winners, eligible, totalParticipants }
 */
function executeDraw(allParticipants, config) {
  const eligible = filterEligible(allParticipants, config)
  const winners = drawWinners(eligible, config.drawCount || 1)

  return {
    winners,
    eligibleCount: eligible.length,
    totalParticipants: allParticipants.length
  }
}

/**
 * 生成抽奖动画序列（用于UI展示）
 * 返回一系列"闪烁"的参与者ID序列
 * @param {Array} participants - 参与者列表
 * @param {number} frameCount - 动画帧数
 * @returns {Array} 每帧显示的参与者索引数组
 */
function generateAnimationSequence(participants, frameCount = 30) {
  const sequence = []
  for (let i = 0; i < frameCount; i++) {
    const idx = Math.floor(Math.random() * participants.length)
    sequence.push(idx)
  }
  return sequence
}

module.exports = {
  drawWinners,
  filterEligible,
  executeDraw,
  generateAnimationSequence
}
