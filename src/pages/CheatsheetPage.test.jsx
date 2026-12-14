import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import CheatsheetPage from "./CheatsheetPage";

vi.mock("contexts/EventDataContext", () => ({ useEventData: vi.fn() }));
vi.mock("../contexts/SettingsContext", () => ({ useSettings: () => ({}) }));
vi.mock("../contextProviders/AuthClientContext", () => ({
  apiBaseUrl: "https://api.gatool.org/v3/",
  UseAuthClient: () => [{}],
}));
vi.mock("react-quizlet-flashcard", () => ({
  FlashcardArray: ({ deck }) => (
    <div data-testid="flashcard-array">
      {deck?.length ?? 0} cards
      {deck?.map((card, index) => <div key={index}>{card.front.html}{card.back.html}</div>)}
    </div>
  ),
}));

import { useEventData } from "contexts/EventDataContext";

function setupMocks(overrides = {}) {
  useEventData.mockReturnValue({
    selectedEvent: { value: { code: "NYTR" }, label: "Test Event" },
    selectedYear: { value: "2026" },
    eventLabel: "Test Event",
    ftcMode: false,
    teamList: {
      teams: [
        {
          teamNumber: 254,
          nameShort: "Poofs",
          city: "San Jose",
          stateProv: "CA",
          country: "USA",
        },
      ],
    },
    communityUpdates: [{ teamNumber: 254, updates: { nameShortLocal: "Local Poofs" } }],
    robotImages: [],
    ...overrides,
  });
}

describe("CheatsheetPage", () => {
  beforeEach(() => {
    setupMocks();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      blob: async () => new Blob(["pdf"]),
    }));
    URL.createObjectURL = vi.fn(() => "blob:test");
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows the FRC cheat sheet download link", () => {
    render(<CheatsheetPage />);
    expect(screen.getByText("Download the Cheat Sheet")).toBeInTheDocument();
    expect(screen.getByAltText("Cheatsheet")).toHaveAttribute(
      "src",
      "/cheatsheet/rebuilt-cheat-sheet-04222026.png"
    );
  });

  it("shows the FTC cheat sheet when in FTC mode", () => {
    setupMocks({ ftcMode: { value: "FTCOnline", label: "FTC Online" } });
    render(<CheatsheetPage />);
    expect(screen.getByAltText("Cheatsheet")).toHaveAttribute(
      "src",
      "/cheatsheet/biobuzz_cheat_sheet_10132026.png"
    );
    expect(screen.queryByRole("button", { name: "Match Replay" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Match Repost" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Announce Card" })).not.toBeInTheDocument();
  });

  it("does not show match announcements in FTC offline mode", () => {
    setupMocks({ ftcMode: { value: "FTCLocal", label: "FTC Local Server" } });
    render(<CheatsheetPage />);
    expect(screen.queryByRole("button", { name: "Match Replay" })).not.toBeInTheDocument();
  });

  it("shows the FIRST Global cheat sheet when in FIRST Global mode", () => {
    setupMocks({ ftcMode: { value: "FIRSTGlobal", label: "FIRST Global" } });
    render(<CheatsheetPage />);
    expect(screen.getByAltText("Cheatsheet")).toHaveAttribute(
      "src",
      "/cheatsheet/IGNITING_INNOVATION_Cheat_Sheet_10062026.png"
    );
    expect(screen.queryByRole("button", { name: "Match Replay" })).not.toBeInTheDocument();
  });

  it("renders flashcards when teams and community updates are available", () => {
    render(<CheatsheetPage />);
    expect(screen.queryByRole("button", { name: "Match Replay" })).not.toBeInTheDocument();
    expect(screen.getByTestId("flashcard-array")).toHaveTextContent("1 cards");
    expect(
      screen.getByText(/helpful flash cards you can use/i)
    ).toBeInTheDocument();
  });

  it.each(["FTCOnline", "FTCLocal"])("places the avatar above the team name in %s flash cards", (value) => {
    setupMocks({ ftcMode: { value } });
    const { container } = render(<CheatsheetPage />);
    const avatar = container.querySelector(".team-avatar.team-254");
    const teamName = screen.getByText("Local Poofs");

    expect(avatar).toBeInTheDocument();
    expect(avatar.nextElementSibling.tagName).toBe("BR");
    expect(avatar.nextElementSibling.nextElementSibling).toBe(teamName);
  });

  it.each(["FTCOnline", "FTCLocal"])("shows the season's FTC robot GIF in %s mode", (value) => {
    setupMocks({ ftcMode: { value }, selectedYear: { value: "2025" } });
    render(<CheatsheetPage />);
    expect(screen.getByAltText("Team 254 robot")).toHaveAttribute(
      "src",
      "https://ftcvideos.org/robot/2025/254.gif"
    );
    expect(screen.getByTestId("flashcard-array")).toHaveTextContent("254");
  });

  it("hides an unavailable FTC robot GIF without hiding the team number", () => {
    setupMocks({ ftcMode: { value: "FTCOnline" } });
    render(<CheatsheetPage />);
    const image = screen.getByAltText("Team 254 robot");

    fireEvent.error(image);

    expect(image).not.toBeVisible();
    expect(screen.getByText("254")).toBeVisible();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("keeps FRC robot photos and FIRST Global flags instead of FTC GIFs", () => {
    setupMocks({ robotImages: [{ teamNumber: 254, imageUrl: "https://example.com/robot.jpg" }] });
    const { container, rerender } = render(<CheatsheetPage />);
    expect(container.querySelector('img[src="https://example.com/robot.jpg"]')).toBeInTheDocument();

    setupMocks({
      ftcMode: { value: "FIRSTGlobal" },
      teamList: { teams: [{ teamNumber: 254, displayTeamNumber: "USA", countryCode: "US" }] },
    });
    rerender(<CheatsheetPage />);
    expect(screen.getAllByAltText("US")).toHaveLength(2);
    expect(container.querySelector('img[src*="ftcvideos.org"]')).not.toBeInTheDocument();
    expect(container.querySelector('img[src="https://example.com/robot.jpg"]')).not.toBeInTheDocument();
  });

  it("downloads the cheat sheet PDF via fetch", async () => {
    render(<CheatsheetPage />);
    fireEvent.click(screen.getByText("Download the Cheat Sheet"));
    expect(fetch).toHaveBeenCalledWith(
      "/cheatsheet/rebuilt-cheat-sheet-04222026.pdf"
    );
  });

  it("shows both identifiers on extra-robot flashcards", () => {
    setupMocks({
      teamList: { teams: [{ teamNumber: 9984, nameShort: "Extra robot" }] },
      communityUpdates: [],
      remapNumberToString: (n) => n === 9984 ? "841B" : n,
    });
    render(<CheatsheetPage />);
    expect(screen.getByText("9984/841B")).toBeInTheDocument();
  });
});
