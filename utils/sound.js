/**
 * 音效管理器
 * 使用 wx.createInnerAudioContext() 管理各场景音效
 */

const soundMap = {
  drumroll: '/static/sounds/drumroll.mp3',
  spinning: '/static/sounds/spinning.mp3',
  slowdown: '/static/sounds/slowdown.mp3',
  winner: '/static/sounds/winner.mp3',
  grandPrize: '/static/sounds/grand_prize.mp3',
  consolation: '/static/sounds/consolation.mp3'
}

class SoundManager {
  constructor() {
    this.audioContexts = {}
    this.enabled = true
    this.volume = 1.0
  }

  /**
   * 初始化音效上下文
   */
  init() {
    Object.keys(soundMap).forEach(key => {
      const ctx = wx.createInnerAudioContext()
      ctx.src = soundMap[key]
      ctx.volume = this.volume
      ctx.onError((err) => {
        console.warn(`Sound [${key}] load error:`, err)
      })
      this.audioContexts[key] = ctx
    })
  }

  /**
   * 播放指定音效
   * @param {string} name - 音效名称
   * @param {boolean} loop - 是否循环
   */
  play(name, loop = false) {
    if (!this.enabled) return
    const ctx = this.audioContexts[name]
    if (!ctx) {
      console.warn(`Sound [${name}] not found`)
      return
    }
    ctx.loop = loop
    ctx.stop()
    ctx.seek(0)
    ctx.play()
  }

  /**
   * 停止指定音效
   */
  stop(name) {
    const ctx = this.audioContexts[name]
    if (ctx) ctx.stop()
  }

  /**
   * 停止所有音效
   */
  stopAll() {
    Object.values(this.audioContexts).forEach(ctx => ctx.stop())
  }

  /**
   * 设置音量
   * @param {number} vol - 0~1
   */
  setVolume(vol) {
    this.volume = vol
    Object.values(this.audioContexts).forEach(ctx => {
      ctx.volume = vol
    })
  }

  /**
   * 开启/关闭音效
   */
  toggle(enabled) {
    this.enabled = enabled
    if (!enabled) this.stopAll()
  }

  /**
   * 销毁所有音频上下文
   */
  destroy() {
    Object.values(this.audioContexts).forEach(ctx => ctx.destroy())
    this.audioContexts = {}
  }

  /**
   * 播放抽奖开始音效序列
   */
  playDrawStart() {
    this.play('drumroll')
  }

  /**
   * 播放滚动中音效
   */
  playSpinning() {
    this.stop('drumroll')
    this.play('spinning', true)
  }

  /**
   * 播放减速音效
   */
  playSlowdown() {
    this.stop('spinning')
    this.play('slowdown')
  }

  /**
   * 播放中奖揭晓音效
   * @param {boolean} isGrandPrize - 是否为一等奖
   */
  playWinner(isGrandPrize = false) {
    this.stopAll()
    this.play(isGrandPrize ? 'grandPrize' : 'winner')
  }

  /**
   * 播放未中奖音效
   */
  playConsolation() {
    this.play('consolation')
  }
}

// 单例导出
const soundManager = new SoundManager()

module.exports = {
  soundManager,
  SoundManager
}
