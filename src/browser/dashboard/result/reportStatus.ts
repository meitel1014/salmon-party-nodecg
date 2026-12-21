import type { AggregationRow, BroadcastRow } from '../../../schemas';
import { buildTeamRowIndex, normalizeTeamName } from '../../../teamName';

export interface ReportStatus {
  /** そのシナリオに出るチーム数（チーム情報 CSV 由来） */
  total: number;
  /** 出るチームのうち、集計データに報告があるチーム数 */
  reported: number;
  /** 未報告のチーム名。チーム情報 CSV の並び順 */
  unreported: string[];
  /** 集計データにあるが、出るチームのどれとも一致しないチーム名。報告済みには数えない */
  unmatched: string[];
}

/**
 * 選択中シナリオの報告状況を数える。
 *
 * 基準は broadcastSchedule（チーム情報 CSV）にあるそのシナリオのチーム。
 * 集計データのチーム名は、結果画面のメンバー欄と同じ突合キー（NFKC + 空白除去）で照合する。
 * 出るチームが 0 件のシナリオは数えようがないため null を返す。
 */
export function summarizeReports(
  aggregation: readonly AggregationRow[],
  broadcastSchedule: readonly BroadcastRow[],
  scenarioNumber: number
): ReportStatus | null {
  const teamRows = buildTeamRowIndex(broadcastSchedule, scenarioNumber);
  if (teamRows.size === 0) return null;

  const reportedKeys = new Set<string>();
  const unmatched: string[] = [];
  for (const row of aggregation) {
    if (row.scenarioNumber !== scenarioNumber) continue;
    const key = normalizeTeamName(row.teamName);
    if (teamRows.has(key)) reportedKeys.add(key);
    else unmatched.push(row.teamName);
  }

  const unreported = [...teamRows]
    .filter(([key]) => !reportedKeys.has(key))
    .map(([, row]) => row.teamName);

  return { total: teamRows.size, reported: reportedKeys.size, unreported, unmatched };
}
