import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import SetupPage, { isCacheRefreshSupported } from "./SetupPage";

vi.mock("contexts/EventDataContext", () => ({ useEventData: vi.fn() }));
vi.mock("contexts/EventActionsContext", () => ({
  useEventActions: () => ({
    setSelectedEvent: vi.fn(),
    setSelectedYear: vi.fn(),
    setFTCMode: vi.fn(),
    getSchedule: vi.fn(),
    getCommunityUpdates: vi.fn(),
    getTeamList: vi.fn(),
    getAlliances: vi.fn(),
  }),
}));
vi.mock("../contexts/SettingsContext", () => ({
  useSettings: vi.fn(() => ({
    timeFormat: { value: "h:mm:ss a", label: "12hr" },
    setTimeFormat: vi.fn(),
    showSponsors: true,
    setShowSponsors: vi.fn(),
    autoHideSponsors: false,
    setAutoHideSponsors: vi.fn(),
    showAwards: true,
    setShowAwards: vi.fn(),
    showMinorAwards: true,
    setShowMinorAwards: vi.fn(),
    showNotes: true,
    setShowNotes: vi.fn(),
    showNotesAnnounce: true,
    setShowNotesAnnounce: vi.fn(),
    showMottoes: true,
    setShowMottoes: vi.fn(),
    showChampsStats: true,
    setShowChampsStats: vi.fn(),
    showDistrictChampsStats: true,
    setShowDistrictChampsStats: vi.fn(),
    showChampsStatsAtDistrictRegional: true,
    setShowChampsStatsAtDistrictRegional: vi.fn(),
    showBlueBanners: true,
    setShowBlueBanners: vi.fn(),
    hidePracticeSchedule: false,
    setHidePracticeSchedule: vi.fn(),
    monthsWarning: { value: "3", label: "3 months" },
    setMonthsWarning: vi.fn(),
    showInspection: true,
    setShowInspection: vi.fn(),
    showWorldAndStatsOnAnnouncePlayByPlay: false,
    setShowWorldAndStatsOnAnnouncePlayByPlay: vi.fn(),
    swapScreen: false,
    setSwapScreen: vi.fn(),
    autoAdvance: false,
    setAutoAdvance: vi.fn(),
    highScoreMode: false,
    setHighScoreMode: vi.fn(),
    autoUpdate: true,
    setAutoUpdate: vi.fn(),
    awardsMenu: { value: "3", label: "3 (current and two prior seasons)" },
    setAwardsMenu: vi.fn(),
    showQualsStats: true,
    setShowQualsStats: vi.fn(),
    showQualsStatsQuals: true,
    setShowQualsStatsQuals: vi.fn(),
    teamReduction: { value: 0, label: 0 },
    setTeamReduction: vi.fn(),
    reverseEmcee: false,
    setReverseEmcee: vi.fn(),
    useSwipe: false,
    setUseSwipe: vi.fn(),
    usePullDownToUpdate: false,
    setUsePullDownToUpdate: vi.fn(),
    useScrollMemory: false,
    setUseScrollMemory: vi.fn(),
    eventFilters: [],
    setEventFilters: vi.fn(),
    regionFilters: [],
    setRegionFilters: vi.fn(),
    timeFilter: { value: "all", label: "All Events" },
    setTimeFilter: vi.fn(),
    playoffCountOverride: null,
    setPlayoffCountOverride: vi.fn(),
    syncEvent: false,
    setSyncEvent: vi.fn(),
    screenMode: false,
    setScreenMode: vi.fn(),
    screenModeSyncFrequency: 30,
    setScreenModeSyncFrequency: vi.fn(),
    backgroundDataRefresh: true,
    setBackgroundDataRefresh: vi.fn(),
    backgroundDataRefreshFrequency: 60,
    setBackgroundDataRefreshFrequency: vi.fn(),
    nonStandardPlayoffs: false,
    setNonStandardPlayoffs: vi.fn(),
  })),
}));
vi.mock("../contextProviders/OnlineContext", () => ({
  useOnlineStatus: vi.fn(() => true),
}));
vi.mock("react-device-detect", () => ({
  isSafari: false,
  isChrome: true,
  fullBrowserVersion: "120.0.0.0",
  browserVersion: "120",
  isIOS: false,
  osVersion: "none",
  browserName: "Chrome",
  isDesktop: true,
  isTablet: false,
  isMobile: false,
}));
vi.mock("components/NotificationBanner", () => ({ default: () => null }));
vi.mock("components/LoginButton", () => ({ default: () => null }));
vi.mock("components/LogoutButton", () => ({ default: () => null }));
vi.mock("components/ContentEditable", () => ({ default: () => null }));

import { useEventData } from "contexts/EventDataContext";
import { useOnlineStatus } from "../contextProviders/OnlineContext";
import { useSettings } from "../contexts/SettingsContext";
const baseSettings = useSettings.getMockImplementation()();

describe("cache refresh guidance", () => {
  it.each([
    ["14.8", false],
    ["15.3", false],
    ["15.4", true],
    ["16.0", true],
    ["17.1", true],
  ])("recognizes Safari %s support as %s", (fullBrowserVersion, supported) => {
    expect(isCacheRefreshSupported({
      isSafari: true, isChrome: false, browserVersion: fullBrowserVersion.split(".")[0], fullBrowserVersion,
    })).toBe(supported);
  });

  it("preserves Chrome's version threshold", () => {
    expect(isCacheRefreshSupported({ isSafari: false, isChrome: true, browserVersion: "75" })).toBe(false);
    expect(isCacheRefreshSupported({ isSafari: false, isChrome: true, browserVersion: "76" })).toBe(true);
  });

  it("uses the iPadOS version rather than Chrome's version for iOS browsers", () => {
    expect(isCacheRefreshSupported({ isSafari: false, isChrome: true, isIOS: true, browserVersion: "120", osVersion: "14.8" })).toBe(false);
    expect(isCacheRefreshSupported({ isSafari: false, isChrome: true, isIOS: true, browserVersion: "120", osVersion: "16.0" })).toBe(true);
  });
});

function setupProps(overrides = {}) {
  return {
    eventList: [{ value: { code: "NYTR", name: "Test Event" }, label: "Test Event", filters: [] }],
    districts: [],
    localUpdates: [],
    setLocalUpdates: vi.fn(),
    putTeamData: vi.fn(),
    user: null,
    isAuthenticated: false,
    adHocMode: false,
    setAdHocMode: vi.fn(),
    supportedYears: [{ value: "2026", label: "2026" }],
    FTCSupportedYears: [{ value: "2026", label: "2026" }],
    FGSupportedYears: [{ value: "2026", label: "2026" }],
    reloadPage: vi.fn(),
    setLoadingCommunityUpdates: vi.fn(),
    systemMessage: null,
    setTeamListLoading: vi.fn(),
    setHaveChampsTeams: vi.fn(),
    appUpdates: [],
    setEventLabel: vi.fn(),
    systemBell: false,
    setSystemBell: vi.fn(),
    eventBell: false,
    setEventBell: vi.fn(),
    eventMessage: [],
    setEventMessage: vi.fn(),
    putEventNotifications: vi.fn(),
    useCheesyArena: false,
    setUseCheesyArena: vi.fn(),
    useFourTeamAlliances: false,
    setUseFourTeamAlliances: vi.fn(),
    ftcLeagues: [],
    ftcRegions: [],
    ftcTypes: [],
    useFTCOffline: false,
    setUseFTCOffline: vi.fn(),
    FTCServerURL: "",
    setFTCServerURL: vi.fn(),
    FTCKey: "",
    requestFTCKey: vi.fn(),
    checkFTCKey: vi.fn(),
    FTCOfflineAvailable: false,
    getFTCOfflineStatus: vi.fn(),
    getCheesyStatus: vi.fn(),
    manualOfflineMode: false,
    setManualOfflineMode: vi.fn(),
    darkMode: false,
    setDarkMode: vi.fn(),
    useOsTheme: false,
    setUseOsTheme: vi.fn(),
    appearanceDark: false,
    ...overrides,
  };
}

function setupMocks(overrides = {}) {
  useEventData.mockReturnValue({
    selectedEvent: null,
    selectedYear: { value: "2026", label: "2026" },
    eventLabel: "",
    ftcMode: false,
    teamList: null,
    qualSchedule: null,
    playoffSchedule: null,
    rankings: null,
    alliances: null,
    allianceCount: null,
    ...overrides,
  });
}

function setupFirstGlobalEvent() {
  setupMocks({
    selectedEvent: {
      value: { code: "FG2026", name: "FIRST Global", type: "FIRSTGlobal" },
      label: "FIRST Global",
    },
    eventLabel: "FIRST Global",
    ftcMode: { value: "FIRSTGlobal", label: "FIRST Global" },
    teamList: { teams: [] },
  });
}

describe("SetupPage", () => {
  beforeEach(() => {
    setupMocks();
    vi.mocked(useOnlineStatus).mockReturnValue(true);
    useSettings.mockImplementation(() => ({ ...baseSettings }));
  });

  it.each([
    [[{ value: "R1" }], ["League One"], ["League Two", "League Three"]],
    [[{ value: "0" }], ["League One", "League Three"], ["League Two"]],
    [[], ["League One", "League Two", "League Three"], []],
  ])("narrows league choices using region/type filters %j", (regionFilters, included, excluded) => {
    setupMocks({ ftcMode: { value: "FTCOnline", label: "FTC Online" } });
    useSettings.mockReturnValue({ ...baseSettings, regionFilters });
    const props = setupProps({
      ftcRegions: [{ regionCode: "R1", description: "Region One" }, { regionCode: "R2", description: "Region Two" }],
      ftcTypes: [{ type: "0", description: "League Meet" }, { type: "1", description: "Qualifier" }],
      ftcLeagues: [
        { value: "L1", label: "League One" },
        { value: "L2", label: "League Two" },
        { value: "L3", label: "League Three" },
      ],
      eventList: [
        { value: { code: "E1", name: "Event One", regionCode: "R1", type: "0", leagueCode: "L1" }, filters: ["R1", "0", "L1"] },
        { value: { code: "E2", name: "Event Two", regionCode: "R2", type: "1", leagueCode: "L2" }, filters: ["R2", "1", "L2"] },
        { value: { code: "E3", name: "Event Three", regionCode: "R2", type: "0", leagueCode: "L3" }, filters: ["R2", "0", "L3"] },
      ],
    });
    const { rerender } = render(<SetupPage {...props} />);
    const leagueColumn = screen.getByText(/Filter by\s+League/i).closest(".col-sm-4");
    fireEvent.keyDown(leagueColumn.querySelector("input"), { key: "ArrowDown" });
    for (const label of included) expect(screen.getByText(label)).toBeInTheDocument();
    for (const label of excluded) expect(screen.queryByText(label)).not.toBeInTheDocument();
    if (regionFilters.length === 0) {
      fireEvent.keyDown(leagueColumn.querySelector("input"), { key: "Escape" });
      useSettings.mockReturnValue({
        ...baseSettings,
        eventFilters: [{ value: "L1", label: "League One" }],
      });
      rerender(<SetupPage {...props} />);
      const regionColumn = screen.getByText(/Filter by Event Type or Region/i).closest(".col-sm-4");
      fireEvent.keyDown(regionColumn.querySelector("input"), { key: "ArrowDown" });
      fireEvent.click(screen.getByText("Region Two"));
      expect(baseSettings.setRegionFilters).toHaveBeenCalledWith([
        { value: "R2", label: "Region Two" },
      ]);
      expect(baseSettings.setEventFilters).toHaveBeenCalledWith([]);
    }
  });

  it.each([
    [["R1"], ["L1"], "all", ["Event One"], ["Event Two", "Event Three", "Event Four"]],
    [["R1"], [], "all", ["Event One", "Event Two"], ["Event Three", "Event Four"]],
    [[], ["L1"], "all", ["Event One", "Event Three"], ["Event Two", "Event Four"]],
    [["R1", "R2"], ["L1", "L2"], "all", ["Event One", "Event Two", "Event Three"], ["Event Four"]],
    [["0"], ["L1"], "all", ["Event One"], ["Event Two", "Event Three", "Event Four"]],
    [["R1"], ["L1"], "future", [], ["Event One", "Event Two", "Event Three", "Event Four"]],
    [[], [], "all", ["Event One", "Event Two", "Event Three", "Event Four"], []],
  ])("intersects FTC region/type %j with league %j and timeframe %s", (regions, leagues, timeframe, included, excluded) => {
    setupMocks({ ftcMode: { value: "FTCOnline", label: "FTC Online" } });
    useSettings.mockReturnValue({
      ...baseSettings,
      regionFilters: regions.map((value) => ({ value })),
      eventFilters: leagues.map((value) => ({ value })),
      timeFilter: { value: timeframe },
    });
    const events = [
      ["E1", "Event One", "R1", "L1", "0", "past"],
      ["E2", "Event Two", "R1", "L2", "0", "future"],
      ["E3", "Event Three", "R2", "L1", "1", "future"],
      ["E4", "Event Four", "R2", "L3", "0", "future"],
    ].map(([code, name, regionCode, leagueCode, type, time]) => ({
      label: name,
      value: { code, name, regionCode, leagueCode, type },
      filters: [regionCode, leagueCode, type, time],
    }));
    render(<SetupPage {...setupProps({ eventList: events })} />);
    const eventColumn = screen.getByText(/then choose an event/i).closest(".col-sm-7");
    fireEvent.keyDown(eventColumn.querySelector("input"), { key: "ArrowDown" });
    for (const label of included) expect(screen.getByText(label)).toBeInTheDocument();
    for (const label of excluded) expect(screen.queryByText(label)).not.toBeInTheDocument();
  });

  it.each([
    [false, "setupPageMenus"],
    [{ value: "FTC", label: "FTC" }, "ftcSetupPageMenus"],
    [{ value: "FIRSTGlobal", label: "FIRST Global" }, "fgSetupPageMenus"],
  ])("uses the program-specific menu style for %j", (ftcMode, className) => {
    setupMocks({ ftcMode });
    render(<SetupPage {...setupProps()} />);
    expect(screen.getByText(/choose a program/i).closest(".row")).toHaveClass(className);
  });

  it("prompts the user to select a program when ftcMode is null", () => {
    setupMocks({ ftcMode: null, selectedYear: null });
    render(<SetupPage {...setupProps()} />);
    expect(screen.getByText(/please select a program/i)).toBeInTheDocument();
  });

  it("prompts the user to select a season when program is chosen but year is not", () => {
    setupMocks({ ftcMode: false, selectedYear: null });
    render(<SetupPage {...setupProps()} />);
    expect(screen.getByText(/please select a season/i)).toBeInTheDocument();
  });

  it("renders program and year selectors", () => {
    render(<SetupPage {...setupProps()} />);
    expect(screen.getByText(/choose a program/i)).toBeInTheDocument();
    expect(screen.getByText(/choose a year/i)).toBeInTheDocument();
    expect(screen.getByText(/then choose an event/i)).toBeInTheDocument();
  });

  it("shows an offline warning when the browser is offline", () => {
    vi.mocked(useOnlineStatus).mockReturnValue(false);
    render(<SetupPage {...setupProps()} />);
    expect(screen.getByText(/you're offline/i)).toBeInTheDocument();
  });

  it("blocks queued FIRST Global uploads for a user without write access", () => {
    setupFirstGlobalEvent();
    const putTeamData = vi.fn();
    render(<SetupPage {...setupProps({
      isAuthenticated: true,
      user: { "https://gatool.org/roles": ["user"] },
      localUpdates: [{ teamNumber: 1, update: { robotNameLocal: "Bot" } }],
      putTeamData,
    })} />);

    expect(screen.getByText(/FIRST Global team data is read-only/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /upload to gatool Cloud now/i })).not.toBeInTheDocument();
    expect(putTeamData).not.toHaveBeenCalled();
  });

  it("uploads queued FIRST Global updates for a write-enabled user", async () => {
    setupFirstGlobalEvent();
    const putTeamData = vi.fn().mockResolvedValue({ status: 204 });
    const setLocalUpdates = vi.fn();
    render(<SetupPage {...setupProps({
      isAuthenticated: true,
      user: { "https://gatool.org/roles": ["user", "firstglobal-write"] },
      localUpdates: [{ teamNumber: 1, update: { robotNameLocal: "Bot" } }],
      putTeamData,
      setLocalUpdates,
    })} />);

    fireEvent.click(screen.getByRole("button", { name: /upload to gatool Cloud now/i }));
    await waitFor(() => expect(putTeamData).toHaveBeenCalledWith(1, { robotNameLocal: "Bot" }));
    expect(setLocalUpdates).toHaveBeenCalledWith([]);
  });

  it("allows an admin to upload queued FIRST Global updates", async () => {
    setupFirstGlobalEvent();
    const putTeamData = vi.fn().mockResolvedValue({ status: 204 });
    render(
      <MemoryRouter>
        <SetupPage {...setupProps({
          isAuthenticated: true,
          user: { "https://gatool.org/roles": ["admin"] },
          localUpdates: [{ teamNumber: 1, update: { robotNameLocal: "Bot" } }],
          putTeamData,
        })} />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole("button", { name: /upload to gatool Cloud now/i }));
    await waitFor(() => expect(putTeamData).toHaveBeenCalled());
    expect(screen.queryByText(/FIRST Global team data is read-only/i)).not.toBeInTheDocument();
  });
});
