/** Settings › Library notebook: Brain's own rows. */
export const zhHantNotebookSettings = {
  labels: {
    enabled: 'Brain 的筆記本',
    minIdleMinutes: '寫入前等待（分鐘）',
    maxPerRun: '每小時檢查的對話數',
    maxPerDay: '每日上限',
    minMessages: '值得寫成頁面的最短對話',
    includeProfiles: '包含其他設定檔'
  },
  descriptions: {
    enabled:
      'Brain 會自己在資料庫裡寫筆記：每段結束的對話都會寫下決定和待辦，並展示它如何運作。你可以閱讀、更正並復原它寫的一切。',
    minIdleMinutes: '對話安靜多久之後，Brain 才會寫入。',
    maxPerRun: '每小時最多寫入的對話數。',
    maxPerDay: '每天最多寫入的對話數（每段會用一次小模型呼叫）。',
    minMessages: '訊息少於這個數的對話會被略過。',
    includeProfiles: '也寫入其他設定檔中的對話，放在「設定檔」下並標明名稱。'
  }
}
