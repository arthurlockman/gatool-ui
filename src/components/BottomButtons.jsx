import { Row, Col, Button } from "react-bootstrap";
import FoulButtons from "./FoulButtons";
import MatchAnnouncements from "./MatchAnnouncements";
import HighScoresSummary from "./HighScoresSummary";
import { CaretLeftFill, CaretRightFill } from "react-bootstrap-icons";
import PlayoffDetails from "../components/PlayoffDetails";
import { useSettings } from "../contexts/SettingsContext";
import { useEventData } from "contexts/EventDataContext";
import { getPlayByPlayDisplayOrder } from "../utils/playByPlayDisplayOrder";


function BottomButtons({
  previousMatch,
  nextMatch,
  currentMatch,
  matchDetails,
  playoffSchedule,
  eventHighScores,
  alliances,
  selectedEvent,
  adHocMode,
  ftcMode,
  worldStats,
  ftcRegionHighScores,
  ftcLeagueHighScores,
  frcDistrictHighScores,
  selectedYear,
  eventNamesCY,
  districts,
  ftcLeagues,
}) {
  const { showWorldAndStatsOnAnnouncePlayByPlay, highScoreMode, nonStandardPlayoffs, swapScreen } = useSettings();
  const { firstGlobalMode, remapNumberToString, offlinePlayoffSchedule } = useEventData();
  function formatAllianceMembers(raw) {
    if (!firstGlobalMode || !raw) return raw;
    return String(raw).replace(/\d+/g, (num) => remapNumberToString(Number(num)));
  }
    var matches = offlinePlayoffSchedule?.schedule || playoffSchedule?.schedule;
    var eventHighScore = eventHighScores?.highscores?.overallqual;
    if (!highScoreMode) {
        if (matchDetails?.tournamentLevel?.toLowerCase() === "playoff" || matchDetails?.tournamentLevel?.toLowerCase() === "finals") {
            eventHighScore = eventHighScores?.highscores?.overallplayoff;
        }
    } else
        if (eventHighScores?.highscores?.overallqual?.score < eventHighScores?.highscores?.overallplayoff?.score) {
            eventHighScore = eventHighScores?.highscores?.overallplayoff;
        }
    const hasEventHighScore = Number(eventHighScore?.score) > 0;
    const isDaVinci = selectedEvent?.value?.code === "FTCCMP1";
    const isPlayoff = matchDetails?.tournamentLevel?.toLowerCase() === "playoff" || matchDetails?.tournamentLevel?.toLowerCase() === "finals";
    const showPlayoffDetails = !nonStandardPlayoffs && isPlayoff &&
      (!isDaVinci || matchDetails?.series >= 16);

    return (
      <>
        <Row style={{ paddingTop: "10px" }}>
          <Col xs={"2"} lg={"3"}>
            {!adHocMode && (
              <Button
                size="lg"
                variant="outline-success"
                className={"gatool-button buttonNoWrap"}
                onClick={previousMatch}
              >
                <span className={"d-none d-lg-block"}>
                  <CaretLeftFill /> Previous Match
                </span>
                <span className={"d-block d-lg-none"}>
                  <CaretLeftFill /> <CaretLeftFill />
                </span>
              </Button>
            )}
          </Col>
          {showPlayoffDetails && (
              <Col
                xs={hasEventHighScore ? "5" : "8"}
                lg={hasEventHighScore ? "4" : "6"}
                className={"playoffDetails"}
              >
                <PlayoffDetails
                  matchDetails={matchDetails}
                  alliances={alliances}
                  matches={matches}
                  ftcMode={ftcMode}
                  isDaVinci={isDaVinci}
                />
              </Col>
            )}

          {hasEventHighScore && (
            <Col
              xs={showPlayoffDetails ? "3" : "8"}
              lg={showPlayoffDetails ? "2" : "6"}
            >
              <div className="border rounded p-2 h-100 gatool-highscores-summary-panel gatool-highscores-summary--event">
                <p className="mb-0">
                  <b>
                    {highScoreMode
                      ? "Event"
                      : matchDetails?.tournamentLevel?.toLowerCase() ===
                          "playoff"
                        ? "Playoffs"
                        : "Quals"}{" "}
                    High Score: {eventHighScore?.score}
                    <br />
                    in {eventHighScore?.matchName}
                    <br />({formatAllianceMembers(eventHighScore?.allianceMembers)})
                  </b>
                </p>
              </div>
            </Col>
          )}

          {!showPlayoffDetails && !hasEventHighScore && (
              <Col xs={"8"} lg={"6"}>
                <h4 className="gatool-awaiting-inline">
                  {currentMatch === 1
                    ? "Awaiting results from first match"
                    : matchDetails?.description}
                </h4>
              </Col>
            )}

          <Col xs={"2"} lg={"3"}>
            {!adHocMode && (
              <Button
                size="lg"
                variant="outline-success"
                className={"gatool-button buttonNoWrap"}
                onClick={nextMatch}
              >
                <span className={"d-none d-lg-block"}>
                  Next Match <CaretRightFill />
                </span>
                <span className={"d-block d-lg-none"}>
                  <CaretRightFill /> <CaretRightFill />
                </span>
              </Button>
            )}
          </Col>
        </Row>
        <Row>
          <FoulButtons
            key={`${selectedEvent?.value?.code}-${currentMatch}-${matchDetails?.tournamentLevel}-${ftcMode?.value}`}
            currentYear={selectedEvent?.year}
            ftcMode={ftcMode}
            matchDetails={matchDetails}
            displayOrder={getPlayByPlayDisplayOrder(ftcMode, swapScreen)}
            remapNumberToString={remapNumberToString}
            renderAnnouncementActions={(announcePenalty) => (
              <Col xs={12}>
                {(!ftcMode || ["FTCOnline", "FTCLocal"].includes(ftcMode.value)) && (
                  <MatchAnnouncements onAnnouncePenalty={announcePenalty} />
                )}
                {showWorldAndStatsOnAnnouncePlayByPlay !== false && (
                  <>
                    <Row className="mt-3">
                      <Col />
                    </Row>
                    <HighScoresSummary
                      worldStats={worldStats}
                      ftcRegionHighScores={ftcRegionHighScores}
                      ftcLeagueHighScores={ftcLeagueHighScores}
                      frcDistrictHighScores={frcDistrictHighScores}
                      selectedEvent={selectedEvent}
                      selectedYear={selectedYear}
                      eventNamesCY={eventNamesCY}
                      districts={districts}
                      ftcLeagues={ftcLeagues}
                    />
                  </>
                )}
              </Col>
            )}
          />
        </Row>
        <Row>
           <br />
          <br />
          <br />
        </Row>
      </>
    );
}

export default BottomButtons;