import { matchHasPostedResult } from "./playoffReserveEdits";

function number(value) {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function roundedAverage(total, count) {
  return count ? Math.floor((200 * total + count) / (2 * count)) : 0;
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

function ambiguousReplay(previous, context, posted) {
  if (!previous.isReplay) return false;
  if (!Number.isFinite(posted) || previous.ambiguousReplayScores ||
      context.qualMatches.filter(m => number(m.matchNumber) === number(previous.matchNumber)).length !== 1) return true;
  if (Number.isFinite(context.start) && posted >= context.start &&
      number(previous.matchNumber) < context.matchNumber) return true;
  return !Number.isFinite(context.start) && matchHasPostedResult(context.match);
}

function isAfterSelectedMatch(previous, context, posted) {
  const previousStart = Date.parse(previous.actualStartTime);
  if (!Number.isFinite(context.start)) return number(previous.matchNumber) >= context.matchNumber;
  if (Number.isFinite(posted)) return posted >= context.start;
  if (Number.isFinite(previousStart)) return previousStart >= context.start;
  return number(previous.matchNumber) >= context.matchNumber;
}

function firstGlobalScore(previous, member, side) {
  if (member.dq) return null;
  const score = number(previous[`score${side}Final`]);
  return score !== null && Number.isInteger(score) && score >= 0 ? score : null;
}

function priorResult(previous, member, context) {
  if (!matchHasPostedResult(previous) || (member.dq !== true && member.dq !== false)) return null;
  const side = member.station?.toLowerCase().startsWith("red") ? "Red"
    : member.station?.toLowerCase().startsWith("blue") ? "Blue" : null;
  if (!side) return null;
  if (context.firstGlobalMode) return firstGlobalScore(previous, member, side);
  const alliance = previous.scores?.alliances?.find(a => a.alliance?.toLowerCase() === side.toLowerCase());
  if (!alliance) return null;
  const rp = context.ftcMode ? ftcRankingPoints(previous, alliance) : number(alliance.rp);
  if (rp === null || !Number.isInteger(rp) || rp < 0) return null;
  return member.dq ? 0 : rp;
}

function earlierResults(team, context) {
  const results = [];
  for (const previous of context.qualMatches) {
    if (previous.matchNumber === context.match.matchNumber) continue;
    const member = previous.teams?.find(t => String(t.teamNumber) === String(team.teamNumber));
    if (!member || member.surrogate) continue;
    const posted = Date.parse(previous.postResultTime);
    if (ambiguousReplay(previous, context, posted)) return null;
    if (isAfterSelectedMatch(previous, context, posted)) continue;
    const result = priorResult(previous, member, context);
    if (result === null) return null;
    results.push(result);
  }
  return results;
}

function firstGlobalThreshold(scores) {
  if (!scores.length) return 1;
  if (scores.length === 1) return null;
  const sum = scores.reduce((a, b) => a + b, 0);
  const lowest = Math.min(...scores);
  const countedTotal = sum - lowest;
  const target = roundedAverage(countedTotal, scores.length - 1);
  return Math.max(lowest + 1,
    Math.ceil(((2 * target + 1) * scores.length - 200 * countedTotal) / 200));
}

function eventStandings(context) {
  const teamNumbers = new Set();
  context.qualMatches.forEach(match => {
    match.teams?.forEach(member => {
      if (member.teamNumber && !member.surrogate) teamNumbers.add(String(member.teamNumber));
    });
  });

  const standings = [];
  for (const teamNumber of teamNumbers) {
    const results = earlierResults({ teamNumber }, context);
    if (results === null) return null;
    const total = results.reduce((sum, rp) => sum + rp, 0);
    standings.push({ teamNumber, total, matchesPlayed: results.length });
  }

  const maxMatchesPlayed = Math.max(0, ...standings.map(entry => entry.matchesPlayed));
  return standings.map(entry => ({
    ...entry,
    comparisonTotal: entry.total + (entry.matchesPlayed
      ? (entry.total / entry.matchesPlayed) * (maxMatchesPlayed - entry.matchesPlayed)
      : 0),
  }));
}

function neededToPassNextTeam(teamNumber, standings) {
  const current = standings.find(entry => entry.teamNumber === String(teamNumber));
  if (!current) return null;
  const nextTotal = standings
    .filter(entry => entry.teamNumber !== current.teamNumber &&
      entry.comparisonTotal >= current.comparisonTotal)
    .reduce((lowest, entry) => Math.min(lowest, entry.comparisonTotal), Infinity);
  if (!Number.isFinite(nextTotal)) return 0;
  return Math.max(0, Math.floor(nextTotal - current.total) + 1);
}

function isSupportedThresholdInput({ team, match, year, ftcMode, firstGlobalMode, dataSource, qualMatches, unsupportedEvent }) {
  const expectedDataSource = firstGlobalMode ? "FIRST Global" : ftcMode ? "FTC API" : "FRC";
  return String(year) === "2026" &&
    match?.tournamentLevel?.toLowerCase() === "qualification" &&
    !unsupportedEvent &&
    !team?.surrogate &&
    !!team?.teamNumber &&
    Array.isArray(qualMatches) &&
    dataSource === expectedDataSource;
}

/**
 * Estimate the ranking points needed to pass the next team before this match.
 * Earlier results must be posted before the match starts; for an unstarted
 * match, use posted matches with a lower qualification number.
 */
export function rankThreshold({ team, match, year, ftcMode, firstGlobalMode, dataSource, qualMatches, unsupportedEvent }) {
  const input = { team, match, year, ftcMode, firstGlobalMode, dataSource, qualMatches, unsupportedEvent };
  if (!isSupportedThresholdInput(input)) return null;

  const matchNumber = number(match.matchNumber);
  const start = Date.parse(match.actualStartTime);
  if (!Number.isInteger(matchNumber) || matchNumber < 1 || match.isReplay) return null;
  const context = { match, matchNumber, start, qualMatches, ftcMode, firstGlobalMode };
  if (firstGlobalMode) {
    const results = earlierResults(team, context);
    if (results === null) return null;
    return { total: results.reduce((sum, score) => sum + score, 0), needed: firstGlobalThreshold(results) };
  }

  const standings = eventStandings(context);
  if (!standings) return null;
  const current = standings.find(entry => entry.teamNumber === String(team.teamNumber));
  if (!current) return null;
  return {
    total: current.total,
    needed: neededToPassNextTeam(team.teamNumber, standings),
  };
}
