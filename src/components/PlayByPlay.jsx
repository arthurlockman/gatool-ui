import _ from "lodash";
import useWindowDimensions from "hooks/UseWindowDimensions";
import { useSettings } from "../contexts/SettingsContext";
import { getFirstGlobalFlagUrl } from "../utils/countryFlag";
import { ArrowUp } from "react-bootstrap-icons";

import TeamNumber from "./TeamNumber";

function PlayByPlay({ station, team, inPlayoffs, selectedEvent, adHocMode, playoffOnly, ftcMode, firstGlobalMode, remapNumberToString}) {
    const { showNotes, showMottoes, showQualsStats, showQualsStatsQuals } = useSettings();
    const { height, width } = useWindowDimensions();
    
    // Guard against undefined station
    if (!station) {
        return null;
    }
    
    var allianceColor = station.slice(0, -1);
    const isReserveStation = station.slice(-1) === "4";

    // Reserve station with no team: render alliance-colored filler cells to maintain table structure
    if (isReserveStation && !team?.teamNumber) {
        return (
            <>
                <td className={`col2 ${allianceColor.toLowerCase()}AlliancePlayByPlay align-middle`} />
                <td className={`col4 ${allianceColor.toLowerCase()}AlliancePlayByPlay`} />
            </>
        );
    }

    // Display remapped team number if available
    const displayTeamNumber = <TeamNumber teamNumber={team?.teamNumber} remapNumberToString={remapNumberToString} />;
    const statsColumnCount = (firstGlobalMode ? 3 : 5) + (team?.showRankThreshold ? 1 : 0);

    return (
        <>
            <td className={`col2 ${allianceColor.toLowerCase()}AlliancePlayByPlay align-middle`} align="center" >
                {team?.teamNumber && (team?.teamNumber !== 0) &&
                    <>
                        <p className={"playByPlayteamNumber"}>{team?.countryCode && <img src={getFirstGlobalFlagUrl(team.countryCode)} alt={team.countryCode} style={{ height: "1em", verticalAlign: "middle", marginRight: "0.2em" }} />}{displayTeamNumber}</p>
                        <p className={"playByPlaysayNumber"} >{team?.updates?.sayNumber}</p>
                        <p className={team?.updates?.organizationLocal ? (team?.updates?.organizationLocal?.length > 60 ? "playByPlayOrganization narrowFont" : "playByPlayOrganization") : (team?.organization?.length > 60 ? "playByPlayOrganization narrowFont" : "playByPlayOrganization")}>{team?.updates?.organizationLocal ? team?.updates?.organizationLocal : team?.organization}</p>
                        {(team?.updates?.cityStateLocal || team?.city || !firstGlobalMode) && <p className={"playByPlayCity"}>{team?.updates?.cityStateLocal ? team?.updates?.cityStateLocal : `${team?.city}, ${team?.stateProv}${team?.country !== "USA" && !team?.updates?.cityStateLocal ? `, ${team?.country}` : ""}`}</p>}
                        {(showMottoes || _.isNull(showMottoes)) && <p className={"playByPlayCity mottoes"}>{team?.updates?.teamMottoLocal}</p>}
                        {inPlayoffs && width < height && <p className={"playByPlayAlliance"}>{team?.alliance}{(selectedEvent?.value?.name.includes("OFFLINE") && !playoffOnly) ? <></> : <><br />{team.allianceRole}</>}</p>}
                    </>
                }
                {!team?.teamNumber && <>
                    <div className={"tbd"}>{""}</div>
                </>
                }
            </td>
            <td className={`col4 ${allianceColor.toLowerCase()}AlliancePlayByPlay`} >
                {team?.teamNumber && (team?.teamNumber !== 0) &&
                    <>
                        <p className={`playByPlayTeamName ${(inPlayoffs && showQualsStats) ? "playByPlayTeamNameStats" : ""} ${team?.updates?.nameShortLocal ? (team?.updates?.nameShortLocal?.length > 60 ? " narrowFont" : "") : (team?.nameShort?.length > 60 ? " narrowFont" : "")}`}>{team?.updates?.nameShortLocal ? team?.updates?.nameShortLocal : team?.nameShort}</p>
                        <p className={"playByPlayRobotName"}>{team?.updates?.robotNameLocal ? team?.updates?.robotNameLocal : team?.robotName}</p>
                        {((!inPlayoffs && (_.isNull(showQualsStatsQuals) || showQualsStatsQuals)) || (inPlayoffs && showQualsStats)) && team?.rank &&
                            <div className={"playByPlayWinLossTie text-center"}>
                                <table className={"wltTable"}>
                                    <tbody>
                                        <tr>
                                            <td className={"wltCol"} style={team?.rankStyle}>Rank {team?.rank}<br />AV RP {team?.sortOrder1}</td><td className={"wltCol"}>Qual Avg<br />{Math.floor(team?.qualAverage*100)/100}</td><td className={"wltCol"}>W-L-T<br />{team?.wins}-{team?.losses}-{team?.ties}</td>{!firstGlobalMode && <td className={"wltCol"}>{ftcMode?'OPA':'EPA'}<br />{team?.epa?.epa?.total_points?.mean>=0 ? team?.epa?.epa?.total_points?.mean : "TBD"}</td>}{!firstGlobalMode && <td className={"wltCol"}>Season<br />{team?.epa?.record?.wins>=0 ? `${team?.epa?.record?.wins}-${team?.epa?.record?.losses}-${team?.epa?.record?.ties}` : `TBD`}</td>}
                                            {team?.showRankThreshold && firstGlobalMode && <td className={"wltCol"} title="Score needed to increase the FIRST Global match-score average.">
                                                Score needed<br />{team?.rankThreshold?.needed ?? "N/A"}
                                            </td>}
                                            {team?.showRankThreshold && !firstGlobalMode && <td className={"wltCol"} title="RP needed to exceed the next higher team's match-adjusted RP total.">
                                                <span className="d-flex flex-column align-items-center">
                                                    <strong>RP</strong>
                                                    <span>Total: {team?.rankThreshold?.total ?? "N/A"}</span>
                                                    <span><ArrowUp aria-hidden="true" />: {team?.rankThreshold?.needed ?? "N/A"}</span>
                                                </span>
                                            </td>}
                                        </tr>
                                        <tr><td colSpan={statsColumnCount}>Team high score: {team?.highScore?.score} in {team?.highScore?.description.replace(" ", " ")}</td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>}
                        {!team?.rank && team?.showRankThreshold &&
                            (_.isNull(showQualsStatsQuals) || showQualsStatsQuals) &&
                            <div className={"playByPlayWinLossTie text-center"}>
                                <table className={"wltTable"}><tbody><tr>
                                    {firstGlobalMode
                                        ? <td className={"wltCol"} title="Score needed to increase the FIRST Global match-score average.">
                                            Score needed<br />{team?.rankThreshold?.needed ?? "N/A"}
                                        </td>
                                        : <td className={"wltCol"} title="RP needed to exceed the next higher team's match-adjusted RP total.">
                                            <span className="d-flex flex-column align-items-center">
                                                <strong>RP</strong>
                                                <span>Total: {team?.rankThreshold?.total ?? "N/A"}</span>
                                                <span><ArrowUp aria-hidden="true" />: {team?.rankThreshold?.needed ?? "N/A"}</span>
                                            </span>
                                    </td>
                                    }
                                </tr></tbody></table>
                            </div>}

                        {(team?.qualifiedDistrictCmp || team?.qualifiedFirstCmp) &&
                            <p className={"champsQualified"}>
                                {(team?.qualifiedDistrictCmp && (selectedEvent?.value?.champLevel === "")) && <>Qualified for District Champs
                                    {team?.qualifiedFirstCmp && <br />}
                                </>}
                                {team?.qualifiedFirstCmp && (selectedEvent?.value?.champLevel !== "CMPDIV" && selectedEvent?.value?.champLevel !== "CMPSUB" && selectedEvent?.value?.champLevel !== "CMPSUB") && <>Qualified for World Champs</>}
                            </p>}
                        {(showNotes || _.isNull(showNotes)) && <p className={`notes playByPlayWinLossTie teamNotes${team?.updates?.teamNotesLocal?.length > 60 ? " narrowFont" : ""}`} dangerouslySetInnerHTML={{ __html: team?.updates?.teamNotesLocal }}></p>}
                        {inPlayoffs && width >= height && <p className={"playByPlayAlliance"}>{team?.alliance}{selectedEvent?.value?.name.includes("OFFLINE") ? <></> : <><br />{team.allianceRole}</>}</p>}
                    </>
                }
                {!team?.teamNumber && <>
                    <div className={"tbd"}>
                        {adHocMode
                            ? "No team selected"
                            : inPlayoffs
                                ? "TBD"
                                : (ftcMode && !firstGlobalMode ? "No third Alliance member" : "No fourth Alliance member")}
                    </div>
                </>}
            </td>
        </>
    )
}

export default PlayByPlay;