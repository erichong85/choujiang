Component({
  properties: {
    participants: { type: Array, value: [] },
    maxDisplay: { type: Number, value: 30 },
    animateIndex: { type: Number, value: -1 }
  },

  observers: {
    'participants, maxDisplay': function (participants, maxDisplay) {
      this.setData({
        displayList: participants.slice(0, maxDisplay)
      })
    }
  },

  data: {
    displayList: []
  }
})
