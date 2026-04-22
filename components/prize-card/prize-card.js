Component({
  properties: {
    name: { type: String, value: '' },
    quantity: { type: Number, value: 0 },
    remaining: { type: Number, value: undefined },
    description: { type: String, value: '' },
    levelText: { type: String, value: '奖品' },
    mode: { type: String, value: 'normal' } // normal / compact
  }
})
