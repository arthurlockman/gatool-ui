import { Alert, Container } from "react-bootstrap";
import _ from "lodash";
import { rankHighlight } from "../components/HelperFunctions";
import PlayByPlay from "../components/PlayByPlay";
import BottomButtons from "../components/BottomButtons";
import TopButtons from "../components/TopButtons";
import { useHotkeys } from "react-hotkeys-hook";
import { useSwipeable } from "react-swipeable";
import NotificationBanner from "components/NotificationBanner";
import EventNotificationBanner from "components/EventNotificationBanner";
import moment from "moment";
import useScrollPosition from "../hooks/useScrollPosition";
import { useScrollToTop } from "../contextProviders/ScrollContainerContext";
import { useEffect, useMemo, useRef } from "react";
import { getAllianceLookupEntry } from "../utils/allianceLookup";
import { matchHasPostedResult } from "../utils/playoffReserveEdits";
import { applyPlayoffStationOrderToMatch } from "../utils/playoffStationOrderEdits";
import { getPlayByPlayDisplayOrder } from "../utils/playByPlayDisplayOrder";
import { rankThreshold } from "../utils/rankThreshold";
import { useSettings } from "../contexts/SettingsContext";
import { useEventData } from "contexts/EventDataContext";
import { useEventActions } from "contexts/EventActionsContext";

function PlayByPlayPage({
  worldStats,
  ftcRegionHighScores,
  ftcLeagueHighScores,
  frcDistrictHighScores,
  districts,
  ftcLeagues,
  eventNamesCY,
  setAlliances,
  eventHighScores,
  backupTeam,
  setBackupTeam,
  upsertPlayoffReserveOverlay,
  removePlayoffReserveOverlay,
  playoffReserveEdits,
  playoffStationOrderEdits,
  upsertPlayoffStationOrderOverlay,
  removePlayoffStationOrderOverlay,
  adHocMatch,
  setAdHocMatch,
  adHocMode,
  adHocRedAlliance,
  setAdHocRedAlliance,
  adHocBlueAlliance,
  setAdHocBlueAlliance,
  qualsLength,
  playoffOnly,
  eventMessage,
  eventBell,
  setEventBell,
  allianceSelectionArrays,
}) {
  const { selectedEvent, selectedYear, eventLabel, ftcMode, firstGlobalMode, teamList, qualSchedule, qualScheduleAllFields, playoffSchedule, practiceSchedule, offlinePlayoffSchedule, rankings, districtRankings, alliances, allianceCount, communityUpdates, currentMatch, remapNumberToString, remapStringToNumber, EPA, regionalEventDetail } = useEventData();
  const { nextMatch, previousMatch, setMatchFromMenu, getSchedule, getRegionalEventDetail } = useEventActions();
  const { swapScreen, hidePracticeSchedule, teamReduction, showInspection, usePullDownToUpdate, useSwipe, useScrollMemory, useFourTeamAlliances } = useSettings();
  // Remember scroll position for Play by play page
  useScrollPosition('playbyplay', true, false, useScrollMemory);
  const scrollToTop = useScrollToTop();

  const isRegionalEvent = !ftcMode && !selectedEvent?.value?.districtCode;
  const regionalDetailForSeason = regionalEventDetail?.season === selectedYear?.value ? regionalEventDetail : null;
  useEffect(() => {
    if (isRegionalEvent && selectedEvent?.value?.code && !selectedEvent?.value?.code.includes("OFFLINE") && !regionalDetailForSeason && getRegionalEventDetail) {
      getRegionalEventDetail();
    }
  }, [isRegionalEvent, selectedEvent?.value?.code, regionalDetailForSeason, getRegionalEventDetail]);

  // Reset scroll position when navigating to a different match
  // Reset both Announce and Play By Play scroll positions when match changes
  const previousMatchRef = useRef(currentMatch);
  useEffect(() => {
    if (previousMatchRef.current !== currentMatch && previousMatchRef.current !== undefined) {
      scrollToTop();
      // Clear saved scroll position for both Announce and Play By Play when match changes
      sessionStorage.removeItem('scrollPosition_announce');
      sessionStorage.removeItem('scrollPosition_playbyplay');
    }
    previousMatchRef.current = currentMatch;
  }, [currentMatch, scrollToTop]);

  const matchesToNotify = _.toInteger(
    (teamList?.teams?.length - teamReduction) / 6
  );
  const notification =
    currentMatch >= qualsLength - matchesToNotify &&
      currentMatch <= qualsLength &&
      showInspection
      ? {
        expiry: moment().add(1, "hour"),
        onTime: moment(),
        message:
          "Please remind teams to have their robots reinspected before Playoffs and to send their team rep(s) for Alliance Selection.",
      }
      : {};

  var displayOrder = getPlayByPlayDisplayOrder(ftcMode, swapScreen);

  const teamListLookup = useMemo(() => {
    const map = {};
    teamList?.teams?.forEach(t => { map[t.teamNumber] = t; });
    return map;
  }, [teamList?.teams]);

  const rankingsLookup = useMemo(() => {
    const map = {};
    rankings?.ranks?.forEach(r => { map[r.teamNumber] = r; });
    return map;
  }, [rankings?.ranks]);

  const epaLookup = useMemo(() => {
    const map = {};
    EPA?.forEach(e => { map[e.teamNumber] = e; });
    return map;
  }, [EPA]);

  const communityUpdatesLookup = useMemo(() => {
    const map = {};
    communityUpdates?.forEach(u => { map[u.teamNumber] = u; });
    return map;
  }, [communityUpdates]);

  function getAdHocAllianceInfo(teamNumber) {
    if (!teamNumber || !allianceSelectionArrays?.alliances) return null;
    for (const a of allianceSelectionArrays.alliances) {
      if (a.captain?.teamNumber === teamNumber) return { alliance: a.name, role: "Captain" };
      if (a.round1?.teamNumber === teamNumber) return { alliance: a.name, role: "Round 1 Selection" };
      if (a.round2?.teamNumber === teamNumber) return { alliance: a.name, role: "Round 2 Selection" };
      if (a.round3?.teamNumber === teamNumber) return { alliance: a.name, role: "Round 3 Selection" };
    }
    return null;
  }

  function updateTeamDetails(station, matchDetails) {
    var team = {};
    var alliance = station.slice(0, station.length - 1);
    var allianceNumber =
      matchDetails?.teams[
        _.findIndex(matchDetails?.teams, { station: `${alliance}1` })
      ]?.alliance;
    // FIRST Global: only show alliance info during playoffs
    const suppressAlliance = firstGlobalMode && !inPlayoffs;
    if (station.slice(-1) !== "4" || adHocMode) {
      team =
        matchDetails?.teams[
        _.findIndex(matchDetails?.teams, { station: station })
        ];

      // Reverse-map the team number to get the actual team number for lookups
      // For FG, rankings are keyed by numeric teamNumber, not the remapped country code
      const lookupTeamNumber = remapNumberToString(team?.teamNumber);
      const rankingsKey = firstGlobalMode ? team?.teamNumber : lookupTeamNumber;

      team = _.merge(
        team,
        teamListLookup[team?.teamNumber],
        rankings?.ranks?.length > 0 ? rankingsLookup[rankingsKey] : null,
        EPA?.length > 0 ? epaLookup[team?.teamNumber] : null,
        communityUpdates?.length > 0 ? communityUpdatesLookup[team?.teamNumber] : null
      );

      // FIRST Global: hide rank during playoffs/finals
      if (firstGlobalMode && inPlayoffs) {
        team.rank = null;
      }
      team.rankStyle = rankHighlight(team?.rank, allianceCount || { count: 8 });
      const pbpAllianceEntry = getAllianceLookupEntry(
        alliances?.Lookup,
        team?.teamNumber,
        remapNumberToString
      );
      team.alliance = suppressAlliance ? null : (pbpAllianceEntry?.alliance ?? null);
      team.allianceRole = suppressAlliance ? null : (pbpAllianceEntry?.role ?? null);
      if (adHocMode && !team.alliance) {
        const adHocInfo = getAdHocAllianceInfo(team?.teamNumber);
        if (adHocInfo) {
          team.alliance = adHocInfo.alliance;
          team.allianceRole = adHocInfo.role;
        }
      }

      var teamDistrictRanks =
        _.filter(districtRankings?.districtRanks, {
          teamNumber: team?.teamNumber,
        })[0] || null;
      team.districtRanking = teamDistrictRanks?.rank;
      team.qualifiedDistrictCmp = teamDistrictRanks?.qualifiedDistrictCmp;
      team.qualifiedFirstCmp = teamDistrictRanks?.qualifiedFirstCmp;
      // Regional event: set World Champs qualification from regional advancement (main teams Red1–Red3, Blue1–Blue3)
      if (
        !ftcMode &&
        !selectedEvent?.value?.districtCode &&
        selectedEvent?.value?.code &&
        !selectedEvent?.value?.code.includes("OFFLINE") &&
        regionalEventDetail?.teams?.length > 0 &&
        (regionalEventDetail?.season == null || regionalEventDetail?.season === selectedYear?.value || String(regionalEventDetail?.season) === String(selectedYear?.value))
      ) {
        const lookupNumber = remapStringToNumber ? remapStringToNumber(team?.teamNumber) : team?.teamNumber;
        const num = lookupNumber != null ? Number(lookupNumber) : NaN;
        const regionalAdvancement = _.find(regionalEventDetail.teams, (t) =>
          Number(t.teamNumber) === num || String(t.teamNumber) === String(lookupNumber)
        );
        if (regionalAdvancement) {
          team.qualifiedFirstCmp = Boolean(regionalAdvancement.qualifiedFirstCmp);
        }
      }
    }

    if (station.slice(-1) === "4" && !adHocMode) {
      if (inPlayoffs) {
        var playoffTeams = matchDetails?.teams.map((team) => {
          return { teamNumber: team?.teamNumber, alliance: team.alliance };
        });
        var allianceTeams = _.filter(playoffTeams, {
          alliance: allianceNumber,
        }).map((o) => {
          return o.teamNumber;
        });
        //var allianceMembers = _.filter(alliances?.alliances, { "number": Number(allianceNumber?.slice(-1)) })[0];
        var allianceMembers = allianceNumber
          ? _.filter(alliances?.alliances, { name: allianceNumber })[0]
          : [];
        var allianceArray = [];
        allianceArray.push(allianceMembers?.captain);
        allianceArray.push(allianceMembers?.round1);
        allianceArray.push(allianceMembers?.round2);
        if (allianceMembers?.round3) {
          allianceArray.push(allianceMembers?.round3);
        }
        if (allianceMembers?.backup) {
          allianceArray.push(allianceMembers?.backup);
        }

        var remainingTeam = _.difference(allianceArray.filter(Boolean), allianceTeams);
        if (remainingTeam.length > 0) {
          // Reverse-map the team number to get the actual team number for lookups
          const lookupRemainingTeam = remainingTeam[0];

          team = _.merge(
            team,
            teamListLookup[remapStringToNumber(lookupRemainingTeam)],
            rankingsLookup[lookupRemainingTeam],
            communityUpdatesLookup[remapStringToNumber(lookupRemainingTeam)]
          );

          team.rankStyle = rankHighlight(
            team?.rank,
            allianceCount || { count: 8 }
          );
          const pbpRemEntry = getAllianceLookupEntry(
            alliances?.Lookup,
            lookupRemainingTeam,
            remapNumberToString
          );
          team.alliance = suppressAlliance ? null : (pbpRemEntry?.alliance ?? null);
          team.allianceRole = suppressAlliance ? null : (pbpRemEntry?.role ?? null);

          if (selectedEvent?.value?.districtCode) {
            teamDistrictRanks =
              _.filter(districtRankings?.districtRanks, {
                teamNumber: remapStringToNumber(lookupRemainingTeam),
              })[0] || null;
            team.districtRanking = teamDistrictRanks?.rank;
            team.qualifiedDistrictCmp = teamDistrictRanks?.qualifiedDistrictCmp;
            team.qualifiedFirstCmp = teamDistrictRanks?.qualifiedFirstCmp;
          } else if (
            !ftcMode &&
            selectedEvent?.value?.code &&
            !selectedEvent?.value?.code.includes("OFFLINE") &&
            regionalEventDetail?.teams?.length > 0 &&
            (regionalEventDetail?.season == null || regionalEventDetail?.season === selectedYear?.value || String(regionalEventDetail?.season) === String(selectedYear?.value))
          ) {
            const lookupNumber = remapStringToNumber ? remapStringToNumber(lookupRemainingTeam) : lookupRemainingTeam;
            const num = lookupNumber != null ? Number(lookupNumber) : NaN;
            const regionalAdvancement = _.find(regionalEventDetail.teams, (t) =>
              Number(t.teamNumber) === num || String(t.teamNumber) === String(lookupNumber)
            );
            if (regionalAdvancement) {
              team.qualifiedFirstCmp = Boolean(regionalAdvancement.qualifiedFirstCmp);
            }
          }
        }
      }
    }

    return team;
  }

  var schedule = [];
  if (
    (practiceSchedule?.schedule?.schedule?.length > 0 ||
      practiceSchedule?.schedule?.length > 0) &&
    (qualSchedule?.schedule?.length === 0 ||
      qualSchedule?.schedule?.schedule?.length === 0)
  ) {
    schedule =
      practiceSchedule?.schedule?.schedule || practiceSchedule?.schedule;
  }
  if (
    (practiceSchedule?.schedule?.schedule?.length > 0 ||
      practiceSchedule?.schedule?.length > 0) &&
    (qualSchedule?.schedule?.length > 0 ||
      qualSchedule?.schedule?.schedule?.length > 0)
  ) {
    var firstMatch =
      typeof qualSchedule.schedule?.schedule !== "undefined"
        ? qualSchedule.schedule?.schedule[0]
        : qualSchedule?.schedule[0];
    if (
      moment().isBefore(moment(firstMatch.startTime).subtract(20, "minutes")) &&
      !hidePracticeSchedule
    ) {
      schedule =
        practiceSchedule?.schedule?.schedule || practiceSchedule?.schedule;
    }
  }
  if (offlinePlayoffSchedule?.schedule.length > 0) {
    schedule = _.concat(schedule, offlinePlayoffSchedule?.schedule);
  }

  // FIRST Global with fieldset filter: use all-fields qual schedule so playoff match positions
  // are based on the total qual count (not filtered count), keeping currentMatch consistent.
  const allFieldsQuals = firstGlobalMode && qualScheduleAllFields?.schedule?.schedule;
  if (allFieldsQuals?.length > 0) {
    schedule = _.concat(schedule, allFieldsQuals);
  } else if (qualSchedule?.schedule?.schedule?.length > 0) {
    schedule = _.concat(schedule, qualSchedule?.schedule?.schedule);
  } else if (qualSchedule?.schedule?.length > 0) {
    schedule = _.concat(schedule, qualSchedule?.schedule);
  }

  if (playoffSchedule?.schedule?.length > 0) {
    schedule = _.concat(schedule, playoffSchedule?.schedule);
  }

  // FIRST Global: team high scores must use all fields, not just the selected fieldset
  const scheduleForHighScores = firstGlobalMode && qualScheduleAllFields
    ? [
        ...(qualScheduleAllFields.schedule?.schedule ?? qualScheduleAllFields.schedule ?? []),
        ...(playoffSchedule?.schedule ?? []),
      ]
    : schedule;

  var scores = [];
  _.forEach(scheduleForHighScores, (match) => {
    _.forEach(match?.teams, (team) => {
      var row = {};
      row.teamNumber = team.teamNumber;
      row.alliance = team.station.substring(0, team.station.length - 1);
      row.score = match[`score${row.alliance}Final`];
      row.level = match.level;
      row.description = match.description;
      row.alliancePartners = _.filter(match?.teams, function (o) {
        return o.station.substring(0, team.station.length - 1) === row.alliance;
      }).map((q) => {
        return q.teamNumber;
      });
      scores.push(row);
    });
  });

  teamList?.teams.forEach((team, index) => {
    teamList.teams[index].highScore = _.orderBy(
      _.filter(_.filter(scores, "score"), { teamNumber: team?.teamNumber }),
      ["score"],
      ["desc"]
    )[0];
  });

  var matchDetails = !adHocMode
    ? schedule[currentMatch - 1]
    : {
      description: "Practice Match",
      startTime: null,
      matchNumber: 1,
      field: "Primary",
      tournamentLevel: "Practice",
      teams: adHocMatch.map((t) => ({
        teamNumber: t.teamNumber || null,
        station: t.station,
        surrogate: false,
        dq: false,
      })),
      isReplay: false,
      matchVideoLink: null,
      scoreRedFinal: null,
      scoreRedFoul: null,
      scoreRedAuto: null,
      scoreBlueFinal: null,
      scoreBlueFoul: null,
      scoreBlueAuto: null,
      autoStartTime: null,
      actualStartTime: null,
      postResultTime: null,
      winner: {
        winner: null,
        tieWinner: null,
        level: null,
      },
    };

  var inPlayoffs = matchDetails?.tournamentLevel
    ? (matchDetails?.tournamentLevel.toLowerCase() === "playoff" || matchDetails?.tournamentLevel.toLowerCase() === "finals")
    : false;

  matchDetails = applyPlayoffStationOrderToMatch(
    matchDetails,
    selectedEvent?.value?.code,
    playoffStationOrderEdits,
    ftcMode
  );
  /** Raw match (before station-order overlay) — used by TopButtons reserve dialog so it
   *  works from schedule station assignments, not visual reorder. */
  const rawMatchDetailsForReserve = schedule[currentMatch - 1] ?? null;

  const fieldset = selectedEvent?.value?.fieldset;
  const hasFieldsetFilter = firstGlobalMode && fieldset && selectedEvent?.value?.fieldsetIndex !== -1;
  const totalQualsCount = allFieldsQuals?.length ?? qualSchedule?.schedule?.schedule?.length ?? qualSchedule?.schedule?.length;
  const matchMenu = schedule.map((match, index) => {
    var tag = `${match?.description} of ${totalQualsCount}`;
    if (
      (match?.tournamentLevel &&
        match?.tournamentLevel?.toLowerCase() === "playoff" ||
        match?.tournamentLevel?.toLowerCase() === "finals") ||
      (match?.tournamentLevel &&
        match?.tournamentLevel?.toLowerCase() === "practice")
    ) {
      tag = match?.description;
    }
    // FIRST Global: append field number to match description (only when not filtering — filtered view shows only the relevant field)
    if (match?.fieldNumber != null && !hasFieldsetFilter) {
      tag += ` (Field ${match.fieldNumber})`;
    }
    return {
      value: index + 1,
      label: tag,
      matchCompleted: matchHasPostedResult(match),
    };
  }).filter((entry) => {
    // When FIRST Global fieldset filter is active, hide qual matches from other fields
    if (!hasFieldsetFilter) return true;
    const match = schedule[entry.value - 1];
    const isPlayoff = match?.tournamentLevel?.toLowerCase() === "playoff" ||
      match?.tournamentLevel?.toLowerCase() === "finals";
    if (isPlayoff) return true;
    return !match?.fieldNumber || fieldset.includes(match.fieldNumber);
  });

  var teamDetails = [];
  const qualificationMatches = firstGlobalMode
    ? (qualScheduleAllFields?.schedule?.schedule ?? qualScheduleAllFields?.schedule ??
      qualSchedule?.schedule?.schedule ?? qualSchedule?.schedule ?? [])
    : (qualSchedule?.schedule?.schedule ?? qualSchedule?.schedule ?? []);
  const qualificationIndex = qualificationMatches.indexOf(rawMatchDetailsForReserve);
  const showRankThreshold = !adHocMode &&
    matchDetails?.tournamentLevel?.toLowerCase() === "qualification" &&
    qualificationIndex >= 0 &&
    qualificationIndex >= Math.floor(qualificationMatches.length * 2 / 3);
  const unsupportedRankEvent = selectedEvent?.value?.code?.includes("OFFLINE") ||
    (ftcMode && !firstGlobalMode && !!selectedEvent?.value?.leagueCode);
  if (teamList && matchDetails && communityUpdates) {
    //fill in the team details
    displayOrder.forEach((station) => {
      const team = updateTeamDetails(station, matchDetails);
      const threshold = showRankThreshold ? rankThreshold({
        team,
        match: matchDetails,
        year: selectedYear?.value,
        ftcMode,
        firstGlobalMode,
        dataSource: qualSchedule?.dataSource,
        unsupportedEvent: unsupportedRankEvent,
        qualMatches: qualificationMatches,
      }) : null;
      teamDetails[station] = {
        ...team,
        showRankThreshold,
        rankThreshold: threshold,
      };
    });
  }

  if (practiceSchedule?.schedule.length > 0) {
    if (!adHocMatch) setAdHocMatch(matchDetails?.teams);
  }

  // eslint-disable-next-line react-hooks/rules-of-hooks
  const swipeHandlers = useSwipeable({
    onSwipedLeft: () => {
      if (useSwipe) nextMatch();
    },
    onSwipedRight: () => {
      if (useSwipe) previousMatch();
    },
    onSwipedDown: () => {
      if (usePullDownToUpdate) {
        if (useSwipe) getSchedule();
      }
    },
    preventScrollOnSwipe: useSwipe,
  });

  useHotkeys("right", () => nextMatch(), { scopes: "matchNavigation" });
  useHotkeys("left", () => previousMatch(), { scopes: "matchNavigation" });

  return (
    <Container fluid>
      {!selectedEvent && (
        <div>
          <Alert variant="warning" className="gatool-awaiting-message">
            You need to select an event before you can see anything here.
          </Alert>
        </div>
      )}
      {selectedEvent && (!teamList || teamList?.teams.length === 0) && (
        <div>
          <Alert variant="warning" className="gatool-awaiting-message">
            <div>
              <img src="loadingIcon.gif" alt="Loading data..." />
            </div>
            Awaiting team data for {eventLabel}
          </Alert>
        </div>
      )}
      {selectedEvent &&
        teamList &&
        (!schedule || schedule?.length === 0) &&
        !adHocMode && (
          <div>
            <Alert variant="warning" className="gatool-awaiting-message">
              <div>
                <img src="loadingIcon.gif" alt="Loading data..." />
              </div>
              Awaiting schedule data for {eventLabel}
            </Alert>
          </div>
        )}
      {selectedEvent &&
        teamList?.teams.length > 0 &&
        (schedule?.length > 0 ||
          practiceSchedule?.schedule.length > 0 ||
          adHocMode) && (
          <Container fluid {...swipeHandlers}>
            <TopButtons
              previousMatch={previousMatch}
              nextMatch={nextMatch}
              currentMatch={currentMatch}
              matchMenu={matchMenu}
              setMatchFromMenu={setMatchFromMenu}
              selectedEvent={selectedEvent}
              matchDetails={matchDetails}
              rawMatchDetailsForReserve={rawMatchDetailsForReserve}
              inPlayoffs={inPlayoffs}
              alliances={alliances}
              setAlliances={setAlliances}
              rankings={rankings}
              backupTeam={backupTeam}
              setBackupTeam={setBackupTeam}
              upsertPlayoffReserveOverlay={upsertPlayoffReserveOverlay}
              removePlayoffReserveOverlay={removePlayoffReserveOverlay}
              playoffReserveEdits={playoffReserveEdits}
              playoffStationOrderEdits={playoffStationOrderEdits}
              upsertPlayoffStationOrderOverlay={upsertPlayoffStationOrderOverlay}
              removePlayoffStationOrderOverlay={removePlayoffStationOrderOverlay}
              teamList={teamList}
              adHocMatch={adHocMatch}
              setAdHocMatch={setAdHocMatch}
              adHocMode={adHocMode}
              adHocRedAlliance={adHocRedAlliance}
              setAdHocRedAlliance={setAdHocRedAlliance}
              adHocBlueAlliance={adHocBlueAlliance}
              setAdHocBlueAlliance={setAdHocBlueAlliance}
              playoffOnly={playoffOnly}
              eventLabel={eventLabel}
              ftcMode={ftcMode}
              remapNumberToString={remapNumberToString}
              remapStringToNumber={remapStringToNumber}
              allianceSelectionArrays={allianceSelectionArrays}
            />
            <NotificationBanner
              notification={notification}
            ></NotificationBanner>
            <EventNotificationBanner
              notifications={eventMessage}
              eventBell={eventBell}
              setEventBell={setEventBell}
            ></EventNotificationBanner>
            {!matchDetails?.description?.includes("Bye Match") && (
              <table className={"playByPlayTable"}>
                <tbody>
                  <tr className={"gatool-playbyplay"}>
                    <PlayByPlay
                      station={displayOrder[0]}
                      team={teamDetails[displayOrder[0]]}
                      inPlayoffs={inPlayoffs}
                      key={displayOrder[0]}
                      selectedEvent={selectedEvent}
                      adHocMode={adHocMode}
                      playoffOnly={playoffOnly}
                      ftcMode={ftcMode}
                      firstGlobalMode={firstGlobalMode}
                      remapNumberToString={remapNumberToString}
                    />
                    <PlayByPlay
                      station={displayOrder[1]}
                      team={teamDetails[displayOrder[1]]}
                      inPlayoffs={inPlayoffs}
                      key={displayOrder[1]}
                      selectedEvent={selectedEvent}
                      adHocMode={adHocMode}
                      playoffOnly={playoffOnly}
                      ftcMode={ftcMode}
                      firstGlobalMode={firstGlobalMode}
                      remapNumberToString={remapNumberToString}
                    />
                  </tr>
                  <tr className={"gatool-playbyplay"}>
                    <PlayByPlay
                      station={displayOrder[2]}
                      team={teamDetails[displayOrder[2]]}
                      inPlayoffs={inPlayoffs}
                      key={displayOrder[2]}
                      selectedEvent={selectedEvent}
                      adHocMode={adHocMode}
                      playoffOnly={playoffOnly}
                      ftcMode={ftcMode}
                      firstGlobalMode={firstGlobalMode}
                      remapNumberToString={remapNumberToString}
                    />
                    <PlayByPlay
                      station={displayOrder[3]}
                      team={teamDetails[displayOrder[3]]}
                      inPlayoffs={inPlayoffs}
                      key={displayOrder[3]}
                      selectedEvent={selectedEvent}
                      adHocMode={adHocMode}
                      playoffOnly={playoffOnly}
                      ftcMode={ftcMode}
                      firstGlobalMode={firstGlobalMode}
                      remapNumberToString={remapNumberToString}
                    />
                  </tr>
                  {(!ftcMode || firstGlobalMode || (inPlayoffs && ftcMode && (selectedEvent?.value?.champLevel === "CHAMPS" || selectedEvent?.value?.champLevel === "CMPDIV" || selectedEvent?.value?.champLevel === "CMPSUB")) || (inPlayoffs && ftcMode && useFourTeamAlliances) || (adHocMode && ftcMode)) && (
                    <tr className={"gatool-playbyplay"}>
                      <PlayByPlay
                        station={displayOrder[4]}
                        team={teamDetails[displayOrder[4]]}
                        inPlayoffs={inPlayoffs}
                        key={displayOrder[4]}
                        selectedEvent={selectedEvent}
                        adHocMode={adHocMode}
                        playoffOnly={playoffOnly}
                        ftcMode={ftcMode}
                        firstGlobalMode={firstGlobalMode}
                        remapNumberToString={remapNumberToString}
                      />
                      <PlayByPlay
                        station={displayOrder[5]}
                        team={teamDetails[displayOrder[5]]}
                        inPlayoffs={inPlayoffs}
                        key={displayOrder[5]}
                        selectedEvent={selectedEvent}
                        adHocMode={adHocMode}
                        playoffOnly={playoffOnly}
                        ftcMode={ftcMode}
                        firstGlobalMode={firstGlobalMode}
                        remapNumberToString={remapNumberToString}
                      />
                    </tr>
                  )}
                  {((inPlayoffs && (!ftcMode || firstGlobalMode)) ||
                    selectedEvent?.value?.champLevel === "CHAMPS" ||
                    (adHocMode && useFourTeamAlliances && !ftcMode)) &&
                    (!_.isEmpty(teamDetails["Red4"]) ||
                      !_.isEmpty(teamDetails["Blue4"])) && (
                      <tr className={"gatool-playbyplay"}>
                        <PlayByPlay
                          station={displayOrder[6]}
                          team={_.isEmpty(teamDetails[displayOrder[6]]) ? null : teamDetails[displayOrder[6]]}
                          inPlayoffs={inPlayoffs}
                          key={displayOrder[6]}
                          selectedEvent={selectedEvent}
                          adHocMode={adHocMode}
                          playoffOnly={playoffOnly}
                          ftcMode={ftcMode}
                          firstGlobalMode={firstGlobalMode}
                          remapNumberToString={remapNumberToString}
                        />
                        <PlayByPlay
                          station={displayOrder[7]}
                          team={_.isEmpty(teamDetails[displayOrder[7]]) ? null : teamDetails[displayOrder[7]]}
                          inPlayoffs={inPlayoffs}
                          key={displayOrder[7]}
                          selectedEvent={selectedEvent}
                          adHocMode={adHocMode}
                          playoffOnly={playoffOnly}
                          ftcMode={ftcMode}
                          firstGlobalMode={firstGlobalMode}
                          remapNumberToString={remapNumberToString}
                        />
                      </tr>
                    )}
                </tbody>
              </table>
            )}
            {matchDetails?.description?.includes("Bye Match") && (
              <Alert>
                <h1>
                  <b>BYE MATCH</b>
                </h1>
              </Alert>
            )}
            <BottomButtons
              previousMatch={previousMatch}
              nextMatch={nextMatch}
              currentMatch={currentMatch}
              matchDetails={matchDetails}
              playoffSchedule={playoffSchedule}
              eventHighScores={eventHighScores}
              alliances={alliances}
              selectedEvent={selectedEvent}
              adHocMode={adHocMode}
              ftcMode={ftcMode}
              worldStats={worldStats}
              ftcRegionHighScores={ftcRegionHighScores}
              ftcLeagueHighScores={ftcLeagueHighScores}
              frcDistrictHighScores={frcDistrictHighScores}
              selectedYear={selectedYear}
              eventNamesCY={eventNamesCY}
              districts={districts}
              ftcLeagues={ftcLeagues}
            />
          </Container>
        )}
    </Container>
  );
}

export default PlayByPlayPage;
