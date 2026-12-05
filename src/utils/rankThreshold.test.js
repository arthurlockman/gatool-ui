import { describe, expect, it } from "vitest";
import { rankThreshold } from "./rankThreshold";

const team = { teamNumber: 2 };
const selected = {
  matchNumber: 4, tournamentLevel: "Qualification", actualStartTime: "2026-03-01T10:30:00Z",
  postResultTime: "2026-03-01T10:35:00Z",
};
const previous = {
  matchNumber: 1, actualStartTime: "2026-03-01T10:00:00Z", postResultTime: "2026-03-01T10:03:00Z",
  scoreRedFinal: 100, scoreBlueFinal: 50,
  teams: [{ teamNumber: 2, station: "Blue1", dq: false }],
  scores: { alliances: [{ alliance: "Blue", rp: 2 }, { alliance: "Red", rp: 4 }] },
};
const args = { team, match: selected, year: 2026, dataSource: "FRC", qualMatches: [previous, selected] };

describe("rankThreshold", () => {
  it("calculates from the team's own pre-match average for completed matches", () => {
    expect(rankThreshold(args)).toBe(3);
    const later = { ...previous, matchNumber: 5, postResultTime: "2026-03-01T10:40:00Z",
      scores: { alliances: [{ alliance: "Blue", rp: 5 }] } };
    expect(rankThreshold({ ...args, qualMatches: [previous, selected, later] })).toBe(3);
  });

  it("uses the pre-match average rather than the final event average", () => {
    const rps = [3, 5, 0, 3, 4, 1, 1, 4, 4, 3, 4];
    const earlier = rps.map((rp, index) => ({
      ...previous, matchNumber: index + 1,
      scores: { alliances: [{ alliance: "Blue", rp }] },
    }));
    expect(rankThreshold({ ...args, match: { ...selected, matchNumber: 47 }, qualMatches: earlier })).toBe(3);
  });

  it("counts a uniquely posted replay result once in later matches", () => {
    const rps = [1, 0, 0, 1, 4, 4, 4, 1, 0, 4];
    const earlier = rps.map((rp, index) => ({
      ...previous, matchNumber: index + 1, isReplay: index === 7,
      scores: { alliances: [{ alliance: "Blue", rp }] },
    }));
    expect(rankThreshold({ ...args, match: { ...selected, matchNumber: 46 }, qualMatches: earlier })).toBe(2);
  });

  it("does not guess when replay history or score records are ambiguous", () => {
    const replay = { ...previous, isReplay: true };
    expect(rankThreshold({ ...args, qualMatches: [replay, { ...replay }, selected] })).toBeNull();
    expect(rankThreshold({ ...args, qualMatches: [{ ...replay, ambiguousReplayScores: true }, selected] })).toBeNull();
    expect(rankThreshold({ ...args, qualMatches: [{ ...replay, postResultTime: "2026-03-01T10:40:00Z" }, selected] })).toBeNull();
    expect(rankThreshold({ ...args, qualMatches: [{ ...replay, postResultTime: null }, selected] })).toBeNull();
    expect(rankThreshold({ ...args, match: { ...selected, isReplay: true } })).toBeNull();
  });

  it("uses one point for a team's first match and counts DQs and excludes surrogates", () => {
    expect(rankThreshold({ ...args, qualMatches: [selected] })).toBe(1);
    const dq = { ...previous, teams: [{ ...previous.teams[0], dq: true }] };
    expect(rankThreshold({ ...args, qualMatches: [dq, selected] })).toBe(1);
    const surrogate = { ...previous, teams: [{ ...previous.teams[0], surrogate: true }] };
    expect(rankThreshold({ ...args, qualMatches: [surrogate, selected] })).toBe(1);
    expect(rankThreshold({ ...args, team: { ...team, surrogate: true } })).toBeNull();
  });

  it("uses posted matches before an upcoming match, ignoring later matches", () => {
    const upcoming = { ...selected, actualStartTime: null, postResultTime: null };
    expect(rankThreshold({ ...args, match: upcoming, qualMatches: [previous, upcoming] })).toBe(3);
    expect(rankThreshold({ ...args, match: { ...upcoming, matchNumber: 1 }, qualMatches: [previous] })).toBe(1);
  });

  it("uses the displayed rounded average for a clean increase", () => {
    const matches = Array.from({ length: 99 }, (_, index) => ({
      ...previous, matchNumber: index + 1,
      scores: { alliances: [{ alliance: "Blue", rp: index < 66 ? 3 : 2 }] },
    }));
    expect(rankThreshold({ ...args, match: { ...selected, matchNumber: 100 }, qualMatches: matches })).toBe(4);
  });

  it("calculates FTC bonus and win points from the score breakdown", () => {
    const ftc = { ...previous, scores: { alliances: [
      { alliance: "Blue", swarmRP: true, pollinator1RP: false, pollinator2RP: false },
      { alliance: "Red", swarmRP: true, pollinator1RP: false, pollinator2RP: false },
    ] } };
    expect(rankThreshold({ ...args, ftcMode: true, dataSource: "FTC API", qualMatches: [ftc, selected] })).toBe(2);
  });

  it("accounts for FIRST Global's dropped lowest match score", () => {
    const second = { ...previous, matchNumber: 2, scoreBlueFinal: 100 };
    const first = { ...previous, scoreBlueFinal: 90 };
    expect(rankThreshold({ ...args, firstGlobalMode: true, dataSource: "FIRST Global",
      qualMatches: [first, second, selected] })).toBe(101);
  });

  it("returns unavailable rather than guessing when historical data is missing", () => {
    expect(rankThreshold({ ...args, qualMatches: [{ ...previous, scores: null }, selected] })).toBeNull();
    expect(rankThreshold({ ...args, match: { ...selected, actualStartTime: null, postResultTime: null },
      qualMatches: [{ ...previous, actualStartTime: null, postResultTime: null, scoreRedFinal: null, scoreBlueFinal: null }] })).toBeNull();
    expect(rankThreshold({ ...args, dataSource: "TBA" })).toBeNull();
    expect(rankThreshold({ ...args, unsupportedEvent: true })).toBeNull();
    expect(rankThreshold({ ...args, year: 2025 })).toBeNull();
    expect(rankThreshold({ ...args, match: { ...selected, tournamentLevel: "Playoff" } })).toBeNull();
  });
});
