// Tests for PlayByPlayPage — focused on row-5 (Blue3/Red3) visibility in FTC mode.
//
// Row 5 contains the 3rd team slots (Blue3 / Red3). In FTC mode it is hidden
// by default (standard alliances are 2-team), but must appear when:
//   (a) the event has champLevel CHAMPS / CMPDIV / CMPSUB, OR
//   (b) useFourTeamAlliances is enabled (3-team toggle) during playoffs, OR
//   (c) adHocMode (test match) is active.
//
// These tests focus on case (b): the new useFourTeamAlliances path.
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

// ─── Module mocks ─────────────────────────────────────────────────────────────

vi.mock("../contexts/SettingsContext", () => ({ useSettings: vi.fn() }));
vi.mock("contexts/EventDataContext", () => ({ useEventData: vi.fn() }));
vi.mock("contexts/EventActionsContext", () => ({ useEventActions: vi.fn() }));

// Stub every child component that makes its own network/context calls.
// PlayByPlay is stubbed to render a detectable element keyed by station so
// tests can assert which rows are rendered without parsing CSS class names.
vi.mock("../components/PlayByPlay", () => ({
    default: ({ station, team }) => <td data-testid={`pbp-${station}`}>{team?.teamNumber}
        {team?.showRankThreshold && <span data-testid={`threshold-${station}`}>{team.rankThreshold?.needed ?? "N/A"}</span>}
    </td>,
}));
vi.mock("../components/TopButtons", () => ({ default: () => <div data-testid="top-buttons" /> }));
vi.mock("../components/BottomButtons", () => ({ default: () => <div data-testid="bottom-buttons" /> }));
vi.mock("components/NotificationBanner", () => ({ default: () => null }));
vi.mock("components/EventNotificationBanner", () => ({ default: () => null }));

vi.mock("../hooks/useScrollPosition", () => ({ default: vi.fn() }));
vi.mock("../contextProviders/ScrollContainerContext", () => ({ useScrollToTop: () => vi.fn() }));
vi.mock("react-swipeable", () => ({ useSwipeable: () => ({}) }));
vi.mock("react-hotkeys-hook", () => ({ useHotkeys: vi.fn() }));

vi.mock("../utils/applyPlayoffStationOrderToMatch", () => ({
    applyPlayoffStationOrderToMatch: (match) => match,
}));
vi.mock("../utils/playoffStationOrderEdits", () => ({
    applyPlayoffStationOrderToMatch: (match) => match,
}));

import PlayByPlayPage from "./PlayByPlayPage";
import { useSettings } from "../contexts/SettingsContext";
import { useEventData } from "contexts/EventDataContext";
import { useEventActions } from "contexts/EventActionsContext";

// ─── Fixture helpers ──────────────────────────────────────────────────────────

/** A minimal FTC Qualifier event (no champLevel → standard 2-team alliances). */
function makeFTCQualifierEvent() {
    return {
        value: { code: "FTCTEST", type: "2", champLevel: "", name: "FTC Qualifier Test" },
        label: "FTC Qualifier Test",
    };
}

/** A 6-team playoff match with tournamentLevel "Playoff". */
function makePlayoffMatch() {
    return {
        description: "Playoff 1",
        matchNumber: 1,
        tournamentLevel: "Playoff",
        startTime: null,
        field: "Primary",
        isReplay: false,
        matchVideoLink: null,
        scoreRedFinal: null, scoreRedFoul: null, scoreRedAuto: null,
        scoreBlueFinal: null, scoreBlueFoul: null, scoreBlueAuto: null,
        autoStartTime: null, actualStartTime: null, postResultTime: null,
        winner: { winner: null, tieWinner: null, level: null },
        teams: [
            { teamNumber: 1001, station: "Red1", surrogate: false, dq: false, alliance: "Alliance 1" },
            { teamNumber: 1002, station: "Red2", surrogate: false, dq: false, alliance: "Alliance 1" },
            { teamNumber: 1003, station: "Red3", surrogate: false, dq: false, alliance: "Alliance 1" },
            { teamNumber: 2001, station: "Blue1", surrogate: false, dq: false, alliance: "Alliance 2" },
            { teamNumber: 2002, station: "Blue2", surrogate: false, dq: false, alliance: "Alliance 2" },
            { teamNumber: 2003, station: "Blue3", surrogate: false, dq: false, alliance: "Alliance 2" },
        ],
    };
}

function makeTeamList() {
    return {
        teams: [1001, 1002, 1003, 2001, 2002, 2003].map((n) => ({
            teamNumber: n, name: `Team ${n}`, city: "City", stateProv: "ST", country: "USA", organization: `Org ${n}`,
        })),
    };
}

function setupMocks({ useFourTeamAlliances = false, champLevel = "" } = {}) {
    useEventData.mockReturnValue({
        selectedEvent: { ...makeFTCQualifierEvent(), value: { ...makeFTCQualifierEvent().value, champLevel } },
        selectedYear: { value: "2026" },
        eventLabel: "FTC Qualifier Test",
        ftcMode: true,
        teamList: makeTeamList(),
        qualSchedule: { schedule: [] },
        playoffSchedule: { schedule: [makePlayoffMatch()] },
        practiceSchedule: { schedule: [] },
        offlinePlayoffSchedule: { schedule: [] },
        rankings: null,
        districtRankings: null,
        alliances: { alliances: [], Lookup: {} },
        allianceCount: { count: 4 },
        communityUpdates: [],
        currentMatch: 1,
        remapNumberToString: (n) => String(n),
        remapStringToNumber: (s) => Number(s),
        EPA: [],
        regionalEventDetail: null,
    });

    useSettings.mockReturnValue({
        swapScreen: false,
        hidePracticeSchedule: false,
        teamReduction: null,
        showInspection: false,
        usePullDownToUpdate: false,
        useSwipe: false,
        useScrollMemory: false,
        useFourTeamAlliances,
        showNotes: false,
        showMottoes: false,
        showQualsStats: false,
        showQualsStatsQuals: false,
        playoffStationOrderEdits: {},
    });

    useEventActions.mockReturnValue({
        nextMatch: vi.fn(),
        previousMatch: vi.fn(),
        setMatchFromMenu: vi.fn(),
        getSchedule: vi.fn(),
        getRegionalEventDetail: vi.fn(),
    });
}

function baseProps(overrides = {}) {
    return {
        worldStats: null,
        ftcRegionHighScores: null,
        ftcLeagueHighScores: null,
        frcDistrictHighScores: null,
        districts: [],
        ftcLeagues: [],
        eventNamesCY: [],
        setAlliances: vi.fn(),
        eventHighScores: null,
        backupTeam: null,
        setBackupTeam: vi.fn(),
        upsertPlayoffReserveOverlay: vi.fn(),
        removePlayoffReserveOverlay: vi.fn(),
        playoffReserveEdits: {},
        playoffStationOrderEdits: {},
        upsertPlayoffStationOrderOverlay: vi.fn(),
        removePlayoffStationOrderOverlay: vi.fn(),
        adHocMatch: null,
        setAdHocMatch: vi.fn(),
        adHocMode: false,
        adHocRedAlliance: null,
        setAdHocRedAlliance: vi.fn(),
        adHocBlueAlliance: null,
        setAdHocBlueAlliance: vi.fn(),
        qualsLength: 0,
        playoffOnly: false,
        eventMessage: [],
        eventBell: 0,
        setEventBell: vi.fn(),
        allianceSelectionArrays: {},
        ...overrides,
    };
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe("PlayByPlayPage offline scheduled matches", () => {
    it.each([
        [9, 6, false], [9, 7, true], [9, 9, true],
        [10, 6, false], [10, 7, true],
        [11, 7, false], [11, 8, true],
    ])("shows RP needed for qualification %i-match schedule at match %i: %s", (count, selected, visible) => {
        setupMocks();
        const matches = Array.from({ length: count }, (_, index) => ({
            ...makePlayoffMatch(), matchNumber: index + 1, tournamentLevel: "Qualification",
        }));
        useEventData.mockReturnValue({
            ...useEventData(), ftcMode: false,
            qualSchedule: { schedule: matches, dataSource: "FRC" },
            playoffSchedule: { schedule: [] }, currentMatch: selected,
            remapNumberToString: n => n,
        });
        render(<PlayByPlayPage {...baseProps()} />);
        expect(!!screen.queryByTestId("threshold-Red1")).toBe(visible);
    });

    it("uses the full FIRST Global qualification schedule even with a field filter", () => {
        setupMocks();
        const matches = Array.from({ length: 9 }, (_, index) => ({
            ...makePlayoffMatch(), matchNumber: index + 1,
            tournamentLevel: "Qualification", fieldNumber: index % 2 + 1,
        }));
        useEventData.mockReturnValue({
            ...useEventData(),
            firstGlobalMode: true,
            selectedEvent: { value: { code: "FG26", name: "FIRST Global", fieldset: [1], fieldsetIndex: 0 } },
            qualSchedule: { schedule: matches.filter(m => m.fieldNumber === 1), dataSource: "FIRST Global" },
            qualScheduleAllFields: { schedule: { schedule: matches } },
            playoffSchedule: { schedule: [] }, currentMatch: 7,
            remapNumberToString: n => n,
        });
        const { rerender } = render(<PlayByPlayPage {...baseProps()} />);
        expect(screen.getByTestId("threshold-Red1")).toBeInTheDocument();
        useEventData.mockReturnValue({ ...useEventData(), currentMatch: 5 });
        rerender(<PlayByPlayPage {...baseProps()} />);
        expect(screen.queryByTestId("threshold-Red1")).not.toBeInTheDocument();
    });

    it("does not count preceding practice matches toward the qualification threshold", () => {
        setupMocks();
        const matches = Array.from({ length: 9 }, (_, index) => ({
            ...makePlayoffMatch(), matchNumber: index + 1, tournamentLevel: "Qualification",
        }));
        const practice = { ...makePlayoffMatch(), tournamentLevel: "Practice" };
        useEventData.mockReturnValue({
            ...useEventData(), ftcMode: false,
            qualSchedule: { schedule: matches, dataSource: "FRC" },
            offlinePlayoffSchedule: { schedule: [practice] },
            playoffSchedule: { schedule: [] }, currentMatch: 7,
            remapNumberToString: n => n,
        });
        const { rerender } = render(<PlayByPlayPage {...baseProps()} />);
        expect(screen.queryByTestId("threshold-Red1")).not.toBeInTheDocument();
        useEventData.mockReturnValue({ ...useEventData(), currentMatch: 8 });
        rerender(<PlayByPlayPage {...baseProps()} />);
        expect(screen.getByTestId("threshold-Red1")).toBeInTheDocument();
    });

    it("passes each team's pre-match estimate before and after the result is posted", () => {
        setupMocks();
        const upcoming = { ...makePlayoffMatch(), matchNumber: 2, tournamentLevel: "Qualification", teams: makePlayoffMatch().teams.map(t => ({ ...t, surrogate: false })) };
        const previous = {
            ...makePlayoffMatch(), matchNumber: 1, tournamentLevel: "Qualification",
            postResultTime: "2026-03-01T10:03:00Z",
            teams: [{ teamNumber: 1002, station: "Red1", dq: false }],
            scores: { alliances: [{ alliance: "Red", rp: 2 }] },
        };
        useEventData.mockReturnValue({
            ...useEventData(),
            ftcMode: false,
            qualSchedule: { schedule: [previous, upcoming], dataSource: "FRC" },
            playoffSchedule: { schedule: [] },
            currentMatch: 2,
            rankings: { dataSource: "FRC", ranks: [
                { teamNumber: 1001, rank: 1, sortOrder1: 2.67, matchesPlayed: 3 },
                { teamNumber: 1002, rank: 2, sortOrder1: 2.33, matchesPlayed: 3 },
            ] },
            remapNumberToString: n => n,
        });
        const props = baseProps();
        const { rerender } = render(<PlayByPlayPage {...props} />);
        expect(screen.getByTestId("threshold-Red2")).toHaveTextContent("0");
        expect(screen.getByTestId("threshold-Red1")).toHaveTextContent("1");

        upcoming.actualStartTime = "2026-03-01T10:10:00Z";
        upcoming.postResultTime = "2026-03-01T10:15:00Z";
        rerender(<PlayByPlayPage {...props} />);
        expect(screen.getByTestId("threshold-Red2")).toHaveTextContent("0");
    });

    it.each(["nested", "flat"])("preserves %s schedules when navigating and toggling ad-hoc mode", (shape) => {
        setupMocks();
        const stations = ["Red1", "Red2", "Red3", "Blue1", "Blue2", "Blue3"];
        const matchTeams = [
            [6153, 2648, 4564, 58, 9996, 133],
            [9999, 4473, 9997, 9055, 9998, 172],
            [9999, 4564, 5687, 2648, 9055, 6153],
            [5687, 4473, 58, 172, 9997, 9996],
        ];
        const matches = matchTeams.map((numbers, index) => ({
            ...makePlayoffMatch(),
            tournamentLevel: "Practice",
            description: `Qualification ${index + 1}`,
            matchNumber: index + 1,
            teams: numbers.map((teamNumber, i) => ({
                teamNumber, station: stations[i], surrogate: false, dq: false,
            })),
        }));
        const original = structuredClone(matches);
        const eventData = {
            ...useEventData(),
            selectedEvent: { value: { code: "OFFLINE", name: "Mainely SPIRIT", type: "OffSeason", champLevel: "" } },
            ftcMode: false,
            teamList: { teams: [...new Set(matchTeams.flat())].map((teamNumber) => ({ teamNumber, nameShort: `Team ${teamNumber}` })) },
            playoffSchedule: { schedule: [] },
            practiceSchedule: { schedule: shape === "nested" ? { schedule: matches } : matches },
        };
        useEventData.mockReturnValue(eventData);
        const emptyAdHoc = stations.map((station) => ({ station, teamNumber: null }));
        const props = baseProps({ adHocMatch: emptyAdHoc, qualsLength: matches.length });
        const { rerender } = render(<PlayByPlayPage {...props} />);
        const expectMatch = (numbers) => {
            stations.forEach((station, i) => {
                expect(screen.getByTestId(`pbp-${station}`)).toHaveTextContent(String(numbers[i]));
            });
        };

        expectMatch(matchTeams[0]);
        expect(matches).toMatchObject(original);
        eventData.currentMatch = 4;
        rerender(<PlayByPlayPage {...props} />);
        expectMatch(matchTeams[3]);
        expect(matches).toMatchObject(original);

        const adHocMatch = stations.map((station) => ({ station, teamNumber: 9055 }));
        rerender(<PlayByPlayPage {...props} adHocMatch={adHocMatch} adHocMode />);
        expectMatch(stations.map(() => 9055));
        expect(matches).toMatchObject(original);

        rerender(<PlayByPlayPage {...props} adHocMatch={adHocMatch} />);
        expectMatch(matchTeams[3]);
        eventData.currentMatch = 1;
        rerender(<PlayByPlayPage {...props} adHocMatch={adHocMatch} />);
        expectMatch(matchTeams[0]);
        expect(matches).toMatchObject(original);
    });
});

describe("PlayByPlayPage – FTC row-5 (Blue3/Red3) visibility", () => {
    beforeEach(() => {
        setupMocks();
    });

    it("shows Blue3 and Red3 during FTC playoffs when useFourTeamAlliances is enabled", () => {
        setupMocks({ useFourTeamAlliances: true });
        render(<PlayByPlayPage {...baseProps()} />);
        expect(screen.getByTestId("pbp-Blue3")).toBeInTheDocument();
        expect(screen.getByTestId("pbp-Red3")).toBeInTheDocument();
    });

    it("hides Blue3 and Red3 during FTC playoffs when useFourTeamAlliances is disabled and no champLevel", () => {
        setupMocks({ useFourTeamAlliances: false, champLevel: "" });
        render(<PlayByPlayPage {...baseProps()} />);
        expect(screen.queryByTestId("pbp-Blue3")).not.toBeInTheDocument();
        expect(screen.queryByTestId("pbp-Red3")).not.toBeInTheDocument();
    });

    it("shows Blue3 and Red3 during FTC playoffs for CHAMPS champLevel without useFourTeamAlliances", () => {
        setupMocks({ useFourTeamAlliances: false, champLevel: "CHAMPS" });
        render(<PlayByPlayPage {...baseProps()} />);
        expect(screen.getByTestId("pbp-Blue3")).toBeInTheDocument();
        expect(screen.getByTestId("pbp-Red3")).toBeInTheDocument();
    });

    it("shows Blue3 and Red3 in FTC adHocMode regardless of useFourTeamAlliances", () => {
        const adHocMatch = [
            { teamNumber: 1001, station: "Red1", surrogate: false, dq: false },
            { teamNumber: 1002, station: "Red2", surrogate: false, dq: false },
            { teamNumber: 1003, station: "Red3", surrogate: false, dq: false },
            { teamNumber: 2001, station: "Blue1", surrogate: false, dq: false },
            { teamNumber: 2002, station: "Blue2", surrogate: false, dq: false },
            { teamNumber: 2003, station: "Blue3", surrogate: false, dq: false },
        ];
        setupMocks({ useFourTeamAlliances: false });
        render(<PlayByPlayPage {...baseProps({ adHocMode: true, adHocMatch })} />);
        expect(screen.getByTestId("pbp-Blue3")).toBeInTheDocument();
        expect(screen.getByTestId("pbp-Red3")).toBeInTheDocument();
    });

    it("always shows Blue1 and Red2 regardless of useFourTeamAlliances setting", () => {
        setupMocks({ useFourTeamAlliances: false });
        render(<PlayByPlayPage {...baseProps()} />);
        expect(screen.getByTestId("pbp-Blue1")).toBeInTheDocument();
        expect(screen.getByTestId("pbp-Red2")).toBeInTheDocument();
    });
});
