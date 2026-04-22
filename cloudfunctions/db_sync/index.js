const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { action, data } = event
  
  if (action === 'push') {
    try {
      await db.collection('global_store').doc('mvp').set({ data: data })
      return { success: true }
    } catch (e) {
      // 找不到文档/集合时，用add创建初始数据底座
      await db.collection('global_store').add({
        data: Object.assign({}, data, { _id: 'mvp' })
      })
      return { success: true, init: true }
    }
  }
  
  if (action === 'pull') {
    try {
      const res = await db.collection('global_store').doc('mvp').get()
      return { success: true, data: res.data }
    } catch (e) {
      return { success: false, data: null }
    }
  }
}
