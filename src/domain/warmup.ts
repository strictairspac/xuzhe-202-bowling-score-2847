import { laneACorrectedSheets, laneAName, laneASignedSheets, laneBName, laneBSheets, scoreGame } from './bowling'
import type { WarmupAdvice } from '../core/types'

/**
 * 热身只剩一条球道：叫到的人用完整个时段，另一人没有补练机会。
 *
 * 两条裁判诉求：
 *  1. 保障「已签成绩领先者」的热身机会（甲道 177 已签，领先乙道 170）；
 *  2. 让「按更正成绩更有可能晋级者」练到球（甲道更正后 152，乙道 170 领先）。
 *
 * 两者冲突时，本规则以「更正后更可能晋级」为点名主依据，同时把已签领先者
 * 错过热身的风险完整写明；点名不改变正式晋级结果（裁判热身结束后才重新签发）。
 */
export function buildWarmupAdvice(correctionSigned: boolean): WarmupAdvice {
  const signedA = scoreGame(laneASignedSheets).total
  const correctedA = scoreGame(laneACorrectedSheets).total
  const scoreB = scoreGame(laneBSheets).total

  const signedLeader = signedA >= scoreB ? laneAName : laneBName
  const projectedLeader = correctedA >= scoreB ? laneAName : laneBName
  const conflict = signedLeader !== projectedLeader
  const recommended = projectedLeader
  const other = recommended === laneAName ? laneBName : laneAName

  const basis =
    `更正成绩：${laneAName} ${correctedA} 分（原签发 ${signedA} 分，两处击瓶数抄错待重新签发），` +
    `${laneBName} ${scoreB} 分（无争议）。按更正后成绩，${projectedLeader}${
      correctedA === scoreB ? '与对手同分' : `领先 ${Math.abs(scoreB - correctedA)} 分`
    }，更可能拿到最后一个晋级席位。`

  const risk = conflict
    ? `已签成绩上${laneAName}以 ${signedA} 比 ${scoreB} 领先 ${signedA - scoreB} 分；若更正卡热身结束后未获重新签发或更正被推翻，${
        other
      }将无缘本次热身且没有补练机会。`
    : `${other}当前已签成绩与更正后预期均不领先，错过本场热身对晋级形势影响较小。`

  return {
    recommended,
    other,
    basis,
    risk,
    signedLeader,
    projectedLeader,
    conflict,
    disclaimer: correctionSigned
      ? '更正卡已重新签发，正式晋级以更正后成绩为准。'
      : '新卡尚未签发：本建议仅用于热身点名，不改变正式晋级结果；裁判将在热身结束后重新签发甲道成绩。',
  }
}
