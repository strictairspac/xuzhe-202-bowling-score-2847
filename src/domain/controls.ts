import type { Field, Scenario } from '../core/types'

export const controls: Field[] = [
  {
    "key": "until",
    "label": "回放到第几格",
    "type": "number",
    "unit": "格",
    "min": 1,
    "max": 10,
    "step": 1
  },
  {
    "key": "target",
    "label": "本局目标",
    "type": "number",
    "unit": "分",
    "min": 1,
    "max": 300,
    "step": 1
  }
]

export const scenarios: Scenario[] = [
  {
    "name": "整局复核",
    "description": "核算十格含末格加球",
    "values": {
      "until": 10,
      "target": 170
    }
  },
  {
    "name": "半局回放",
    "description": "只采用头五格已投出的球",
    "values": {
      "until": 5,
      "target": 170
    }
  },
  {
    "name": "末格之前",
    "description": "查看末格投球前的奖励缺口",
    "values": {
      "until": 9,
      "target": 180
    }
  }
]
