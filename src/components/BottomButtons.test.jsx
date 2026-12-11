import { describe, it, expect, vi, afterEach } from "vitest";
import { fireEvent, render as renderUI, screen, within } from "@testing-library/react";
import { HotkeysProvider } from "react-hotkeys-hook";
import BottomButtons from "./BottomButtons";
import { useEventData } from "contexts/EventDataContext";
import { useSettings } from "../contexts/SettingsContext";

vi.mock("contexts/EventDataContext", () => ({ useEventData: vi.fn() }));
vi.mock("../contexts/SettingsContext", () => ({
  useSettings: vi.fn(() => ({
    showWorldAndStatsOnAnnouncePlayByPlay: false,
    highScoreMode: false,
    nonStandardPlayoffs: false,
    playoffCountOverride: null,
  })),
}));
vi.mock("./HighScoresSummary", () => ({ default: () => <div data-testid="high-scores">High scores</div> }));

afterEach(() => {
  vi.clearAllMocks();
});

function render(ui) {
  return renderUI(ui, { wrapper: HotkeysProvider });
}

function match(matchNumber, winner = "") {
  return { matchNumber, tournamentLevel: "Playoff", description: `Final ${matchNumber}`, winner: { winner } };
}

    describe("match announcement row", () => {
      function renderFTC(mode) {
        const current = {
          matchNumber: 1,
          description: "Qualification 1",
          tournamentLevel: "Qualification",
          field: "1",
          teams: [],
        };
        const selectedEvent = { value: { code: "FTC" } };
        useEventData.mockReturnValue({
          currentMatch: 1,
          ftcMode: mode,
          selectedEvent,
          qualSchedule: { schedule: [current] },
        });
        return render(<BottomButtons currentMatch={1} matchDetails={current} ftcMode={mode} selectedEvent={selectedEvent} />);
      }

      it.each([null, false, { value: "FTCOnline" }, { value: "FTCLocal" }])("shows three equal-width actions in %j", (mode) => {
        renderFTC(mode);
        const row = screen.getByLabelText("Match announcements");
        const buttons = within(row).getAllByRole("button");
        expect(buttons.map((button) => button.textContent)).toEqual(["Announce Card", "Match Replay", "Match Repost"]);
        for (const button of buttons) {
          expect(button.parentElement).toHaveClass("col-4");
          expect(button).toHaveClass("w-100");
        }
        expect(screen.getAllByRole("button", { name: "Announce Card" })).toHaveLength(2);
      });

      it.each([0, 1])("opens the existing card flow from Announce Card button %s", (index) => {
        renderFTC({ value: "FTCOnline" });
        fireEvent.click(screen.getAllByRole("button", { name: "Announce Card" })[index]);
        const dialog = within(screen.getByRole("dialog"));
        expect(dialog.getByRole("button", { name: "Yellow Card", exact: true })).toBeInTheDocument();
        expect(dialog.getByRole("button", { name: "Second Yellow Card", exact: true })).toBeInTheDocument();
        expect(dialog.getByRole("button", { name: "Red Card", exact: true })).toBeInTheDocument();
      });

      it("places announcements above high scores and keeps foul buttons below", () => {
        useSettings.mockReturnValueOnce({ showWorldAndStatsOnAnnouncePlayByPlay: true });
        renderFTC({ value: "FTCOnline" });
        const row = screen.getByLabelText("Match announcements");
        const scores = screen.getByTestId("high-scores");
        const foul = screen.getAllByRole("button", { name: "Announce Card" })[1];
        expect(row.compareDocumentPosition(scores) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(scores.compareDocumentPosition(foul) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      });

      it.each([null, { value: "FTCOnline" }].flatMap((mode) =>
        ["Match Replay", "Match Repost"].map((label) => [mode, label])
      ))("opens %s %s from the new row", (mode, label) => {
        renderFTC(mode);
        fireEvent.click(screen.getByRole("button", { name: label }));
        const dialog = within(screen.getByRole("dialog"));
        expect(dialog.getByRole("combobox", { name: "Match" })).toBeInTheDocument();
        expect(dialog.getByRole("option", { name: "Qualification 1 of 1" })).toBeInTheDocument();
      });

      it.each([{ value: "FIRSTGlobal" }])("omits the new row for FIRST Global: %j", (mode) => {
        renderFTC(mode);
        expect(screen.queryByLabelText("Match announcements")).not.toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Announce Card" })).toBeInTheDocument();
      });
    });

describe("offline finals advantage", () => {
  it.each([
    ["red", "ADVANTAGE RED", "redAllianceTeam"],
    ["blue", "ADVANTAGE BLUE", "blueAllianceTeam"],
    ["tie", "EVEN", "tieAllianceTeam"],
  ])("uses uploaded results for a %s win or tie instead of API results", (winner, label, className) => {
    useEventData.mockReturnValue({
      offlinePlayoffSchedule: { schedule: [match(6, winner), match(7)] },
    });
    render(
      <BottomButtons
        matchDetails={match(7)}
        alliances={{ count: 4 }}
        playoffSchedule={{ schedule: [] }}
        selectedEvent={{ value: { code: "OFFLINE" } }}
      />,
    );
    expect(screen.getByText(/FINALS MATCH 2/)).toHaveTextContent(label);
    expect(screen.getByText(/FINALS MATCH 2/)).toHaveClass(className);
  });

  it("continues to use API results when no offline schedule is uploaded", () => {
    useEventData.mockReturnValue({ offlinePlayoffSchedule: null });
    render(
      <BottomButtons
        matchDetails={match(7)}
        alliances={{ count: 4 }}
        playoffSchedule={{ schedule: [match(6, "blue"), match(7)] }}
        selectedEvent={{ value: { code: "NYTR" } }}
      />,
    );
    expect(screen.getByText(/FINALS MATCH 2/)).toHaveTextContent("ADVANTAGE BLUE");
  });

  it("shows an even series after split wins and the correct advantage after a tie", () => {
    useEventData.mockReturnValue({
      offlinePlayoffSchedule: { schedule: [match(6, "red"), match(7, "blue"), match(8)] },
    });
    const props = {
      matchDetails: match(8),
      alliances: { count: 4 },
      playoffSchedule: { schedule: [] },
      selectedEvent: { value: { code: "OFFLINE" } },
    };
    const { rerender } = render(<BottomButtons {...props} />);
    expect(screen.getByText(/FINAL 8/)).toHaveTextContent("EVEN");
    useEventData.mockReturnValue({
      offlinePlayoffSchedule: { schedule: [match(6, "red"), match(7, "tie"), match(8)] },
    });
    rerender(<BottomButtons {...props} />);
    expect(screen.getByText(/FINAL 8/)).toHaveTextContent("ADVANTAGE RED");
  });
});
