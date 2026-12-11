import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import MatchAnnouncements from "./MatchAnnouncements";
import { useEventData } from "../contexts/EventDataContext";

vi.mock("../contexts/EventDataContext", () => ({ useEventData: vi.fn() }));
vi.mock("../contexts/SettingsContext", () => ({ useSettings: () => ({ hidePracticeSchedule: true }) }));

const qual = (number, overrides = {}) => ({
  description: `Qualification ${number}`,
  matchNumber: number,
  tournamentLevel: "Qualification",
  field: "Primary",
  ...overrides,
});
const playoff = (number, overrides = {}) => ({
  description: `Series ${number} Match 1`,
  matchNumber: number,
  tournamentLevel: "Playoff",
  field: "Secondary",
  ...overrides,
});

const httpClient = { getNoAuth: vi.fn() };
vi.mock("../contextProviders/AuthClientContext", () => ({ UseAuthClient: () => [httpClient] }));

function setup(overrides = {}) {
  const data = {
    ftcMode: { value: "FTCOnline" },
    selectedEvent: { value: { code: "FTC" } },
    eventLabel: "Test Event",
    currentMatch: 2,
    qualSchedule: { schedule: { schedule: [
      qual(1, { postResultTime: "posted" }),
      qual(2),
      qual(3),
    ] } },
    playoffSchedule: { schedule: [
      playoff(1, { postResultTime: "posted" }),
      playoff(2),
      playoff(3),
    ] },
    ...overrides,
  };
  useEventData.mockReturnValue(data);
  return data;
}

function chooseScheduled(value) {
  fireEvent.change(screen.getByRole("combobox", { name: "Match" }), { target: { value } });
}

function next() {
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
}

describe("MatchAnnouncements", () => {
  beforeEach(() => {
    httpClient.getNoAuth.mockReset();
    setup();
  });

  it.each([
    ["Match Repost", "Qualification", qual(1, { field: undefined, fieldNumber: undefined }), "No change in ranking points (W/L/T also stays the same)", /results for Qualification 1 at Test Event have been reposted/i],
    ["Match Replay", "Playoff", playoff(1, { field: "Primary", fieldNumber: 1 }), "At the end of the day", /Series 1 Match 1 at Test Event will be replayed/i],
  ])("creates an FRC %s for %s without field information", (button, phase, match, choice, expected) => {
    setup({
      ftcMode: null,
      selectedYear: { value: 2026 },
      currentMatch: 1,
      qualSchedule: { schedule: phase === "Qualification" ? [match] : [] },
      playoffSchedule: { schedule: phase === "Playoff" ? [match] : [] },
    });
    render(<MatchAnnouncements />);
    fireEvent.click(screen.getByRole("button", { name: button }));
    expect(screen.getByRole("option", { name: phase === "Qualification" ? "Qualification 1 of 1" : "Series 1 Match 1" })).toBeInTheDocument();
    chooseScheduled("0");
    expect(screen.queryByText(/field for this match/i)).not.toBeInTheDocument();
    next();
    fireEvent.click(screen.getByRole("button", { name: choice }));
    if (button === "Match Replay") fireEvent.click(screen.getByRole("button", { name: "an ARENA FAULT that was MATCH affecting" }));
    expect(screen.getByText(expected)).toBeInTheDocument();
    expect(screen.getByRole("dialog")).not.toHaveTextContent(/field/i);
    expect(httpClient.getNoAuth).not.toHaveBeenCalled();
  });

  it("limits qualification choices to the first through the currently selected match", () => {
    setup({ qualSchedule: { schedule: [qual(1), qual(2), qual(3, { postResultTime: "posted" })] } });
    render(<MatchAnnouncements />);
    fireEvent.click(screen.getByRole("button", { name: "Match Repost" }));
    const options = within(screen.getByRole("combobox", { name: "Match" }));
    expect(options.getByRole("option", { name: "Qualification 1 of 3" })).toBeInTheDocument();
    expect(options.getByRole("option", { name: "Qualification 2 of 3" })).toBeInTheDocument();
    expect(options.queryByRole("option", { name: /Qualification 3/ })).not.toBeInTheDocument();
    expect(options.queryByRole("option", { name: /Series/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
    chooseScheduled("1");
    next();
    fireEvent.click(screen.getByRole("button", { name: "Ranking points change, but the W/L/T record stays the same" }));
    expect(screen.getByText(/results for Qualification 2 on the Primary field at Test Event have been reposted/i)).toHaveTextContent(
      "Ranking points have changed, but win-loss-tie records remain unchanged."
    );
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByRole("button", { name: "Ranking points change, but the W/L/T record stays the same" })).toHaveAttribute("aria-pressed", "true");
  });

  it.each([
    ["No change in ranking points (W/L/T also stays the same)", "Ranking points and win-loss-tie records remain unchanged."],
    ["Ranking points change, including the W/L/T record", "Ranking points and win-loss-tie records have changed."],
  ])("produces the correct repost impact %s", (impact, expected) => {
    render(<MatchAnnouncements />);
    fireEvent.click(screen.getByRole("button", { name: "Match Repost" }));
    chooseScheduled("0");
    next();
    fireEvent.click(screen.getByRole("button", { name: impact }));
    expect(screen.getByText(new RegExp(expected.replaceAll(".", "\\.")))).toBeInTheDocument();
  });

  it("uses playoff descriptions and only playoff choices for replay and timing", () => {
    setup({ currentMatch: 5 });
    render(<MatchAnnouncements />);
    fireEvent.click(screen.getByRole("button", { name: "Match Replay" }));
    const options = within(screen.getByRole("combobox", { name: "Match" }));
    expect(options.getByRole("option", { name: "Series 1 Match 1" })).toBeInTheDocument();
    expect(options.getByRole("option", { name: "Series 2 Match 1" })).toBeInTheDocument();
    expect(options.queryByRole("option", { name: /Qualification/ })).not.toBeInTheDocument();
    chooseScheduled("4");
    next();
    fireEvent.click(screen.getByRole("button", { name: "After match" }));
    const timingOptions = within(screen.getByRole("combobox", { name: "Match" }));
    expect(timingOptions.queryByRole("option", { name: "Series 1 Match 1" })).not.toBeInTheDocument();
    expect(timingOptions.getByRole("option", { name: "Series 2 Match 1" })).toBeInTheDocument();
    expect(timingOptions.getByRole("option", { name: "Series 3 Match 1" })).toBeInTheDocument();
    expect(timingOptions.queryByRole("option", { name: /Qualification/ })).not.toBeInTheDocument();
    chooseScheduled("5");
    next();
    fireEvent.click(screen.getByRole("button", { name: "an ARENA FAULT that was MATCH affecting" }));
    expect(screen.getByText(/Series 2 Match 1 on the Secondary field at Test Event will be replayed after Series 3 Match 1 because of an arena fault/i)).toBeInTheDocument();
  });

  it("allows custom positive replay minutes and preserves the default", () => {
    render(<MatchAnnouncements />);
    fireEvent.click(screen.getByRole("button", { name: "Match Replay" }));
    chooseScheduled("1");
    next();
    fireEvent.click(screen.getByRole("button", { name: "In a number of minutes" }));
    expect(screen.getByLabelText("Minutes")).toHaveValue(5);
    expect(screen.getByRole("button", { name: "60 minutes" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "10 minutes" }));
    expect(screen.getByText("Choose the replay reason")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByLabelText("Minutes")).toHaveValue(10);
    fireEvent.change(screen.getByLabelText("Minutes"), { target: { value: "0" } });
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Minutes"), { target: { value: "7" } });
    next();
    fireEvent.click(screen.getByRole("button", { name: "the MATCH being stopped prematurely" }));
    expect(screen.getByText(/replayed in 7 minutes because of the match stopping prematurely/i)).toBeInTheDocument();
  });

  it.each([["At the end of the day", "at the end of the day"], ["Right before lunch", "right before lunch"]])(
    "renders replay timing %s",
    (timing, expected) => {
      render(<MatchAnnouncements />);
      fireEvent.click(screen.getByRole("button", { name: "Match Replay" }));
      chooseScheduled("0");
      next();
      fireEvent.click(screen.getByRole("button", { name: timing }));
      fireEvent.click(screen.getByRole("button", { name: "an ARENA FAULT that was MATCH affecting" }));
      expect(screen.getByText(new RegExp(`replayed ${expected}`))).toBeInTheDocument();
    },
  );

  it("warns when the selected match has no field, rather than inventing one", () => {
    setup({ qualSchedule: { schedule: [qual(1, { field: null })] }, currentMatch: 1 });
    render(<MatchAnnouncements />);
    fireEvent.click(screen.getByRole("button", { name: "Match Repost" }));
    chooseScheduled("0");
    expect(screen.getByText(/field for this match could not be determined/i)).toBeInTheDocument();
  });

  it("retrieves a missing qualification field from the FTC schedule", async () => {
    setup({
      ftcMode: { value: "FTCOnline" },
      selectedYear: { value: "2026" },
      qualSchedule: { schedule: [qual(1, { field: undefined })] },
      currentMatch: 1,
    });
    httpClient.getNoAuth.mockResolvedValue({
      ok: true,
      json: async () => ({ schedule: [{ matchNumber: 1, series: 0, field: "1" }] }),
    });
    render(<MatchAnnouncements />);
    fireEvent.click(screen.getByRole("button", { name: "Match Repost" }));
    chooseScheduled("0");
    await waitFor(() => expect(screen.getByRole("button", { name: "Next" })).toBeEnabled());
    expect(httpClient.getNoAuth).toHaveBeenCalledWith(
      "2026/schedule/FTC/Qual", expect.any(String), undefined, undefined, expect.any(AbortSignal)
    );
    next();
    fireEvent.click(screen.getByRole("button", { name: "No change in ranking points (W/L/T also stays the same)" }));
    expect(screen.getByText(/Qualification 1 on Field 1 at Test Event/)).toBeInTheDocument();
  });

  it("waits for the field lookup before continuing", async () => {
    setup({
      ftcMode: { value: "FTCOnline" },
      selectedYear: { value: "2026" },
      qualSchedule: { schedule: [qual(1, { field: undefined })] },
      currentMatch: 1,
    });
    let resolveRequest;
    httpClient.getNoAuth.mockReturnValue(new Promise((resolve) => { resolveRequest = resolve; }));
    render(<MatchAnnouncements />);
    fireEvent.click(screen.getByRole("button", { name: "Match Repost" }));
    chooseScheduled("0");
    expect(screen.getByRole("status")).toHaveTextContent("Loading");
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
    expect(screen.queryByText(/field for this match could not be determined/i)).not.toBeInTheDocument();
    resolveRequest({ ok: true, json: async () => ({ schedule: [{ matchNumber: 1, field: "1" }] }) });
    await waitFor(() => expect(screen.getByRole("button", { name: "Next" })).toBeEnabled());
  });

  it("matches playoff fields by series and original match number", async () => {
    setup({
      ftcMode: { value: "FTCOnline" },
      selectedYear: { value: "2026" },
      qualSchedule: null,
      playoffSchedule: { schedule: [
        playoff(1, { series: 1, originalMatchNumber: 1, field: undefined }),
        playoff(2, { series: 2, originalMatchNumber: 1, field: undefined }),
      ] },
      currentMatch: 2,
    });
    httpClient.getNoAuth.mockResolvedValue({
      ok: true,
      json: async () => ({ schedule: [
        { series: 1, matchNumber: 1, field: "1" },
        { series: 2, matchNumber: 1, field: "2" },
      ] }),
    });
    render(<MatchAnnouncements />);
    fireEvent.click(screen.getByRole("button", { name: "Match Replay" }));
    chooseScheduled("1");
    await waitFor(() => expect(screen.getByRole("button", { name: "Next" })).toBeEnabled());
    next();
    fireEvent.click(screen.getByRole("button", { name: "At the end of the day" }));
    fireEvent.click(screen.getByRole("button", { name: "an ARENA FAULT that was MATCH affecting" }));
    expect(screen.getByText(/Series 2 Match 1 on Field 2 at Test Event/)).toBeInTheDocument();
  });

  it("does not guess between duplicate raw matches with different fields", async () => {
    setup({
      ftcMode: { value: "FTCOnline" },
      selectedYear: { value: "2026" },
      qualSchedule: { schedule: [qual(1, { field: undefined })] },
      currentMatch: 1,
    });
    httpClient.getNoAuth.mockResolvedValue({
      ok: true,
      json: async () => ({ schedule: [
        { matchNumber: 1, field: "1" },
        { matchNumber: 1, field: "2" },
      ] }),
    });
    render(<MatchAnnouncements />);
    fireEvent.click(screen.getByRole("button", { name: "Match Repost" }));
    chooseScheduled("0");
    expect(await screen.findByText(/field for this match could not be determined/i)).toBeInTheDocument();
    next();
    fireEvent.click(screen.getByRole("button", { name: "No change in ranking points (W/L/T also stays the same)" }));
    expect(screen.getByText(/Qualification 1 at Test Event have been reposted/)).toBeInTheDocument();
  });

  it("reports a field lookup failure and does not invent a field", async () => {
    setup({
      ftcMode: { value: "FTCOnline" },
      selectedYear: { value: "2026" },
      qualSchedule: { schedule: [qual(1, { field: undefined })] },
      currentMatch: 1,
    });
    httpClient.getNoAuth.mockResolvedValue({ ok: false, status: 503 });
    const logError = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<MatchAnnouncements />);
    fireEvent.click(screen.getByRole("button", { name: "Match Replay" }));
    chooseScheduled("0");
    expect(await screen.findByText(/Could not load field assignments/)).toBeInTheDocument();
    expect(screen.getByText(/field for this match could not be determined/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toBeEnabled();
    logError.mockRestore();
  });

  it("does not fetch the online schedule in FTC local mode", () => {
    setup({
      ftcMode: { value: "FTCLocal" },
      selectedYear: { value: "2026" },
      qualSchedule: { schedule: [qual(1, { field: undefined })] },
      currentMatch: 1,
    });
    render(<MatchAnnouncements />);
    fireEvent.click(screen.getByRole("button", { name: "Match Repost" }));
    chooseScheduled("0");
    expect(httpClient.getNoAuth).not.toHaveBeenCalled();
    expect(screen.getByText(/field for this match could not be determined/i)).toBeInTheDocument();
  });

  it("retrieves fields when FTC local mode uses the online schedule", async () => {
    setup({
      ftcMode: { value: "FTCLocal" },
      selectedYear: { value: "2026" },
      qualSchedule: { dataSource: "FTC API", schedule: [qual(1, { field: undefined })] },
      currentMatch: 1,
    });
    httpClient.getNoAuth.mockResolvedValue({
      ok: true,
      json: async () => ({ schedule: [{ matchNumber: 1, field: "2" }] }),
    });
    render(<MatchAnnouncements />);
    fireEvent.click(screen.getByRole("button", { name: "Match Repost" }));
    chooseScheduled("0");
    await waitFor(() => expect(screen.getByRole("button", { name: "Next" })).toBeEnabled());
    next();
    fireEvent.click(screen.getByRole("button", { name: "No change in ranking points (W/L/T also stays the same)" }));
    expect(screen.getByText(/Qualification 1 on Field 2 at Test Event/)).toBeInTheDocument();
  });

  it("requires a match in the active phase and handles an absent schedule", () => {
    setup({ qualSchedule: null, playoffSchedule: null, currentMatch: null });
    render(<MatchAnnouncements />);
    expect(screen.getByRole("button", { name: "Match Replay" })).toBeDisabled();
    expect(screen.getByText(/Select a qualification or playoff match/)).toBeInTheDocument();
  });

  it("disambiguates identical match numbers using schedule descriptions", () => {
    setup({
      qualSchedule: { schedule: [qual(1, { description: "Qualification 1 Field A" }), qual(1, { description: "Qualification 1 Field B" })] },
      currentMatch: 2,
    });
    render(<MatchAnnouncements />);
    fireEvent.click(screen.getByRole("button", { name: "Match Replay" }));
    expect(screen.getByRole("option", { name: "Qualification 1 Field A of 2" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Qualification 1 Field B of 2" })).toBeInTheDocument();
    chooseScheduled("1");
    expect(screen.getByRole("button", { name: "Next" })).toBeEnabled();
  });

  it("uses the offline playoff schedule and keeps timing in the playoff phase", () => {
    setup({
      currentMatch: 1,
      offlinePlayoffSchedule: { schedule: [playoff(1, { field: "Offline" })] },
      playoffSchedule: null,
    });
    render(<MatchAnnouncements />);
    fireEvent.click(screen.getByRole("button", { name: "Match Replay" }));
    chooseScheduled("0");
    next();
    fireEvent.click(screen.getByRole("button", { name: "After match" }));
    expect(screen.getByRole("option", { name: "Series 1 Match 1" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /Qualification/ })).not.toBeInTheDocument();
  });

  it("does not display a stale script if a replay timing match disappears", () => {
    const data = setup({ currentMatch: 5 });
    const { rerender } = render(<MatchAnnouncements />);
    fireEvent.click(screen.getByRole("button", { name: "Match Replay" }));
    chooseScheduled("4");
    next();
    fireEvent.click(screen.getByRole("button", { name: "After match" }));
    chooseScheduled("5");
    next();
    fireEvent.click(screen.getByRole("button", { name: "an ARENA FAULT that was MATCH affecting" }));
    useEventData.mockReturnValue({
      ...data,
      playoffSchedule: { schedule: data.playoffSchedule.schedule.slice(0, 2) },
    });
    rerender(<MatchAnnouncements />);
    expect(screen.getByText(/replay time is no longer available/i)).toBeInTheDocument();
  });

  it("recalculates the match boundaries when the selected match changes", () => {
    const data = setup({ currentMatch: 2 });
    const { rerender } = render(<MatchAnnouncements />);
    fireEvent.click(screen.getByRole("button", { name: "Match Replay" }));
    chooseScheduled("1");
    next();
    fireEvent.click(screen.getByRole("button", { name: "After match" }));
    chooseScheduled("1");
    next();
    fireEvent.click(screen.getByRole("button", { name: "an ARENA FAULT that was MATCH affecting" }));
    useEventData.mockReturnValue({ ...data, currentMatch: 3 });
    rerender(<MatchAnnouncements />);
    expect(screen.getByText(/replay time is no longer available/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    const options = within(screen.getByRole("combobox", { name: "Match" }));
    expect(options.queryByRole("option", { name: "Qualification 2 of 3" })).not.toBeInTheDocument();
    expect(options.getByRole("option", { name: "Qualification 3 of 3" })).toBeInTheDocument();
  });
});
