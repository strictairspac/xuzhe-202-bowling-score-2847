import type { Field, Item } from '../core/types'

export const fields: Field[] = [
  {
    "key": "frame",
    "label": "格号",
    "type": "number",
    "unit": "格",
    "min": 1,
    "max": 10,
    "step": 1
  },
  {
    "key": "rolls",
    "label": "击瓶数（逗号分隔）",
    "type": "text"
  }
]

export const seedRecords: Item[] = [
  {
    "id": "202-1",
    "name": "第 1 格",
    "group": "甲道前段",
    "note": "开局全中",
    "values": {
      "frame": 1,
      "rolls": "10"
    }
  },
  {
    "id": "202-2",
    "name": "第 2 格",
    "group": "甲道前段",
    "note": "补中",
    "values": {
      "frame": 2,
      "rolls": "7,3"
    }
  },
  {
    "id": "202-3",
    "name": "第 3 格",
    "group": "甲道前段",
    "note": "第二球落沟",
    "values": {
      "frame": 3,
      "rolls": "9,0"
    }
  },
  {
    "id": "202-4",
    "name": "第 4 格",
    "group": "甲道前段",
    "note": "连中起点",
    "values": {
      "frame": 4,
      "rolls": "10"
    }
  },
  {
    "id": "202-5",
    "name": "第 5 格",
    "group": "甲道前段",
    "note": "连中第二格",
    "values": {
      "frame": 5,
      "rolls": "10"
    }
  },
  {
    "id": "202-6",
    "name": "第 6 格",
    "group": "甲道后段",
    "note": "连中第三格",
    "values": {
      "frame": 6,
      "rolls": "10"
    }
  },
  {
    "id": "202-7",
    "name": "第 7 格",
    "group": "甲道后段",
    "note": "五瓶未倒",
    "values": {
      "frame": 7,
      "rolls": "2,3"
    }
  },
  {
    "id": "202-8",
    "name": "第 8 格",
    "group": "甲道后段",
    "note": "补中追分",
    "values": {
      "frame": 8,
      "rolls": "6,4"
    }
  },
  {
    "id": "202-9",
    "name": "第 9 格",
    "group": "甲道后段",
    "note": "末格前补中",
    "values": {
      "frame": 9,
      "rolls": "7,3"
    }
  },
  {
    "id": "202-10",
    "name": "第 10 格",
    "group": "甲道后段",
    "note": "加球扫清余瓶",
    "values": {
      "frame": 10,
      "rolls": "10,8,2"
    }
  }
]
