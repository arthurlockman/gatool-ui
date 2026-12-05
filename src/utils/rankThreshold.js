import { matchHasPostedResult } from "./playoffReserveEdits";

function number(value) {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function roundedAverage(total, count) {
  return count ? Math.floor((200 * total + count) / (2 * count)) : 0;
}

function neededForAverage(total, count) {
  const target = roundedAverage(total, count);
  return Math.max(0, Math.ceil(((2 * target + 1) * (count + 1) - 200 * total) / 200));
}

function ftcRankingPoints(match, alliance) {
  const red = number(match.scoreRedFinal);
  const blue = number(match.scoreBlueFinal);
  const bonuses = [alliance.swarmRP, alliance.pollinator1RP, alliance.pollinator2RP];
  if (red === null || blue === null || bonuses.some(value => typeof value !== "boolean")) return null;
  const own = alliance.alliance.toLowerCase() === "red" ? red : blue;
  const other = alliance.alliance.toLowerCase() === "red" ? blue : red;
  return (own > other ? 3 : own === other ? 1 : 0) + bonuses.filter(Boolean).length;
}

/**
 * Estimate the score needed to increase this team's own pre-match average.
 * Earlier results must be posted before the match starts; for an unstarted
 * match, use posted matches with a lower qualification number.
 */
export function rankThreshold({ team, match, year, ftcMode, firstGlobalMode, dataSource, qualMatches, unsupportedEvent }) {
  if (String(year) !== "2026" || match?.tournamentLevel?.toLowerCase() !== "qualification" ||
      unsupportedEvent || team?.surrogate || !team?.teamNumber || !Array.isArray(qualMatches)) return null;
  if (dataSource !== (firstGlobalMode ? "FIRST Global" : ftcMode ? "FTC API" : "FRC")) return null;

  const matchNumber = number(match.matchNumber);
  const start = Date.parse(match.actualStartTime);
  if (!Number.isInteger(matchNumber) || matchNumber < 1 || match.isReplay) return null;
  let total = 0;
  let count = 0;
  const scores = [];

  for (const previous of qualMatches) {
    if (previous.matchNumber === match.matchNumber) continue;
    const member = previous.teams?.find(t => String(t.teamNumber) === String(team.teamNumber));
    if (!member || member.surrogate) continue;
    const posted = Date.parse(previous.postResultTime);
    const previousStart = Date.parse(previous.actualStartTime);
    if (previous.isReplay) {
      if (!Number.isFinite(posted) || previous.ambiguousReplayScores ||
          qualMatches.filter(m => number(m.matchNumber) === number(previous.matchNumber)).length !== 1) return null;
      if (Number.isFinite(start) && posted >= start && number(previous.matchNumber) < matchNumber) return null;
      if (!Number.isFinite(start) && matchHasPostedResult(match)) return null;
    }
    if (Number.isFinite(start)) {
      if (Number.isFinite(posted) && posted >= start) continue;
      if (!Number.isFinite(posted) && Number.isFinite(previousStart) && previousStart >= start) continue;
      if (!Number.isFinite(posted) && !Number.isFinite(previousStart) && number(previous.matchNumber) >= matchNumber) continue;
    } else if (number(previous.matchNumber) >= matchNumber) {
      continue;
    }
    if (!matchHasPostedResult(previous)) return null;
    if (member.dq !== true && member.dq !== false) return null;
    const side = member.station?.toLowerCase().startsWith("red") ? "Red"
      : member.station?.toLowerCase().startsWith("blue") ? "Blue" : null;
    if (!side) return null;

    if (firstGlobalMode) {
      if (member.dq) return null;
      const score = number(previous[`score${side}Final`]);
      if (score === null || !Number.isInteger(score) || score < 0) return null;
      scores.push(score);
      continue;
    }

    const alliance = previous.scores?.alliances?.find(a => a.alliance?.toLowerCase() === side.toLowerCase());
    if (!alliance) return null;
    const rp = ftcMode ? ftcRankingPoints(previous, alliance) : number(alliance.rp);
    if (rp === null || !Number.isInteger(rp) || rp < 0) return null;
    total += member.dq ? 0 : rp;
    count++;
  }

  if (firstGlobalMode) {
    if (!scores.length) return 1;
    if (scores.length === 1) return null;
    const sum = scores.reduce((a, b) => a + b, 0);
    const lowest = Math.min(...scores);
    const countedTotal = sum - lowest;
    const target = roundedAverage(countedTotal, scores.length - 1);
    return Math.max(lowest + 1,
      Math.ceil(((2 * target + 1) * scores.length - 200 * countedTotal) / 200));
  }
  return neededForAverage(total, count);
}
