// Tests for useScheduleLoader (FRC paths only).
//
// Strategy: mock useEventSelection / useSettings so each test can control
// selectedEvent + selectedYear without driving them through context state
// updates. Everything else (state, setters, refs, downstream functions) is
// passed via the deps argument, matching how App.jsx wires the hook.
import { describe, it, expect, beforeEach, vi } from "vitest";
import { waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";

import { renderHook } from "@testing-library/react";
import { createTestHttpClient } from "../test/httpClient";
import { server } from "../test/server";

// Per-test mutable state for the mocked contexts.
const eventSelectionState = { selectedEvent: null, selectedYear: null, ftcMode: null };
const settingsState = { playoffCountOverride: null, autoAdvance: false, autoUpdate: false };

vi.mock("../contexts/EventSelectionContext", () => ({
  useEventSelection: () => eventSelectionState,
}));
vi.mock("../contexts/SettingsContext", () => ({
  useSettings: () => settingsState,
}));

// Import AFTER mocks are set up so the hook picks up the mocked modules.
const { useScheduleLoader } = await import("./useScheduleLoader");

const BASE = "https://api.gatool.org/v3";
const FIRST_GLOBAL_BASE = `${BASE}/firstglobal`;

function makeDeps(overrides = {}) {
  return {
    // State reads
    currentMatch: 1,
    qualSchedule: null,
    playoffSchedule: null,
    practiceSchedule: null,
    practiceFileUploaded: false,
    teamList: null,
    cheesyTeamList: [],
    cheesyArenaAvailable: false,
    FTCOfflineAvailable: false,
    FTCServerURL: undefined,
    FTCKey: null,
    useCheesyArena: false,
    useFTCOffline: false,
    teamRemappings: null,
    training: { schedule: { qual: {}, playoff: {} }, scores: { qual: {}, playoff: {} } },
    // Setters
    setQualSchedule: vi.fn(),
    setQualScheduleAllFields: vi.fn(),
    setPlayoffSchedule: vi.fn(),
    setPracticeSchedule: vi.fn(),
    setQualsLength: vi.fn(),
    setCurrentMatch: vi.fn(),
    setPlayoffReserveEdits: vi.fn(),
    setCheesyTeamList: vi.fn(),
    setPracticeFileUploaded: vi.fn(),
    // Refs
    playoffReserveEditsRef: { current: {} },
    // External
    httpClient: createTestHttpClient(),
    getEventStats: vi.fn(),
    getTeamList: vi.fn(),
    getAlliances: vi.fn(),
    getRanks: vi.fn(),
    getEventSignal: () => undefined,
    ...overrides,
  };
}

function setEvent({ code = "MAWOR", name = "MAWOR Test Event", type = "Regional", tbaEventKey = undefined } = {}) {
  eventSelectionState.selectedEvent = { value: { code, name, type, tbaEventKey } };
  eventSelectionState.selectedYear = { value: "2026" };
  eventSelectionState.ftcMode = null;
}

function makeNexusPlayoffMatch(matchNumber) {
  return {
    matchNumber,
    tournamentLevel: "Playoff",
    description: `Playoff ${matchNumber}`,
    startTime: "2026-06-01T10:00:00",
    actualStartTime: null,
    postResultTime: null,
    scoreRedFinal: null,
    scoreBlueFinal: null,
    teams: [
      { teamNumber: 1234, station: "Red1", surrogate: false, dq: false },
      { teamNumber: 2345, station: "Red2", surrogate: false, dq: false },
      { teamNumber: 3456, station: "Red3", surrogate: false, dq: false },
      { teamNumber: 4567, station: "Blue1", surrogate: false, dq: false },
      { teamNumber: 5678, station: "Blue2", surrogate: false, dq: false },
      { teamNumber: 6789, station: "Blue3", surrogate: false, dq: false },
    ],
  };
}

beforeEach(() => {
  eventSelectionState.selectedEvent = null;
  eventSelectionState.selectedYear = null;
  eventSelectionState.ftcMode = null;
  settingsState.playoffCountOverride = null;
  settingsState.autoAdvance = false;
  settingsState.autoUpdate = false;
});

describe("useScheduleLoader (FRC)", () => {
  it("returns early without fetching when no event/year is selected", async () => {
    const deps = makeDeps();
    const { result } = renderHook(() => useScheduleLoader(deps));
    await result.current.getSchedule(true);
    expect(deps.setQualSchedule).not.toHaveBeenCalled();
    expect(deps.setPlayoffSchedule).not.toHaveBeenCalled();
    expect(deps.setQualsLength).not.toHaveBeenCalled();
    expect(deps.getRanks).not.toHaveBeenCalled();
  });

  it("loads the practice schedule and stores it via setPracticeSchedule", async () => {
    setEvent();
    const deps = makeDeps();
    const { result } = renderHook(() => useScheduleLoader(deps));
    await result.current.getSchedule(true);
    await waitFor(() => expect(deps.setPracticeSchedule).toHaveBeenCalled());
    // The first call commits the loaded practice schedule. (Later calls may
    // reset it to null once the qual schedule's first match start time has
    // passed — that's covered in its own test.)
    const firstArg = deps.setPracticeSchedule.mock.calls[0][0];
    expect(firstArg).not.toBeNull();
    expect(
      Array.isArray(firstArg.schedule) || Array.isArray(firstArg.schedule?.schedule)
    ).toBe(true);
  });

  it("loads the qual schedule, merges scores, sets qualsLength, and finalizes", async () => {
    setEvent();
    const deps = makeDeps();
    const { result } = renderHook(() => useScheduleLoader(deps));
    await result.current.getSchedule(true);

    await waitFor(() => expect(deps.setQualSchedule).toHaveBeenCalled());
    const qual = deps.setQualSchedule.mock.calls.at(-1)[0];
    expect(Array.isArray(qual.schedule)).toBe(true);
    expect(qual.schedule.length).toBeGreaterThan(0);
    expect(qual.completedMatchCount).toBeGreaterThan(0);

    // Match 1 should have scores merged from 2026-MAWOR-scores-qual.json.
    const m1 = qual.schedule.find((m) => m.matchNumber === 1);
    expect(m1).toBeDefined();
    expect(m1.scores).toBeDefined();
    expect(m1.scoreRedFinal).toEqual(expect.any(Number));
    expect(m1.scoreBlueFinal).toEqual(expect.any(Number));
    expect(m1.winner).toBeDefined();

    expect(deps.setQualsLength).toHaveBeenCalledWith(qual.schedule.length);
    await waitFor(() => expect(deps.getRanks).toHaveBeenCalled());
    expect(deps.getEventStats).toHaveBeenCalledWith("2026", "MAWOR");
  });

  it("marks replay scores ambiguous when the feed contains multiple results for the same match", async () => {
    setEvent();
    const alliance = { alliance: "Blue", totalPoints: 10, rp: 1 };
    const red = { alliance: "Red", totalPoints: 20, rp: 3 };
    server.use(
      http.get(`${BASE}/2026/schedule/hybrid/MAWOR/qual`, () =>
        HttpResponse.json({ Schedule: { schedule: [{
          matchNumber: 1, tournamentLevel: "Qualification", isReplay: true,
          startTime: "2026-03-01T10:00:00", teams: [],
        }] } })),
      http.get(`${BASE}/2026/scores/MAWOR/qual`, () =>
        HttpResponse.json({ MatchScores: [
          { matchNumber: 1, alliances: [alliance, red] },
          { matchNumber: 1, alliances: [alliance, red] },
        ] })),
    );
    const deps = makeDeps();
    const { result } = renderHook(() => useScheduleLoader(deps));
    await result.current.getSchedule(true);
    await waitFor(() => expect(deps.setQualSchedule).toHaveBeenCalled());
    expect(deps.setQualSchedule.mock.calls.at(-1)[0].schedule[0].ambiguousReplayScores).toBe(true);
  });

  it("loads the playoff schedule and merges playoff scores", async () => {
    setEvent();
    const deps = makeDeps();
    const { result } = renderHook(() => useScheduleLoader(deps));
    await result.current.getSchedule(true);

    await waitFor(() => expect(deps.setPlayoffSchedule).toHaveBeenCalled());
    const playoff = deps.setPlayoffSchedule.mock.calls.at(-1)[0];
    expect(Array.isArray(playoff.schedule)).toBe(true);
    expect(playoff.schedule.length).toBeGreaterThan(0);

    // Find a match that has scores and confirm merge.
    const scored = playoff.schedule.find((m) => m.scores && m.scores.alliances);
    expect(scored).toBeDefined();
    expect(scored.scoreRedFinal).toEqual(expect.any(Number));
    expect(scored.scoreBlueFinal).toEqual(expect.any(Number));
    expect(scored.winner).toBeDefined();

    // getAlliances is called when there are playoff matches.
    await waitFor(() => expect(deps.getAlliances).toHaveBeenCalled());
  });

  it("clears practiceSchedule once qual matches have started", async () => {
    setEvent();
    // Override qual schedule so its first match startTime is in the past.
    server.use(
      http.get(`${BASE}/2026/schedule/hybrid/MAWOR/qual`, () =>
        HttpResponse.json({
          Schedule: {
            schedule: [
              {
                matchNumber: 1,
                description: "Qualification 1",
                tournamentLevel: "Qualification",
                startTime: "2000-01-01T10:00:00",
                actualStartTime: null,
                postResultTime: null,
                teams: [],
              },
            ],
          },
        })
      )
    );
    const deps = makeDeps();
    const { result } = renderHook(() => useScheduleLoader(deps));
    await result.current.getSchedule(true);

    await waitFor(() => expect(deps.setQualSchedule).toHaveBeenCalled());
    // setPracticeSchedule should have been called with null after qual loaded.
    const calls = deps.setPracticeSchedule.mock.calls.map((c) => c[0]);
    expect(calls).toContain(null);
  });

  it("handles an empty qual schedule without throwing and sets qualsLength to 0", async () => {
    setEvent();
    server.use(
      http.get(`${BASE}/2026/schedule/hybrid/MAWOR/qual`, () =>
        HttpResponse.json({ Schedule: { schedule: [] } })
      ),
      http.get(`${BASE}/2026/schedule/hybrid/MAWOR/practice`, () =>
        HttpResponse.json({ Schedule: { schedule: [] } })
      )
    );
    const deps = makeDeps();
    const { result } = renderHook(() => useScheduleLoader(deps));
    await result.current.getSchedule(true);

    await waitFor(() => expect(deps.setQualsLength).toHaveBeenCalled());
    expect(deps.setQualsLength).toHaveBeenCalledWith(0);
    // Practice was empty too, so it should not have been set.
    expect(deps.setPracticeSchedule).not.toHaveBeenCalled();
  });

  it("recovers from a 500 on qual scores by treating scores as empty", async () => {
    setEvent();
    server.use(
      http.get(`${BASE}/2026/scores/MAWOR/qual`, () =>
        new HttpResponse(null, { status: 500 })
      )
    );
    const deps = makeDeps();
    const { result } = renderHook(() => useScheduleLoader(deps));
    await result.current.getSchedule(true);

    await waitFor(() => expect(deps.setQualSchedule).toHaveBeenCalled());
    const qual = deps.setQualSchedule.mock.calls.at(-1)[0];
    expect(Array.isArray(qual.schedule)).toBe(true);
    expect(qual.schedule.length).toBeGreaterThan(0);
    // No scores merged in.
    qual.schedule.forEach((m) => {
      expect(m.scores).toBeUndefined();
    });
  });

  it("recovers from a 503 on the playoff schedule (treated as empty)", async () => {
    setEvent();
    server.use(
      http.get(`${BASE}/2026/schedule/hybrid/MAWOR/playoff`, () =>
        new HttpResponse(null, { status: 503 })
      )
    );
    const deps = makeDeps();
    const { result } = renderHook(() => useScheduleLoader(deps));
    await result.current.getSchedule(true);

    await waitFor(() => expect(deps.setPlayoffSchedule).toHaveBeenCalled());
    const playoff = deps.setPlayoffSchedule.mock.calls.at(-1)[0];
    expect(playoff.schedule).toEqual([]);
    expect(playoff.completedMatchCount).toBe(0);
    // getAlliances is gated on having playoff matches; it should not be called.
    expect(deps.getAlliances).not.toHaveBeenCalled();
    // getRanks always runs at the end.
    expect(deps.getRanks).toHaveBeenCalled();
  });

  it("epochGuard: discards stale responses and skips committing schedules", async () => {
    setEvent();
    let isCurrentReturn = false;
    const epochGuard = {
      next: () => 1,
      isCurrent: () => isCurrentReturn, // false => stale
    };
    const deps = makeDeps();
    const { result } = renderHook(() => useScheduleLoader(deps, { epochGuard }));
    await result.current.getSchedule(true);
    // Practice did set (early in flow before stale check returns), but quals
    // and playoffs should be skipped.
    expect(deps.setQualSchedule).not.toHaveBeenCalled();
    expect(deps.setPlayoffSchedule).not.toHaveBeenCalled();
    expect(deps.setQualsLength).not.toHaveBeenCalled();
    expect(deps.getRanks).not.toHaveBeenCalled();
  });

  it("auto-advances currentMatch when autoUpdate is enabled and matches have been played", async () => {
    setEvent();
    settingsState.autoUpdate = true;
    const deps = makeDeps({ currentMatch: 1 });
    const { result } = renderHook(() => useScheduleLoader(deps));
    await result.current.getSchedule(false);
    await waitFor(() => expect(deps.setQualSchedule).toHaveBeenCalled());
    // The fixture has played matches, so setCurrentMatch should be called.
    expect(deps.setCurrentMatch).toHaveBeenCalled();
    const v = deps.setCurrentMatch.mock.calls.at(-1)[0];
    expect(v).toBeGreaterThan(1);
  });

  it("does not advance currentMatch when options.updateCurrentMatch is false", async () => {
    setEvent();
    settingsState.autoUpdate = true;
    const deps = makeDeps({ currentMatch: 1 });
    const { result } = renderHook(() => useScheduleLoader(deps));
    await result.current.getSchedule(false, { updateCurrentMatch: false });
    await waitFor(() => expect(deps.setQualSchedule).toHaveBeenCalled());
    expect(deps.setCurrentMatch).not.toHaveBeenCalled();
  });

  it("uses event-scoped abort signal for fetches", async () => {

    setEvent();
    const controller = new AbortController();
    const seenSignals = [];
    server.use(
      http.get(`${BASE}/2026/schedule/hybrid/MAWOR/qual`, ({ request }) => {
        seenSignals.push(request.signal);
        return HttpResponse.json({ Schedule: { schedule: [] } });
      })
    );
    const deps = makeDeps({ getEventSignal: () => controller.signal });
    const { result } = renderHook(() => useScheduleLoader(deps));
    await result.current.getSchedule(true);
    expect(seenSignals.length).toBeGreaterThan(0);
    // The signal observed by MSW should be a real AbortSignal.
    expect(seenSignals[0]).toBeInstanceOf(AbortSignal);
  });
});

describe("useScheduleLoader (FIRST Global field filters)", () => {
  it("does not count unplayed FIRST Global 0-0 placeholders as completed", async () => {
    eventSelectionState.selectedEvent = {
      value: {
        code: "FG26",
        name: "FIRST Global Challenge",
        type: "Championship",
      },
    };
    eventSelectionState.selectedYear = { value: "2026" };
    eventSelectionState.ftcMode = { value: "FIRSTGlobal" };

    server.use(
      http.get(`${FIRST_GLOBAL_BASE}/2026/matches/t2`, () =>
        HttpResponse.json({
          matches: [
            {
              matchNumber: 1,
              description: "Qualification 1",
              tournamentLevel: "Qualification",
              autoStartTime: "2026-10-20T12:00:00Z",
              actualStartTime: null,
              postResultTime: null,
              scoreRedFinal: 0,
              scoreBlueFinal: 0,
              teams: [],
            },
          ],
        })
      ),
      http.get(`${FIRST_GLOBAL_BASE}/2026/scores/t2`, () =>
        HttpResponse.json({ matchScores: [] })
      )
    );

    const deps = makeDeps();
    const { result } = renderHook(() => useScheduleLoader(deps));
    await result.current.getSchedule(true);

    await waitFor(() => expect(deps.setQualSchedule).toHaveBeenCalled());
    const qual = deps.setQualSchedule.mock.calls.at(-1)[0];
    expect(qual.schedule[0].actualStartTime).toBeNull();
    expect(qual.schedule[0].winner.winner).toBe("TBD");
    expect(qual.completedMatchCount).toBe(0);
  });

  it("keeps the complete scored qual schedule when a field filter is selected", async () => {
    eventSelectionState.selectedEvent = {
      value: {
        code: "FG26",
        name: "FIRST Global Challenge",
        type: "Championship",
        fieldset: [1],
        fieldsetIndex: 0,
      },
    };
    eventSelectionState.selectedYear = { value: "2026" };
    eventSelectionState.ftcMode = { value: "FIRSTGlobal" };

    server.use(
      http.get(`${FIRST_GLOBAL_BASE}/2026/matches/t2`, () =>
        HttpResponse.json({
          matches: [
            {
              matchNumber: 1,
              description: "Qualification 1",
              tournamentLevel: "Qualification",
              fieldNumber: 1,
              teams: [{ teamNumber: 101, station: "Red1" }],
            },
            {
              matchNumber: 2,
              description: "Qualification 2",
              tournamentLevel: "Qualification",
              fieldNumber: 2,
              teams: [{ teamNumber: 202, station: "Blue1" }],
            },
          ],
        })
      ),
      http.get(`${FIRST_GLOBAL_BASE}/2026/scores/t2`, () =>
        HttpResponse.json({
          matchScores: [
            {
              matchNumber: 1,
              alliances: [
                { alliance: "Red", totalPoints: 100 },
                { alliance: "Blue", totalPoints: 80 },
              ],
            },
            {
              matchNumber: 2,
              alliances: [
                { alliance: "Red", totalPoints: 120 },
                { alliance: "Blue", totalPoints: 90 },
              ],
            },
          ],
        })
      )
    );

    const deps = makeDeps();
    const { result } = renderHook(() => useScheduleLoader(deps));
    await result.current.getSchedule(true);

    await waitFor(() => expect(deps.setQualSchedule).toHaveBeenCalled());
    const schedule = deps.setQualSchedule.mock.calls.at(-1)[0];
    expect(schedule.schedule.map((match) => match.fieldNumber)).toEqual([1, 2]);
    expect(schedule.schedule[0].scoreRedFinal).toBe(100);
    expect(schedule.schedule[1].scoreBlueFinal).toBe(90);
    expect(schedule.schedule[0].winner.winner).toBe("red");
    expect(schedule.completedMatchCount).toBe(2);
    const allFieldsSchedule = deps.setQualScheduleAllFields.mock.calls.at(-1)[0];
    expect(allFieldsSchedule.schedule.schedule).toEqual(schedule.schedule);
  });
});

describe("useScheduleLoader – FRC Nexus offseason fallback", () => {
  beforeEach(() => {
    eventSelectionState.selectedEvent = null;
    eventSelectionState.selectedYear = null;
    eventSelectionState.ftcMode = null;
    settingsState.playoffCountOverride = null;
    settingsState.autoAdvance = false;
    settingsState.autoUpdate = false;
  });

  it("uses Nexus playoff matches when TBA returns no playoff matches", async () => {
    setEvent({
      code: "BCWPI",
      name: "BattleCry at WPI",
      type: "OffSeason",
      tbaEventKey: "2026bcwpi",
    });

    // TBA returns qual matches only (no playoffs)
    server.use(
      http.get(`${BASE}/2026/offseason/schedule/hybrid/2026bcwpi/`, () =>
        HttpResponse.json({
          Schedule: {
            schedule: [
              { matchNumber: 1, tournamentLevel: "Qualification", teams: [] },
            ],
          },
        })
      ),
      http.get(`${BASE}/2026/nexus/schedule/bcwpi`, () =>
        HttpResponse.json({
          Schedule: {
            schedule: [
              makeNexusPlayoffMatch(1),
              makeNexusPlayoffMatch(2),
            ],
          },
        })
      )
    );

    const deps = makeDeps();
    const { result } = renderHook(() => useScheduleLoader(deps));
    await result.current.getSchedule(true);

    await waitFor(() => expect(deps.setPlayoffSchedule).toHaveBeenCalled());
    const playoff = deps.setPlayoffSchedule.mock.calls.at(-1)[0];
    expect(Array.isArray(playoff.schedule)).toBe(true);
    expect(playoff.schedule.length).toBe(2);
    expect(playoff.schedule[0].tournamentLevel).toBe("Playoff");
    // Score fields are stripped from Nexus matches — bracket structure is not guaranteed
    expect(playoff.schedule[0].scoreRedFinal).toBeNull();
    expect(playoff.schedule[0].scoreBlueFinal).toBeNull();
  });

  it("uses Nexus when TBA returns an empty schedule", async () => {
    setEvent({
      code: "BCWPI",
      name: "BattleCry at WPI",
      type: "OffSeason",
      tbaEventKey: "2026bcwpi",
    });

    server.use(
      http.get(`${BASE}/2026/offseason/schedule/hybrid/2026bcwpi/`, () =>
        HttpResponse.json({ Schedule: { schedule: [] } })
      ),
      http.get(`${BASE}/2026/nexus/schedule/bcwpi`, () =>
        HttpResponse.json({
          Schedule: { schedule: [makeNexusPlayoffMatch(1)] },
        })
      )
    );

    const deps = makeDeps();
    const { result } = renderHook(() => useScheduleLoader(deps));
    await result.current.getSchedule(true);

    await waitFor(() => expect(deps.setPlayoffSchedule).toHaveBeenCalled());
    const playoff = deps.setPlayoffSchedule.mock.calls.at(-1)[0];
    expect(playoff.schedule.length).toBe(1);
  });

  it("prefers TBA when it returns playoff matches (Nexus not called)", async () => {
    setEvent({
      code: "BCWPI",
      name: "BattleCry at WPI",
      type: "OffSeason",
      tbaEventKey: "2026bcwpi",
    });

    let nexusCalled = false;
    server.use(
      http.get(`${BASE}/2026/offseason/schedule/hybrid/2026bcwpi/`, () =>
        HttpResponse.json({
          Schedule: {
            schedule: [makeNexusPlayoffMatch(1), makeNexusPlayoffMatch(2)],
          },
        })
      ),
      http.get(`${BASE}/2026/nexus/schedule/bcwpi`, () => {
        nexusCalled = true;
        return HttpResponse.json({ Schedule: { schedule: [] } });
      })
    );

    const deps = makeDeps();
    const { result } = renderHook(() => useScheduleLoader(deps));
    await result.current.getSchedule(true);

    await waitFor(() => expect(deps.setPlayoffSchedule).toHaveBeenCalled());
    expect(nexusCalled).toBe(false);
    const playoff = deps.setPlayoffSchedule.mock.calls.at(-1)[0];
    expect(playoff.schedule.length).toBe(2);
  });

  it("derives Nexus event code by stripping year from TBA key", async () => {
    setEvent({
      code: "MAWOR1",
      name: "WPI Offseason",
      type: "OffSeason",
      tbaEventKey: "2026mawor1",
    });

    let capturedUrl = null;
    server.use(
      http.get(`${BASE}/2026/offseason/schedule/hybrid/2026mawor1/`, () =>
        HttpResponse.json({ Schedule: { schedule: [] } })
      ),
      http.get(`${BASE}/2026/nexus/schedule/:code`, ({ params }) => {
        capturedUrl = params.code;
        return HttpResponse.json({ Schedule: { schedule: [] } });
      })
    );

    const deps = makeDeps();
    const { result } = renderHook(() => useScheduleLoader(deps));
    await result.current.getSchedule(true);

    await waitFor(() => expect(deps.setPlayoffSchedule).toHaveBeenCalled());
    expect(capturedUrl).toBe("mawor1");
  });

  it("OffSeasonWithAzureSync: uses FRC as primary source when schedule is available", async () => {
    setEvent({
      code: "BCWPI",
      name: "BattleCry at WPI",
      type: "OffSeasonWithAzureSync",
      tbaEventKey: "2026bcwpi",
    });

    let tbaCalled = false;
    server.use(
      // FRC has qual and playoff data
      http.get(`${BASE}/2026/schedule/hybrid/BCWPI/qual`, () =>
        HttpResponse.json({
          Schedule: {
            schedule: [
              { matchNumber: 1, tournamentLevel: "Qualification", description: "Qual 1",
                startTime: "2026-06-01T09:00:00", actualStartTime: "2026-06-01T09:00:00",
                postResultTime: "2026-06-01T09:10:00", teams: [] },
            ],
          },
        })
      ),
      http.get(`${BASE}/2026/schedule/hybrid/BCWPI/playoff`, () =>
        HttpResponse.json({
          Schedule: {
            schedule: [makeNexusPlayoffMatch(1), makeNexusPlayoffMatch(2)],
          },
        })
      ),
      http.get(`${BASE}/2026/scores/BCWPI/qual`, () =>
        HttpResponse.json({ MatchScores: [] })
      ),
      http.get(`${BASE}/2026/scores/BCWPI/playoff`, () =>
        HttpResponse.json({ MatchScores: [] })
      ),
      http.get(`${BASE}/2026/offseason/schedule/hybrid/2026bcwpi/`, () => {
        tbaCalled = true;
        return HttpResponse.json({ Schedule: { schedule: [] } });
      })
    );

    const deps = makeDeps();
    const { result } = renderHook(() => useScheduleLoader(deps));
    await result.current.getSchedule(true);

    await waitFor(() => expect(deps.setPlayoffSchedule).toHaveBeenCalled());
    // FRC data was used — TBA should not have been called
    expect(tbaCalled).toBe(false);
    const playoff = deps.setPlayoffSchedule.mock.calls.at(-1)[0];
    expect(playoff.schedule.length).toBe(2);
  });

  it("also applies Nexus fallback for OffSeasonWithAzureSync events (FRC empty → TBA empty → Nexus)", async () => {
    setEvent({
      code: "BCWPI",
      name: "BattleCry at WPI",
      type: "OffSeasonWithAzureSync",
      tbaEventKey: "2026bcwpi",
    });

    // FRC returns 404 for unknown event code (no fixture); TBA returns empty; Nexus has 1 playoff match.
    server.use(
      http.get(`${BASE}/2026/offseason/schedule/hybrid/2026bcwpi/`, () =>
        HttpResponse.json({ Schedule: { schedule: [] } })
      ),
      http.get(`${BASE}/2026/nexus/schedule/bcwpi`, () =>
        HttpResponse.json({
          Schedule: { schedule: [makeNexusPlayoffMatch(1)] },
        })
      )
    );

    const deps = makeDeps();
    const { result } = renderHook(() => useScheduleLoader(deps));
    await result.current.getSchedule(true);

    await waitFor(() => expect(deps.setPlayoffSchedule).toHaveBeenCalled());
    const playoff = deps.setPlayoffSchedule.mock.calls.at(-1)[0];
    expect(playoff.schedule.length).toBe(1);
  });

  it("passes Nexus match descriptions through verbatim without transformation", async () => {
    setEvent({
      code: "BCWPI",
      name: "BattleCry at WPI",
      type: "OffSeason",
      tbaEventKey: "2026bcwpi",
    });

    server.use(
      http.get(`${BASE}/2026/offseason/schedule/hybrid/2026bcwpi/`, () =>
        HttpResponse.json({ Schedule: { schedule: [] } })
      ),
      http.get(`${BASE}/2026/nexus/schedule/bcwpi`, () =>
        HttpResponse.json({
          Schedule: {
            schedule: [
              { ...makeNexusPlayoffMatch(1), description: "Playoff 1" },
              { ...makeNexusPlayoffMatch(2), description: "Playoff 2" },
            ],
          },
        })
      )
    );

    const deps = makeDeps();
    const { result } = renderHook(() => useScheduleLoader(deps));
    await result.current.getSchedule(true);

    await waitFor(() => expect(deps.setPlayoffSchedule).toHaveBeenCalled());
    const playoff = deps.setPlayoffSchedule.mock.calls.at(-1)[0];
    expect(playoff.schedule[0].description).toBe("Playoff 1");
    expect(playoff.schedule[1].description).toBe("Playoff 2");
  });

  it("handles Nexus returning 204 (no content) gracefully", async () => {
    setEvent({
      code: "BCWPI",
      name: "BattleCry at WPI",
      type: "OffSeason",
      tbaEventKey: "2026bcwpi",
    });

    server.use(
      http.get(`${BASE}/2026/offseason/schedule/hybrid/2026bcwpi/`, () =>
        HttpResponse.json({ Schedule: { schedule: [] } })
      ),
      http.get(`${BASE}/2026/nexus/schedule/bcwpi`, () =>
        new HttpResponse(null, { status: 204 })
      )
    );

    const deps = makeDeps();
    const { result } = renderHook(() => useScheduleLoader(deps));
    await result.current.getSchedule(true);

    await waitFor(() => expect(deps.setPlayoffSchedule).toHaveBeenCalled());
    const playoff = deps.setPlayoffSchedule.mock.calls.at(-1)[0];
    // No Nexus data — playoff schedule stays empty
    expect(playoff.schedule).toEqual([]);
  });

});
