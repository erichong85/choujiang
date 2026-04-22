const { generateAnimationSequence } = require('../../utils/lottery')

Component({
  properties: {
    state: { type: String, value: 'idle' }, // idle / spinning / result
    participants: { type: Array, value: [] },
    winners: { type: Array, value: [] },
    prizeName: { type: String, value: '' },
    isGrandPrize: { type: Boolean, value: false },
    drawCount: { type: Number, value: 1 }
  },

  data: {
    visibleCards: [],
    speed: 150,
    animTimer: null
  },

  observers: {
    'state': function (state) {
      if (state === 'spinning') {
        this.startSpinning()
      } else if (state === 'idle') {
        this.stopSpinning()
      }
    }
  },

  methods: {
    startSpinning() {
      const { participants, drawCount } = this.data
      if (!participants || participants.length === 0) return

      const count = Math.min(drawCount, participants.length)
      let speed = 80

      // 快速随机切换显示的参与者
      const tick = () => {
        const cards = []
        for (let i = 0; i < count; i++) {
          const idx = Math.floor(Math.random() * participants.length)
          cards.push(participants[idx])
        }
        this.setData({ visibleCards: cards, speed })
      }

      tick()
      const timer = setInterval(() => {
        tick()
      }, speed)

      this.setData({ animTimer: timer })
    },

    /**
     * 减速停止动画
     * @param {Function} callback - 停止后回调
     */
    slowDown(callback) {
      const { participants, drawCount, animTimer } = this.data
      if (animTimer) clearInterval(animTimer)

      const count = Math.min(drawCount, participants.length)
      let speed = 100
      let rounds = 0
      const maxRounds = 15

      const decelerate = () => {
        rounds++
        speed += 40 + rounds * 15

        const cards = []
        for (let i = 0; i < count; i++) {
          const idx = Math.floor(Math.random() * participants.length)
          cards.push(participants[idx])
        }
        this.setData({ visibleCards: cards, speed })

        if (rounds < maxRounds) {
          setTimeout(decelerate, speed)
        } else {
          // 动画结束
          if (callback) callback()
        }
      }

      decelerate()
    },

    stopSpinning() {
      const { animTimer } = this.data
      if (animTimer) {
        clearInterval(animTimer)
        this.setData({ animTimer: null, visibleCards: [] })
      }
    }
  },

  detached() {
    this.stopSpinning()
  }
})
