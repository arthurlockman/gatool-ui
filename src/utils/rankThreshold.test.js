import { describe, expect, it } from "vitest";
import { rankThreshold } from "./rankThreshold";

const team = { teamNumber: 2 };
const selected = {
  matchNumber: 4, tournamentLevel: "Qualification", actualStartTime: "2026-03-01T10:30:00Z",
  postResultTime: "2026-03-01T10:35:00Z",
  teams: [{ teamNumber: 2, station: "Blue1", dq: false }],
};
const previous = {
  matchNumber: 1, actualStartTime: "2026-03-01T10:00:00Z", postResultTime: "2026-03-01T10:03:00Z",
  scoreRedFinal: 100, scoreBlueFinal: 50,
  teams: [{ teamNumber: 2, station: "Blue1", dq: false }],
  scores: { alliances: [{ alliance: "Blue", rp: 2 }, { alliance: "Red", rp: 4 }] },
};
const args = { team, match: selected, year: 2026, dataSource: "FRC", qualMatches: [previous, selected] };

function resultMatch(matchNumber, teamNumbers, redRp, blueRp) {
  return {
    ...previous,
    matchNumber,
    teams: teamNumbers.map(({ teamNumber, station = "Blue1" }) => ({
      teamNumber, station, dq: false,
    })),
    scores: { alliances: [{ alliance: "Red", rp: redRp }, { alliance: "Blue", rp: blueRp }] },
  };
}

describe("rankThreshold", () => {
  it("returns the team's pre-match total and zero when no other total is higher", () => {
    expect(rankThreshold(args)).toEqual({ total: 2, needed: 0 });
    const later = { ...previous, matchNumber: 5, postResultTime: "2026-03-01T10:40:00Z",
      scores: { alliances: [{ alliance: "Blue", rp: 5 }] } };
    expect(rankThreshold({ ...args, qualMatches: [previous, selected, later] })).toEqual({ total: 2, needed: 0 });

    const leading = resultMatch(1, [
      { teamNumber: 2, station: "Red1" },
      { teamNumber: 3, station: "Blue1" },
    ], 3, 1);
    const next = { ...selected, matchNumber: 2 };
    expect(rankThreshold({ ...args, match: next, qualMatches: [leading, next] }))
      .toEqual({ total: 3, needed: 0 });
  });

  it("compares against the next higher adjusted total when teams have played unequal matches", () => {
    const first = resultMatch(1, [
      { teamNumber: 2, station: "Red1" },
      { teamNumber: 3, station: "Blue1" },
      { teamNumber: 4, station: "Blue2" },
    ], 1, 2);
    const second = resultMatch(2, [{ teamNumber: 4, station: "Blue1" }], 0, 4);
    const next = { ...selected, matchNumber: 3 };

    expect(rankThreshold({ ...args, match: next, qualMatches: [first, second, next] }))
      .toEqual({ total: 1, needed: 4 });
  });

  it("finds the next team above this team's match-adjusted position", () => {
    const matches = Array.from({ length: 6 }, (_, index) => {
      const teams = index < 5
        ? [
            { teamNumber: 2, station: "Blue1" },
            { teamNumber: 3, station: "Red1" },
            { teamNumber: 4, station: "Blue2" },
          ]
        : [
            { teamNumber: 3, station: "Red1" },
            { teamNumber: 4, station: "Blue1" },
          ];
      return resultMatch(index + 1, teams, index === 0 ? 1 : 2, index === 5 ? 4 : 2);
    });
    const next = { ...selected, matchNumber: 7 };

    expect(rankThreshold({ ...args, match: next, qualMatches: [...matches, next] }))
      .toEqual({ total: 10, needed: 5 });
  });

  it("requires one point to break an RP-total tie", () => {
    const tied = resultMatch(1, [
      { teamNumber: 2, station: "Blue1" },
      { teamNumber: 3, station: "Blue2" },
    ], 0, 2);
    const next = { ...selected, matchNumber: 2 };

    expect(rankThreshold({ ...args, match: next, qualMatches: [tied, next] }))
      .toEqual({ total: 2, needed: 1 });
  });

  it("counts a uniquely posted replay result once in later matches", () => {
    const rps = [1, 0, 0, 1, 4, 4, 4, 1, 0, 4];
    const earlier = rps.map((rp, index) => ({
      ...previous, matchNumber: index + 1, isReplay: index === 7,
      scores: { alliances: [{ alliance: "Blue", rp }] },
    }));
    expect(rankThreshold({ ...args, match: { ...selected, matchNumber: 46 }, qualMatches: earlier }))
      .toEqual({ total: rps.reduce((sum, rp) => sum + rp, 0), needed: 0 });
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
    expect(rankThreshold({ ...args, qualMatches: [selected] })).toEqual({ total: 0, needed: 0 });
    const dq = { ...previous, teams: [{ ...previous.teams[0], dq: true }] };
    expect(rankThreshold({ ...args, qualMatches: [dq, selected] })).toEqual({ total: 0, needed: 0 });
    const surrogate = { ...previous, teams: [{ ...previous.teams[0], surrogate: true }] };
    expect(rankThreshold({ ...args, qualMatches: [surrogate, selected] })).toEqual({ total: 0, needed: 0 });
    expect(rankThreshold({ ...args, team: { ...team, surrogate: true } })).toBeNull();
  });

  it("uses posted matches before an upcoming match, ignoring later matches", () => {
    const upcoming = { ...selected, actualStartTime: null, postResultTime: null };
    expect(rankThreshold({ ...args, match: upcoming, qualMatches: [previous, upcoming] }))
      .toEqual({ total: 2, needed: 0 });
    expect(rankThreshold({ ...args, match: { ...upcoming, matchNumber: 1 }, qualMatches: [previous] }))
      .toEqual({ total: 0, needed: 0 });
  });

  it("uses the raw RP total before the selected match", () => {
    const matches = Array.from({ length: 99 }, (_, index) => ({
      ...previous, matchNumber: index + 1,
      scores: { alliances: [{ alliance: "Blue", rp: index < 66 ? 3 : 2 }] },
    }));
    expect(rankThreshold({ ...args, match: { ...selected, matchNumber: 100 }, qualMatches: matches }))
      .toEqual({ total: 264, needed: 0 });
  });

  it("calculates FTC bonus and win points from the score breakdown", () => {
    const ftc = { ...previous, scores: { alliances: [
      { alliance: "Blue", swarmRP: true, pollinator1RP: false, pollinator2RP: false },
      { alliance: "Red", swarmRP: true, pollinator1RP: false, pollinator2RP: false },
    ] } };
    expect(rankThreshold({ ...args, ftcMode: true, dataSource: "FTC API", qualMatches: [ftc, selected] }))
      .toEqual({ total: 1, needed: 0 });
  });

  it("accounts for FIRST Global's dropped lowest match score", () => {
    const second = { ...previous, matchNumber: 2, scoreBlueFinal: 100 };
    const first = { ...previous, scoreBlueFinal: 90 };
    expect(rankThreshold({ ...args, firstGlobalMode: true, dataSource: "FIRST Global",
      qualMatches: [first, second, selected] })).toEqual({ total: 190, needed: 101 });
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
