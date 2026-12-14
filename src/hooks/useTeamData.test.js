// Tests for useTeamData team-loading paths.
//
// useTeamData is a large domain hook that owns all team-data fetching for
// gatool. State lives in App.jsx and is passed in via deps; this hook owns
// only functions: getTeamList, getEPA, getRobotImages, getRegionalEventDetail,
// fetchTeamRemappings, resetTeamDataState, and getEPAFTC for FTC mode.
//
// We mock useEventSelection so each test can set selectedEvent / selectedYear
// / ftcMode without round-tripping through localforage. MSW serves the FRC
// fixtures; per-test handlers stub statbotics + queryAwards / queryHistory
// (no committed fixtures for those endpoints today).
import { describe, it, expect, vi, beforeEach } from "vitest";
import { http, HttpResponse } from "msw";
import { waitFor } from "@testing-library/react";
import { server } from "../test/server";
import { createTestHttpClient } from "../test/httpClient";
import { renderHookWithProviders } from "../test/renderHook";
import { loadFixture } from "../test/fixtures";
import { AuthClient } from "../contextProviders/AuthClientContext";

let mockSelection = {
  selectedEvent: null,
  selectedYear: null,
  ftcMode: null,
};

vi.mock("../contexts/EventSelectionContext", () => ({
  useEventSelection: () => mockSelection,
  EventSelectionProvider: ({ children }) => children,
}));

// Imported AFTER the mock so the hook picks up the mocked useEventSelection.
import { batchQueryTeamNumbers, useTeamData } from "./useTeamData";

const BASE = "https://api.gatool.org/v3";
const FG_BASE = `${BASE}/firstglobal`;

function makeDeps(overrides = {}) {
  return {
    teamList: null,
    setTeamList: vi.fn(),
    teamListLoading: "",
    setTeamListLoading: vi.fn(),
    setTeamRemappings: vi.fn(),
    setRobotImages: vi.fn(),
    setEPA: vi.fn(),
    setHaveChampsTeams: vi.fn(),
    setEITeams: vi.fn(),
    setRegionalEventDetail: vi.fn(),
    httpClient: createTestHttpClient(),
    isOnline: true,
    manualOfflineMode: false,
    useFTCOffline: false,
    FTCServerURL: null,
    FTCKey: null,
    cheesyArenaAvailable: false,
    useCheesyArena: false,
    events: [],
    showBlueBanners: false,
    showDistrictChampsStats: false,
    showChampsStatsAtDistrictRegional: false,
    playoffOnly: false,
    champsStyle: false,
    eventnames: {},
    halloffame: [],
    specialAwards: [],
    training: { teams: { teams: [] } },
    requestCommunityUpdatesForTeams: vi.fn(),
    patchSelectedEvent: vi.fn(),
    getEventSignal: () => undefined,
    ...overrides,
  };
}

function setSelection({
  event = null,
  year = "2026",
  ftcMode = null,
} = {}) {
  mockSelection = {
    selectedEvent: event ? { value: event } : null,
    selectedYear: year ? { value: year } : null,
    ftcMode,
  };
}

// Default per-test stubs for the POST endpoints the hook calls during
// getTeamList. Tests can override either of these via server.use(...).
function stubAwardsAndHistoryEmpty() {
  server.use(
    http.post(`${BASE}/:year/queryAwards`, () => HttpResponse.json({})),
    http.post(`${BASE}/:year/queryHistory`, () => HttpResponse.json({}))
  );
}

beforeEach(() => {
  setSelection();
});

describe("useTeamData (FRC) — getTeamList", () => {
  it("loads event teams with the real client when newer abort APIs are unavailable", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("AbortSignal", undefined);
    const caller = new AbortController();
    const teams = loadFixture("2026-MAWOR-teams");
    vi.stubGlobal("fetch", vi.fn(async (url) => {
      const body = String(url).includes("/teams?eventCode=") ? teams : {};
      return { status: 200, ok: true, json: async () => body, clone() { return this; } };
    }));
    try {
      setSelection({
        event: { code: "MAWOR", name: "WPI District Event", type: "Regional", champLevel: "" },
      });
      const deps = makeDeps({
        httpClient: new AuthClient(null, vi.fn()),
        getEventSignal: () => caller.signal,
      });
      const { result } = renderHookWithProviders(() => useTeamData(deps));
      await result.current.getTeamList();
      expect(deps.setTeamList.mock.calls[0][0].teams).toHaveLength(39);
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining("/teams?eventCode=MAWOR"),
        expect.objectContaining({ signal: expect.objectContaining({ aborted: false }) })
      );
    } finally {
      caller.abort();
      vi.clearAllTimers();
      vi.useRealTimers();
      vi.unstubAllGlobals();
    }
  });

  it("fetches the FRC event team list and stores it via setTeamList", async () => {
    setSelection({
      event: {
        code: "MAWOR",
        name: "WPI District Event",
        type: "Regional",
        champLevel: "",
      },
    });
    stubAwardsAndHistoryEmpty();

    const deps = makeDeps();
    const { result } = renderHookWithProviders(() => useTeamData(deps));

    await result.current.getTeamList();

    await waitFor(() => expect(deps.setTeamList).toHaveBeenCalled());

    // Loading state cycles: set to event name on entry, cleared on exit.
    expect(deps.setTeamListLoading).toHaveBeenCalledWith("WPI District Event");
    expect(deps.setTeamListLoading).toHaveBeenLastCalledWith("");

    const teams = deps.setTeamList.mock.calls[0][0];
    expect(teams.teams).toHaveLength(39);
    // Sponsor parsing should have populated derived fields on each team.
    const team97 = teams.teams.find((t) => t.teamNumber === 97);
    expect(team97).toBeDefined();
    expect(team97.organization).toBeDefined();
    expect(team97.topSponsor).toBeDefined();
    // Non-champs path still attaches a default blueBanners shape.
    expect(team97.blueBanners).toMatchObject({
      teamNumber: 97,
      blueBanners: 0,
    });
  });

  it("looks up a single team via the OFFLINE / ad-hoc path", async () => {
    setSelection({
      event: {
        code: "OFFLINE",
        name: "Offline Practice",
        type: "Regional",
        champLevel: "",
      },
    });
    stubAwardsAndHistoryEmpty();

    const deps = makeDeps();
    const { result } = renderHookWithProviders(() => useTeamData(deps));

    await result.current.getTeamList([190]);

    await waitFor(() => expect(deps.setTeamList).toHaveBeenCalled());
    expect(deps.requestCommunityUpdatesForTeams).toHaveBeenCalledTimes(1);

    const teams = deps.setTeamList.mock.calls[0][0];
    expect(teams.teams).toHaveLength(1);
    expect(teams.teams[0]).toMatchObject({
      teamNumber: 190,
      nameShort: "Gompei and the HERD",
      city: "Worcester",
    });
  });

  it("ignores empty ad-hoc slots and sends only integer team numbers to queryHistory", async () => {
    setSelection({
      event: {
        code: "OFFLINE",
        name: "Offline Practice",
        type: "Regional",
        champLevel: "",
      },
    });
    let historyBody;
    server.use(
      http.post(`${BASE}/:year/queryAwards`, () => HttpResponse.json({})),
      http.post(`${BASE}/:year/queryHistory`, async ({ request }) => {
        historyBody = await request.json();
        return historyBody.teams.every(Number.isInteger)
          ? HttpResponse.json({})
          : new HttpResponse(null, { status: 400 });
      })
    );

    const deps = makeDeps({ showBlueBanners: true });
    const { result } = renderHookWithProviders(() => useTeamData(deps));

    await result.current.getTeamList([190, null, undefined, 0, ""]);

    await waitFor(() => expect(deps.setTeamList).toHaveBeenCalled());
    expect(historyBody).toEqual({ teams: [190] });
    expect(deps.setTeamList.mock.calls[0][0].teams.map((t) => t.teamNumber)).toEqual([190]);
  });

  it("merges queryAwards results onto the team list", async () => {
    setSelection({
      event: {
        code: "MAWOR",
        name: "WPI District Event",
        type: "Regional",
        champLevel: "",
      },
    });

    // Stub queryAwards with a payload for team 97; queryHistory empty.
    server.use(
      http.post(`${BASE}/:year/queryAwards`, async ({ request }) => {
        const body = await request.json();
        expect(body.teams).toEqual(expect.arrayContaining([97]));
        return HttpResponse.json({
          97: {
            2025: {
              awards: [
                {
                  name: "Regional Winners",
                  eventCode: "MAWOR",
                  awardId: 1,
                },
              ],
            },
          },
        });
      }),
      http.post(`${BASE}/:year/queryHistory`, () => HttpResponse.json({}))
    );

    const deps = makeDeps({
      eventnames: { 2025: { MAWOR: "WPI 2025" } },
    });
    const { result } = renderHookWithProviders(() => useTeamData(deps));

    await result.current.getTeamList();
    await waitFor(() => expect(deps.setTeamList).toHaveBeenCalled());

    const teams = deps.setTeamList.mock.calls[0][0];
    const team97 = teams.teams.find((t) => t.teamNumber === 97);
    expect(team97.awards["2025"].awards).toHaveLength(1);
    const merged = team97.awards["2025"].awards[0];
    // Awards formatting decorates each award with year + eventName + highlight.
    expect(merged).toMatchObject({
      name: "Regional Winners",
      eventCode: "MAWOR",
      year: "2025",
      eventName: "WPI 2025",
      highlight: true,
    });
  });

  it("degrades gracefully when the FRC teams endpoint returns 503", async () => {
    setSelection({
      event: {
        code: "MAWOR",
        name: "WPI District Event",
        type: "Regional",
        champLevel: "",
      },
    });
    server.use(
      http.get(`${BASE}/:year/teams`, () => new HttpResponse(null, { status: 503 })),
      http.post(`${BASE}/:year/queryAwards`, () => HttpResponse.json({})),
      http.post(`${BASE}/:year/queryHistory`, () => HttpResponse.json({}))
    );

    const deps = makeDeps();
    const { result } = renderHookWithProviders(() => useTeamData(deps));

    await result.current.getTeamList();

    await waitFor(() =>
      expect(deps.setTeamListLoading).toHaveBeenLastCalledWith("")
    );
    // Hook still publishes a (degenerate) teamList so consumers can react.
    expect(deps.setTeamList).toHaveBeenCalled();
    const teams = deps.setTeamList.mock.calls[0][0];
    expect(teams.teams).toEqual([]);
    expect(teams.teamCountTotal).toBe(0);
  });
});

describe("useTeamData (FIRST Global) — getTeamList", () => {
  it("keeps the first team record when duplicate team numbers disagree", async () => {
    setSelection({
      year: "2025",
      ftcMode: { value: "FIRSTGlobal", label: "FIRST Global" },
      event: {
        code: "FG2025-all",
        name: "FIRST Global 2025",
        type: "FIRSTGlobal",
        champLevel: null,
      },
    });
    const warn = vi.spyOn(console, "warn");
    const awardsRequests = [];
    server.use(
      http.get(`${FG_BASE}/:year/teams`, () =>
        HttpResponse.json({
          teamCountTotal: 4,
          teamCountPage: 4,
          pageCurrent: 1,
          pageTotal: 1,
          teams: [
            { teamNumber: 12, nameFull: "Team Kosovo", country: "KOS", countryCode: "xk" },
            { teamNumber: 13, nameFull: "Team Bangladesh", country: "BAN", countryCode: "bd" },
            { teamNumber: 12, nameFull: "Team Bahamas", country: "BAH", countryCode: "bs" },
            { teamNumber: 13, nameFull: "Team Bangladesh", country: "BAN", countryCode: "bd" },
          ],
        })
      ),
      http.post(`${FG_BASE}/:year/queryAwards`, async ({ request }) => {
        const body = await request.json();
        awardsRequests.push(body.teams);
        return HttpResponse.json({});
      })
    );

    const deps = makeDeps();
    const { result } = renderHookWithProviders(() => useTeamData(deps));
    await result.current.getTeamList();

    const teams = deps.setTeamList.mock.calls[0][0];
    expect(teams.teams).toHaveLength(2);
    expect(teams.teamCountTotal).toBe(2);
    expect(teams.teamCountPage).toBe(2);
    expect(teams.teams[0]).toMatchObject({
      teamNumber: 12,
      nameFull: "Team Kosovo",
      nameShort: "Team Kosovo",
      country: "KOS",
      countryCode: "xk",
      displayTeamNumber: "KOS",
    });
    expect(warn).toHaveBeenCalledWith(
      "FIRST Global team list contains duplicate team numbers; keeping the first record for each team."
    );
    expect(awardsRequests).toEqual([["XK", "BD"]]);
    warn.mockRestore();
  });

  it("requests and merges three seasons of awards by country code", async () => {
    setSelection({
      year: "2025",
      ftcMode: { value: "FIRSTGlobal", label: "FIRST Global" },
      event: {
        code: "FG2025-all",
        name: "FIRST Global 2025",
        type: "FIRSTGlobal",
        champLevel: null,
      },
    });

    server.use(
      http.get(`${FG_BASE}/:year/teams`, () =>
        HttpResponse.json({
          teamCountTotal: 2,
          teams: [
            {
              teamNumber: 2,
              countryCode: "al",
              country: "ALB",
              nameFull: "Albania",
            },
            {
              teamNumber: 78,
              countryCode: "10",
              country: "XKX",
              nameFull: "Team Hope (Refugees)",
            },
          ],
        })
      ),
      http.post(`${FG_BASE}/:year/queryAwards`, async ({ request }) => {
        const body = await request.json();
        expect(body.teams).toEqual(["AL", "10"]);
        return HttpResponse.json({
          AL: {
            2025: {
              awards: [
                {
                  awardId: 19,
                  teamNumber: 2,
                  eventCode: "2025_FGC-FGC-CMP",
                  name: "Social Media Challenge Award",
                },
              ],
            },
            2024: {
              awards: [
                {
                  awardId: 23,
                  teamNumber: 2,
                  eventCode: "2024_FGC-FGC-CMP",
                  name: "Video Storytelling Award",
                },
              ],
            },
          },
          10: {
            2025: {
              awards: [
                {
                  awardId: 18,
                  teamNumber: 78,
                  eventCode: "2025_FGC-FGC-CMP",
                  name: "Video Storytelling Award",
                },
              ],
            },
          },
        });
      })
    );

    const deps = makeDeps({
      halloffame: [
        {
          Year: 2025,
          Challenge: "Eco Equilibrium",
          Winner1: "AL",
          Winner2: "10",
          Winner3: null,
          Winner4: null,
          Winner5: null,
        },
      ],
    });
    const { result } = renderHookWithProviders(() => useTeamData(deps));

    await result.current.getTeamList();
    await waitFor(() => expect(deps.setTeamList).toHaveBeenCalled());

    const teams = deps.setTeamList.mock.calls[0][0].teams;
    const albania = teams.find((team) => team.countryCode === "al");
    const teamHope = teams.find((team) => team.countryCode === "10");

    expect(albania.awards["2025"].awards[0]).toMatchObject({
      name: "Social Media Challenge Award",
      year: "2025",
      eventName: "FIRST Global Challenge",
    });
    expect(albania.awards["2024"].awards[0]).toMatchObject({
      name: "Video Storytelling Award",
      year: "2024",
    });
    expect(teamHope.awards["2025"].awards[0]).toMatchObject({
      name: "Video Storytelling Award",
      teamNumber: 78,
    });
    expect(albania.hallOfFame).toContainEqual({
      year: 2025,
      challenge: "Eco Equilibrium",
      type: "winner",
    });
    expect(teamHope.hallOfFame).toContainEqual({
      year: 2025,
      challenge: "Eco Equilibrium",
      type: "winner",
    });
  });
});

describe("useTeamData (FRC) — getEPA (Statbotics enrichment)", () => {
  it("fans out queryStatbotics and stores the per-team EPA list", async () => {
    setSelection({
      event: {
        code: "MAWOR",
        name: "WPI District Event",
        type: "Regional",
        champLevel: "",
      },
    });

    server.use(
      http.post(`${BASE}/:year/queryStatbotics`, async ({ request }) => {
        const body = await request.json();
        expect(body.teams).toEqual([190, 1786]);
        return HttpResponse.json({
          190: { epa: { total_points: { mean: 42.5, sd: 3 } } },
          1786: { epa: { total_points: { mean: 51.2, sd: 4 } } },
        });
      })
    );

    const deps = makeDeps({
      teamList: {
        teams: [{ teamNumber: 190 }, { teamNumber: 1786 }],
      },
    });
    const { result } = renderHookWithProviders(() => useTeamData(deps));

    await result.current.getEPA();

    await waitFor(() => expect(deps.setEPA).toHaveBeenCalled());
    const epaList = deps.setEPA.mock.calls[0][0];
    expect(epaList).toEqual([
      {
        teamNumber: 190,
        epa: { epa: { total_points: { mean: 42.5, sd: 3 } } },
      },
      {
        teamNumber: 1786,
        epa: { epa: { total_points: { mean: 51.2, sd: 4 } } },
      },
    ]);
  });

  it("swallows 500s from queryStatbotics without calling setEPA", async () => {
    setSelection({
      event: {
        code: "MAWOR",
        name: "WPI District Event",
        type: "Regional",
        champLevel: "",
      },
    });
    server.use(
      http.post(`${BASE}/:year/queryStatbotics`, () =>
        new HttpResponse(null, { status: 500 })
      )
    );

    const deps = makeDeps({
      teamList: { teams: [{ teamNumber: 190 }] },
    });
    const { result } = renderHookWithProviders(() => useTeamData(deps));

    await result.current.getEPA();
    expect(deps.setEPA).not.toHaveBeenCalled();
  });
});

describe("useTeamData (FTC) — getEPAFTC", () => {
  const teams = [{ teamNumber: 190 }, { teamNumber: 1786 }, { teamNumber: 9999 }];

  function setup(overrides = {}) {
    setSelection({ event: { code: "USMABOS" }, ftcMode: { value: "FTC" } });
    const deps = makeDeps({ teamList: { teams }, ...overrides });
    const hook = renderHookWithProviders(() => useTeamData(deps));
    return { ...hook, deps };
  }

  function expectedEPA(teamNumber, mean, record = {}) {
    return {
      teamNumber,
      epa: {
        epa: { total_points: { mean, sd: 0 } },
        record: {
          wins: 0, losses: 0, ties: 0, qualMatchesPlayed: 0, dq: 0, eventCount: 0,
          ...record,
        },
      },
    };
  }

  it("fetches quickstats once, matches by number, and preserves season records and missing-team defaults", async () => {
    const caller = new AbortController();
    const getNoAuth = vi.fn(async (path) => {
      if (path === "2026/ftcscout/events/USMABOS/quick-stats") {
        return Response.json([
          { number: 1786, tot: { value: 51.236 } },
          { number: 190, tot: { value: 42.5 } },
        ]);
      }
      return Response.json([
        { stats: { wins: 2, losses: 1, ties: 1, qualMatchesPlayed: 4, dqs: 1 } },
        { stats: { wins: 3, qualMatchesPlayed: 3 } },
        { stats: { qualMatchesPlayed: 0 } },
        { stats: null },
      ]);
    });
    const { result, deps } = setup({
      httpClient: { getNoAuth },
      getEventSignal: () => caller.signal,
    });

    await result.current.getEPAFTC();

    expect(getNoAuth.mock.calls.map(([path]) => path)).toEqual([
      "2026/ftcscout/events/USMABOS/quick-stats",
      "2026/ftcscout/events/190",
      "2026/ftcscout/events/1786",
    ]);
    for (const call of getNoAuth.mock.calls) {
      expect(call.slice(1)).toEqual([
        "https://api.gatool.org/ftc/v2/", undefined, undefined, caller.signal,
      ]);
    }
    const record = { wins: 5, losses: 1, ties: 1, qualMatchesPlayed: 7, dq: 1, eventCount: 2 };
    expect(deps.setEPA).toHaveBeenCalledExactlyOnceWith([
      expectedEPA(190, 42.5, record),
      expectedEPA(1786, 51.24, record),
      expectedEPA(9999, 0),
    ]);
  });

  it.each([200, 204])("defaults every team when the event has no stats (HTTP %s)", async (status) => {
    const getNoAuth = vi.fn(async () =>
      status === 204 ? new Response(null, { status }) : Response.json([])
    );
    const { result, deps } = setup({ httpClient: { getNoAuth } });

    await result.current.getEPAFTC();

    expect(getNoAuth).toHaveBeenCalledTimes(1);
    expect(deps.setEPA).toHaveBeenCalledWith(teams.map(({ teamNumber }) => expectedEPA(teamNumber, 0)));
  });

  it("does not overwrite cached stats when the event request fails", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const getNoAuth = vi.fn(async () => new Response(null, { status: 500 }));
    const { result, deps } = setup({ httpClient: { getNoAuth } });
    try {
      await result.current.getEPAFTC();
      expect(getNoAuth).toHaveBeenCalledTimes(1);
      expect(deps.setEPA).not.toHaveBeenCalled();
      expect(error).toHaveBeenCalledWith("Error fetching FTCScout event quickstats:", 500);
    } finally {
      error.mockRestore();
    }
  });

  it("rejects malformed event data rather than storing zero stats", async () => {
    const { result, deps } = setup({
      httpClient: { getNoAuth: vi.fn(async () => Response.json({})) },
    });
    await expect(result.current.getEPAFTC()).rejects.toThrow("Expected an array");
    expect(deps.setEPA).not.toHaveBeenCalled();
  });
});

describe("useTeamData — resetTeamDataState", () => {
  it("clears every team-related setter back to its empty value", () => {
    setSelection({
      event: {
        code: "MAWOR",
        name: "WPI District Event",
        type: "Regional",
        champLevel: "",
      },
    });
    const deps = makeDeps();
    const { result } = renderHookWithProviders(() => useTeamData(deps));

    result.current.resetTeamDataState();

    expect(deps.setTeamList).toHaveBeenCalledWith(null);
    expect(deps.setTeamListLoading).toHaveBeenCalledWith("");
    expect(deps.setTeamRemappings).toHaveBeenCalledWith(null);
    expect(deps.setRobotImages).toHaveBeenCalledWith(null);
    expect(deps.setEPA).toHaveBeenCalledWith(null);
    expect(deps.setHaveChampsTeams).toHaveBeenCalledWith(false);
    expect(deps.setEITeams).toHaveBeenCalledWith([]);
    expect(deps.setRegionalEventDetail).toHaveBeenCalledWith(null);
  });
});

describe("batchQueryTeamNumbers", () => {
  it("keeps unique positive integers and drops values the batch endpoints reject", () => {
    expect(batchQueryTeamNumbers([841, "841B", null, undefined, "", 0, " 254 ", 841, "9984"]))
      .toEqual([841, 254, 9984]);
    expect(batchQueryTeamNumbers(undefined)).toEqual([]);
  });
});
