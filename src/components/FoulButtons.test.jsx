import { describe, it, expect } from "vitest";
import { fireEvent, render, screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HotkeysProvider } from "react-hotkeys-hook";
import FoulButtons from "./FoulButtons";
import { commonFouls } from "../data/fouls";
import { commonFoulsFTC } from "../data/foulsFTC";
import { commonFoulsFirstGlobal } from "../data/foulsFirstGlobal";

function renderFoulButtons(props) {
	return render(
		<HotkeysProvider initiallyActiveScopes={["matchNavigation"]}>
			<FoulButtons currentYear={2026} {...props} />
		</HotkeysProvider>,
	);
}

const frcMode = null;
const ftcOnlineMode = { value: "FTCOnline", label: "FTC Online" };
const firstGlobalMode = { value: "FIRSTGlobal", label: "FIRST Global" };

describe("FoulButtons", () => {
	it("composes multiple cards for selected teams, preserving earlier cards and resetting on close", async () => {
		const user = userEvent.setup();
		renderFoulButtons({ matchDetails: {
			tournamentLevel: "Qualification",
			teams: [
				{ station: "Red1", teamNumber: 101 },
				{ station: "Red2", teamNumber: 102 },
				{ station: "Blue1", teamNumber: 201 },
			],
		} });
		await user.click(screen.getByRole("button", { name: "Announce Card" }));
		await user.click(screen.getByRole("button", { name: "Yellow Card", exact: true }));
		await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "G211" }));
		const dialog = within(screen.getByRole("dialog"));
		const next = dialog.getByRole("button", { name: "Next" });
		expect(next).toBeDisabled();
		await user.click(dialog.getByRole("button", { name: "101" }));
		await user.click(dialog.getByRole("button", { name: "102" }));
		expect(dialog.getByRole("button", { name: "102" })).toHaveAttribute("aria-pressed", "true");
		await user.click(dialog.getByRole("button", { name: "102" }));
		expect(dialog.getByRole("button", { name: "102" })).toHaveAttribute("aria-pressed", "false");
		await user.click(dialog.getByRole("button", { name: "201" }));
		await user.click(next);
		expect(dialog.getByText(/^Teams 101 and 201 are each receiving a Yellow card for G211/)).toBeInTheDocument();
		expect(dialog.getByRole("button", { name: "Foul Details" })).toBeInTheDocument();
		await user.click(dialog.getByRole("button", { name: "Add Card" }));
		await user.click(dialog.getByRole("button", { name: "Red Card", exact: true }));
		await user.click(dialog.getByRole("button", { name: "G203" }));
		expect(dialog.getByRole("button", { name: "Next" })).toBeDisabled();
		await user.click(dialog.getByRole("button", { name: "102" }));
		await user.click(dialog.getByRole("button", { name: "Next" }));
		expect(dialog.getByText(/^Teams 101 and 201 are each receiving a Yellow card for G211/)).toBeInTheDocument();
		expect(dialog.queryByRole("button", { name: "Foul Details" })).not.toBeInTheDocument();
		expect(dialog.getByText(/^Team 102 is receiving a Red card for G203/)).toBeInTheDocument();
		await user.click(dialog.getByRole("button", { name: "Back" }));
		expect(dialog.getByRole("button", { name: "102" })).toHaveAttribute("aria-pressed", "true");
		await user.click(dialog.getByRole("button", { name: "Next" }));
		expect(dialog.getAllByText(/ is receiving | are each receiving /)).toHaveLength(2);
		await user.click(dialog.getByRole("button", { name: "Close Fouls" }));
		await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
		await user.click(screen.getByRole("button", { name: "Announce Card" }));
		await user.click(screen.getByRole("button", { name: "Yellow Card", exact: true }));
		await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "G211" }));
		await user.click(screen.getByRole("button", { name: "101" }));
		await user.click(screen.getByRole("button", { name: "102" }));
		await user.click(screen.getByRole("button", { name: "201" }));
		await user.click(screen.getByRole("button", { name: "Next" }));
		expect(screen.getByText(/^Teams 101, 102 and 201 are each receiving/)).toBeInTheDocument();
		expect(screen.getByRole("button", { name: "Foul Details" })).toBeInTheDocument();
		expect(screen.queryByText(/^Team 102 is receiving/)).not.toBeInTheDocument();
	});

	it("supports multiple playoff alliances in one card", async () => {
		const user = userEvent.setup();
		renderFoulButtons({ matchDetails: { tournamentLevel: "Playoff" } });
		await user.click(screen.getByRole("button", { name: "Announce Card" }));
		await user.click(screen.getByRole("button", { name: "Second Yellow Card", exact: true }));
		await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "G211" }));
		await user.click(screen.getByRole("button", { name: "Red Alliance" }));
		await user.click(screen.getByRole("button", { name: "Blue Alliance" }));
		await user.click(screen.getByRole("button", { name: "Next" }));
		expect(screen.getByText(/^The Red and Blue Alliances are each receiving a second Yellow card, escalating to a Red card, for G211/)).toBeInTheDocument();
	});

	it("preserves dialog content during closing and resets it when reopened", async () => {
		const user = userEvent.setup();
		renderFoulButtons({ ftcMode: ftcOnlineMode });
		await user.click(screen.getByRole("button", { name: "Announce Card" }));
		await user.click(screen.getByRole("button", { name: "Yellow Card", exact: true }));
		const dialog = screen.getByRole("dialog");

		fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));

		expect(dialog).toHaveTextContent("Choose a foul by rule number");
		expect(dialog).not.toHaveTextContent("undefined");
		expect(within(dialog).getByRole("button", { name: "Cancel" })).toBeInTheDocument();
		await waitFor(() => expect(dialog).not.toBeInTheDocument());

		await user.click(screen.getByRole("button", { name: "Announce Card" }));
		expect(screen.getByRole("dialog")).toHaveTextContent("Choose a card");
		expect(screen.getByRole("button", { name: "Yellow Card", exact: true })).toBeInTheDocument();
	});

	it.each([
		[frcMode, commonFouls, "G211"],
		[ftcOnlineMode, commonFoulsFTC, "G202"],
		[firstGlobalMode, commonFoulsFirstGlobal, "M01"],
	])("includes dual-color rules in either picker for %j", async (ftcMode, data, dualCode) => {
		const user = userEvent.setup();
		renderFoulButtons({ ftcMode });
		await user.click(screen.getByRole("button", { name: "Announce Card" }));
		for (const label of ["Yellow Card", "Second Yellow Card", "Red Card"]) {
			await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: label, exact: true }));
			const dialog = within(screen.getByRole("dialog"));
			expect(dialog.getByRole("button", { name: dualCode, exact: true })).toBeInTheDocument();
			if (ftcMode === firstGlobalMode && label === "Red Card") {
				expect(dialog.queryByRole("button", { name: "M16", exact: true })).not.toBeInTheDocument();
			}
			const excluded = data.find((rule) => rule.card === (label === "Red Card" ? "yellow" : "red") &&
				!JSON.stringify(rule.violation).includes(label === "Red Card" ? "RED" : "YELLOW"));
			if (excluded) {
				expect(dialog.queryByRole("button", { name: excluded.code, exact: true })).not.toBeInTheDocument();
			}
			for (const rule of data.filter((rule) => !["yellow", "red"].includes(rule.card))) {
				expect(dialog.queryByRole("button", { name: rule.code, exact: true })).not.toBeInTheDocument();
			}
			await user.click(dialog.getByRole("button", { name: "Back" }));
		}
	});

	it("shows the FTC disqualification rule without an RP loss badge", async () => {
		const user = userEvent.setup();
		renderFoulButtons({ ftcMode: ftcOnlineMode });
		expect(screen.queryByText("RP loss if DQ")).not.toBeInTheDocument();
		const button = screen.getByRole("button", { name: "G203" });
		await user.click(button);
		const dialog = within(screen.getByRole("dialog"));
		expect(dialog.getByText("G203: Attend your assigned matches.")).toBeInTheDocument();
		expect(dialog.getByText(/DISQUALIFIED from the current MATCH/)).toBeInTheDocument();
		expect(dialog.queryByText(/Qualification RP:/)).not.toBeInTheDocument();
	});

	it("includes FTC field calibration cards and shows both colors for dual-card rules", async () => {
		const user = userEvent.setup();
		renderFoulButtons({ ftcMode: ftcOnlineMode });
		await user.click(screen.getByRole("button", { name: "Announce Card" }));
		await user.click(screen.getByRole("button", { name: "Yellow Card", exact: true }));
		let dialog = within(screen.getByRole("dialog"));
		expect(dialog.getByRole("button", { name: "T405" })).toBeInTheDocument();
		expect(dialog.getByRole("button", { name: "G419" })).toBeInTheDocument();
		expect(dialog.queryByRole("button", { name: "G203" })).not.toBeInTheDocument();
		await user.click(dialog.getByRole("button", { name: "Back" }));
		await user.click(screen.getByRole("button", { name: "Red Card", exact: true }));
		dialog = within(screen.getByRole("dialog"));
		expect(dialog.getByRole("button", { name: "G419" })).toBeInTheDocument();
		expect(dialog.queryByRole("button", { name: "T405" })).not.toBeInTheDocument();
	});

	it("reflects the G411 threshold and conditional penalty from the FTC manual", async () => {
		const user = userEvent.setup();
		renderFoulButtons({ ftcMode: ftcOnlineMode, matchDetails: {
			tournamentLevel: "Qualification", teams: [{ station: "Red1", teamNumber: 101 }],
		} });
		await user.click(screen.getByRole("button", { name: "G411" }));
		await user.click(screen.getByRole("button", { name: "Yellow Card", exact: true }));
		await user.click(screen.getByRole("button", { name: "101" }));
		await user.click(screen.getByRole("button", { name: "Next" }));
		await user.click(screen.getByRole("button", { name: "Foul Details" }));
		const dialog = within(screen.getByRole("dialog"));
		expect(dialog.getByText(/more than 8 SCORING ELEMENTS/)).toBeInTheDocument();
		expect(dialog.getByText(/VERBAL WARNING.*if STRATEGIC/)).toBeInTheDocument();
	});

	it.each([
		[frcMode, "G211", "Qualification", "101", "Yellow Card", "Team 101 is receiving a Yellow card"],
		[ftcOnlineMode, "G411", "Playoff", "Blue Alliance", "Second Yellow Card", "The Blue Alliance is receiving a second Yellow card, escalating to a Red card,"],
		[firstGlobalMode, "M01", "Qualification", "101", "Second Yellow Card", "Team 101 is receiving a second Yellow card, escalating to a Red card,"],
	])("announces a selected yellow foul in %s mode", async (ftcMode, code, tournamentLevel, recipient, cardChoice, expected) => {
		const user = userEvent.setup();
		renderFoulButtons({ ftcMode, matchDetails: {
			tournamentLevel, teams: [{ station: "Red1", teamNumber: 101 }],
		} });
		await user.click(screen.getByRole("button", { name: code, exact: true }));
		let dialog = within(screen.getByRole("dialog"));
		expect(dialog.getByRole("button", { name: "Yellow Card", exact: true })).toBeInTheDocument();
		expect(dialog.getByRole("button", { name: "Second Yellow Card", exact: true })).toBeInTheDocument();
		expect(dialog.queryByRole("button", { name: "Red Card", exact: true })).not.toBeInTheDocument();
		await user.click(dialog.getByRole("button", { name: cardChoice, exact: true }));
		dialog = within(screen.getByRole("dialog"));
		expect(dialog.getByText(`Choose one or more ${tournamentLevel === "Playoff" ? "Alliances" : "teams"} for ${code}`)).toBeInTheDocument();
		await user.click(dialog.getByRole("button", { name: "Back" }));
		await user.click(dialog.getByRole("button", { name: cardChoice, exact: true }));
		await user.click(dialog.getByRole("button", { name: recipient, exact: true }));
		await user.click(dialog.getByRole("button", { name: "Next" }));
		expect(screen.getByText(new RegExp(`^${expected} for ${code} – `))).toBeInTheDocument();
		await user.click(screen.getByRole("button", { name: "Foul Details" }));
		expect(within(screen.getByRole("dialog")).getByText(/Violation:/)).toBeInTheDocument();
		await user.click(screen.getByRole("button", { name: "Back" }));
		expect(screen.getByText(new RegExp(`^${expected} for ${code} – `))).toBeInTheDocument();
		await user.click(screen.getByRole("button", { name: "Close Fouls" }));
		await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
		await user.click(screen.getByRole("button", { name: "Announce Card" }));
		expect(screen.getByRole("button", { name: "Red Card", exact: true })).toBeInTheDocument();
	});

	it.each([
		[frcMode, "G203", "Qualification", "101", "Team 101"],
		[ftcOnlineMode, "G413", "Playoff", "Red Alliance", "The Red Alliance"],
		[firstGlobalMode, "G13", "Finals", "Blue Alliance", "The Blue Alliance"],
	])("goes directly to the recipient for a selected red foul in %s mode", async (ftcMode, code, tournamentLevel, recipient, subject) => {
		const user = userEvent.setup();
		renderFoulButtons({ ftcMode, matchDetails: {
			tournamentLevel, teams: [{ station: "Red1", teamNumber: 101 }],
		} });
		await user.click(screen.getByRole("button", { name: code, exact: true }));
		const dialog = within(screen.getByRole("dialog"));
		expect(dialog.getByText(`Choose one or more ${tournamentLevel === "Qualification" ? "teams" : "Alliances"} for ${code}`)).toBeInTheDocument();
		expect(dialog.queryByRole("button", { name: "Yellow Card", exact: true })).not.toBeInTheDocument();
		expect(dialog.queryByRole("button", { name: "Back" })).not.toBeInTheDocument();
		await user.click(dialog.getByRole("button", { name: recipient, exact: true }));
		await user.click(dialog.getByRole("button", { name: "Next" }));
		expect(screen.getByText(new RegExp(`^${subject} is receiving a Red card for ${code} – `))).toBeInTheDocument();
		await user.click(screen.getByRole("button", { name: "Back" }));
		expect(dialog.getByText(`Choose one or more ${tournamentLevel === "Qualification" ? "teams" : "Alliances"} for ${code}`)).toBeInTheDocument();
		await user.click(dialog.getByRole("button", { name: "Cancel" }));
		await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
	});

	it.each([
		["Yellow Card", "a Yellow card"],
		["Second Yellow Card", "a second Yellow card, escalating to a Red card,"],
		["Red Card", "a Red card"],
	])("announces %s for a scheduled qualification team", async (label, wording) => {
		const user = userEvent.setup();
		const matchDetails = {
			tournamentLevel: "Qualification",
			teams: [
				{ station: "Red1", teamNumber: 101 },
				{ station: "Red2", teamNumber: 102 },
				{ station: "Red3", teamNumber: 103 },
				{ station: "Blue1", teamNumber: 201 },
				{ station: "Blue2", teamNumber: 202 },
				{ station: "Blue3", teamNumber: 203 },
			],
		};
		renderFoulButtons({ matchDetails });
		await user.click(screen.getByRole("button", { name: "Announce Card" }));
		await user.click(screen.getByRole("button", { name: label, exact: true }));
		await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "G211" }));
		const dialog = within(screen.getByRole("dialog"));
		expect(dialog.getByText("Choose one or more teams for G211")).toBeInTheDocument();
		expect(dialog.queryByText("Announce match score results first. Then read this script to the audience TWICE.")).not.toBeInTheDocument();
		expect(dialog.getAllByRole("group").map((group) => group.getAttribute("aria-label"))).toEqual(["Blue Alliance", "Red Alliance"]);
		expect(within(dialog.getByRole("group", { name: "Red Alliance" })).getAllByRole("button").map((button) => button.textContent)).toEqual(["103", "102", "101"]);
		expect(within(dialog.getByRole("group", { name: "Blue Alliance" })).getAllByRole("button").map((button) => button.textContent)).toEqual(["201", "202", "203"]);
		await user.click(dialog.getByRole("button", { name: "102" }));
		await user.click(dialog.getByRole("button", { name: "Next" }));
		const rule = commonFouls.find((rule) => rule.code === "G211");
		const script = screen.getByText(`Team 102 is receiving ${wording} for G211 – ${rule.name}`);
		const instruction = screen.getByText("Announce match score results first. Then read this script to the audience TWICE.");
		expect(instruction.tagName).toBe("I");
		expect(instruction.closest(".modal-body")).toContainElement(script);
		expect(script.parentElement.parentElement).toHaveClass("text-center", "foulAnnouncementBody");
		expect(instruction.compareDocumentPosition(script) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
		expect(screen.getByText(`${label === "Yellow Card" ? "Yellow" : "Red"} card announcement`).closest(".modal-header")).toBeInTheDocument();
		expect(within(screen.getByRole("dialog")).queryByText(/Violation:/)).not.toBeInTheDocument();
		await user.click(screen.getByRole("button", { name: "Foul Details" }));
		expect(screen.getByText(`G211: ${rule.name}`)).toBeInTheDocument();
		expect(within(screen.getByRole("dialog")).getByText(/Violation:/)).toBeInTheDocument();
		expect(screen.queryByText("Announce match score results first. Then read this script to the audience TWICE.")).not.toBeInTheDocument();
		await user.click(screen.getByRole("button", { name: "Back" }));
		expect(screen.getByText(`Team 102 is receiving ${wording} for G211 – ${rule.name}`)).toBeInTheDocument();
		await user.click(screen.getByRole("button", { name: "Close Fouls" }));
		await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
		await user.click(screen.getByRole("button", { name: "Announce Card" }));
		expect(screen.getByText("Choose a card")).toBeInTheDocument();
	});

	it.each([
		["Playoff", "Yellow Card", "a Yellow card"],
		["Finals", "Second Yellow Card", "a second Yellow card, escalating to a Red card,"],
		["Playoff", "Red Card", "a Red card"],
	])("announces an alliance card in %s", async (tournamentLevel, label, wording) => {
		const user = userEvent.setup();
		renderFoulButtons({ matchDetails: { tournamentLevel, teams: [{ station: "Red1", teamNumber: 101 }] } });
		await user.click(screen.getByRole("button", { name: "Announce Card" }));
		await user.click(screen.getByRole("button", { name: label, exact: true }));
		await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "G211" }));
		const dialog = within(screen.getByRole("dialog"));
		expect(dialog.getByText("Choose one or more Alliances for G211")).toBeInTheDocument();
		expect(dialog.queryByRole("button", { name: "101" })).not.toBeInTheDocument();
		await user.click(dialog.getByRole("button", { name: "Red Alliance" }));
		await user.click(dialog.getByRole("button", { name: "Next" }));
		const rule = commonFouls.find((rule) => rule.code === "G211");
		expect(screen.getByText(`The Red Alliance is receiving ${wording} for G211 – ${rule.name}`)).toBeInTheDocument();
		expect(screen.getByText("Announce match score results first. Then read this script to the audience TWICE.")).toBeInTheDocument();
		expect(screen.getByText(`${label === "Yellow Card" ? "Yellow" : "Red"} card announcement`)).toBeInTheDocument();
		await user.click(screen.getByRole("button", { name: "Foul Details" }));
		expect(screen.getByText(`G211: ${rule.name}`)).toBeInTheDocument();
		await user.click(screen.getByRole("button", { name: "Back" }));
		expect(screen.getByText(`The Red Alliance is receiving ${wording} for G211 – ${rule.name}`)).toBeInTheDocument();
	});

	it("uses swapped FTC station order and FIRST Global team labels", async () => {
		const user = userEvent.setup();
		renderFoulButtons({
			ftcMode: firstGlobalMode,
			matchDetails: {
				tournamentLevel: "Qualification",
				teams: [{ station: "Red1", teamNumber: 1 }, { station: "Red2", teamNumber: 2 }, { station: "Blue1", teamNumber: 3 }],
			},
			displayOrder: ["Red2", "Blue1", "Red1", "Blue2", "Red3", "Blue3"],
			remapNumberToString: (number) => `Country ${number}`,
		});
		await user.click(screen.getByRole("button", { name: "Announce Card" }));
		await user.click(screen.getByRole("button", { name: "Yellow Card", exact: true }));
		await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "M01" }));
		const dialog = within(screen.getByRole("dialog"));
		expect(dialog.getAllByRole("group").map((group) => group.getAttribute("aria-label"))).toEqual(["Red Alliance", "Blue Alliance"]);
		expect(within(dialog.getByRole("group", { name: "Red Alliance" })).getAllByRole("button").map((button) => button.textContent)).toEqual(["Country 2", "Country 1"]);
		await user.click(dialog.getByRole("button", { name: "Country 2" }));
		await user.click(dialog.getByRole("button", { name: "Next" }));
		expect(screen.getByText(/Team Country 2 is receiving a Yellow card/)).toBeInTheDocument();
	});

	it("does not permit a recipient when match teams are unavailable, and supports cancellation", async () => {
		const user = userEvent.setup();
		renderFoulButtons();
		await user.click(screen.getByRole("button", { name: "Announce Card" }));
		await user.click(screen.getByRole("button", { name: "Yellow Card", exact: true }));
		await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "G211" }));
		expect(screen.getByRole("alert")).toHaveTextContent("No teams are available for this match.");
		await user.click(screen.getByRole("button", { name: "Cancel" }));
		await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
	});

	it("renders one button per cardable foul in FRC mode and includes the Lookup Foul button", () => {
		renderFoulButtons({ ftcMode: frcMode });

		const cardableCodes = commonFouls.filter(
			(f) => f.card === "red" || f.card === "yellow",
		);
		for (const foul of cardableCodes) {
			expect(screen.getByText(foul.code)).toBeInTheDocument();
		}
		expect(
			screen.getByRole("button", { name: /Lookup Foul/i }),
		).toBeInTheDocument();
	});

	it("renders FTC fouls (not FRC fouls) when ftcMode is FTC and includes the Lookup Foul button", () => {
		renderFoulButtons({ ftcMode: ftcOnlineMode });

		const ftcCode = commonFoulsFTC[0].code;
		expect(screen.getByText(ftcCode)).toBeInTheDocument();

		const frcOnlyCode = commonFouls.find(
			(f) => !commonFoulsFTC.some((ftc) => ftc.code === f.code),
		)?.code;
		if (frcOnlyCode) {
			expect(screen.queryByText(frcOnlyCode)).not.toBeInTheDocument();
		}
		expect(
			screen.getByRole("button", { name: /Lookup Foul/i }),
		).toBeInTheDocument();
	});

	it("renders FIRST Global fouls and hides the Lookup Foul button in FIRST Global mode", () => {
		renderFoulButtons({ ftcMode: firstGlobalMode });

		for (const foul of commonFoulsFirstGlobal) {
			expect(screen.getByText(foul.code)).toBeInTheDocument();
		}
		expect(
			screen.queryByRole("button", { name: /Lookup Foul/i }),
		).not.toBeInTheDocument();
	});

	it("does not render any FRC- or FTC-only foul codes in FIRST Global mode", () => {
		renderFoulButtons({ ftcMode: firstGlobalMode });

		const overlappingFrcCode = commonFouls.find(
			(f) => !commonFoulsFirstGlobal.some((fg) => fg.code === f.code),
		)?.code;
		expect(screen.queryByText(overlappingFrcCode)).not.toBeInTheDocument();
	});

	it("opens FIRST Global foul details from the card announcement", async () => {
		const user = userEvent.setup();
		renderFoulButtons({ ftcMode: firstGlobalMode, matchDetails: {
			tournamentLevel: "Qualification", teams: [{ station: "Red1", teamNumber: 101 }],
		} });

		const foul = commonFoulsFirstGlobal.find((f) => f.code === "G13");
		await user.click(screen.getByRole("button", { name: foul.code }));
		await user.click(screen.getByRole("button", { name: "101" }));
		await user.click(screen.getByRole("button", { name: "Next" }));
		await user.click(screen.getByRole("button", { name: "Foul Details" }));

		expect(screen.getByText(`${foul.code}: ${foul.name}`)).toBeInTheDocument();
		expect(screen.getByText(/RED CARD/)).toBeInTheDocument();
	});
});

describe("commonFoulsFirstGlobal data", () => {
	it("only contains fouls that carry a Yellow Card, Red Card, or Disqualification", () => {
		for (const foul of commonFoulsFirstGlobal) {
			expect(["yellow", "red", "dq"]).toContain(foul.card);
		}
	});

	it("never awards an automatic ranking point (FIRST Global has no RP fouls)", () => {
		for (const foul of commonFoulsFirstGlobal) {
			expect(foul.rp).toBe(false);
		}
	});

	it("has a unique code for every entry", () => {
		const codes = commonFoulsFirstGlobal.map((f) => f.code);
		expect(new Set(codes).size).toBe(codes.length);
	});

	it("has required fields populated for every entry", () => {
		for (const foul of commonFoulsFirstGlobal) {
			expect(foul.year).toBeTypeOf("number");
			expect(foul.code).toBeTypeOf("string");
			expect(foul.name).toBeTruthy();
			expect(foul.text).toBeTruthy();
			expect(foul.violation).toBeTruthy();
		}
	});
});
