import Select from "react-select";
import { Row, Col, Container, Alert, Button, Modal, ButtonGroup, Form, InputGroup } from 'react-bootstrap';
import moment from "moment/moment";
import LogoutButton from "../components/LogoutButton";
import LoginButton from "components/LoginButton";
import _ from "lodash";
import Switch from "react-switch";
import { useOnlineStatus } from "../contextProviders/OnlineContext";
import { useState } from "react";
import { toast } from "react-toastify";
import { isSafari, isChrome, fullBrowserVersion, browserVersion, isIOS, osVersion, browserName, isDesktop, isTablet, isMobile } from "react-device-detect";
import { playoffOverrideMenu, playoffOverrideMenuFTC, playoffOverrideMenuOffseason } from "data/appConfig";
import { useSettings } from "contexts/SettingsContext";
import { useEventData } from "contexts/EventDataContext";
import { useEventActions } from "contexts/EventActionsContext";
import Contenteditable from "components/ContentEditable";
import { ArrowClockwise, Trash, Copy, Plus, BellFill, CaretUpFill, CaretDownFill } from 'react-bootstrap-icons';
import NotificationBanner from "components/NotificationBanner";
import { Link } from "react-router-dom";
import { Range } from "react-range";
import { canEditTeamData } from "../utils/roleAccess";


const filterTime = [
    { value: "all", label: "All Events" },
    { value: "past", label: "Past Events" },
    { value: "future", label: "Future Events" },
    { value: "thisWeek", label: "This Week" },
    { value: "thisMonth", label: "This Month" },
    { value: "week0", label: "Week 0" },
    { value: "week1", label: "Week 1" },
    { value: "week2", label: "Week 2" },
    { value: "week3", label: "Week 3" },
    { value: "week4", label: "Week 4" },
    { value: "week5", label: "Week 5" },
    { value: "week6", label: "Week 6" },
    { value: "week7", label: "Week 7" },
    { value: "week8", label: "Week 8" },
    { value: "firstchamps", label: "FIRST Championship" },
]

const filterTimeFTC = [
    { value: "all", label: "All Events" },
    { value: "past", label: "Past Events" },
    { value: "future", label: "Future Events" },
    { value: "thisWeek", label: "This Week" },
    { value: "thisMonth", label: "This Month" },
    { value: "firstchamps", label: "FIRST Championship" },
]

const teamReducer = [
    { value: 0, label: 0 },
    { value: 1, label: 1 },
    { value: 2, label: 2 },
    { value: 3, label: 3 },
    { value: 4, label: 4 }
]

const timeFormatMenu = [
    { label: "12hr", value: "h:mm:ss a" },
    { label: "24hr", value: "HH:mm:ss" },
]

const awardsMenuOptions = [
    { label: "3 (current and two prior seasons)", value: "3" },
    { label: "2 (current and prior season)", value: "2" },
    { label: "1 (current season only)", value: "1" },
]

const monthsWarningMenu = [
    { label: "1 month", value: "1" },
    { label: "3 months", value: "3" },
    { label: "6 months", value: "6" },
    { label: "12 months", value: "12" }
]

const ftcModeOptions = [
    { value: "FRC", label: "FRC" },
    { value: "FTCOnline", label: "FTC Online" },
    { value: "FTCLocal", label: "FTC Local Server" },
    { value: "FIRSTGlobal", label: "FIRST Global" },
];

export function isCacheRefreshSupported({ isSafari, isChrome, isIOS, browserVersion, fullBrowserVersion, osVersion }) {
    if (isSafari || isIOS) {
        const [major, minor] = (isSafari ? fullBrowserVersion : osVersion).split(".").map(Number);
        return major > 15 || (major === 15 && minor >= 4);
    }
    return isChrome && Number(browserVersion) >= 76;
}

function SetupPage({
  eventList,
  districts,
  localUpdates,
  setLocalUpdates,
  putTeamData,
  user,
  isAuthenticated,
  adHocMode,
  setAdHocMode,
  supportedYears,
  FTCSupportedYears,
  FGSupportedYears,
  reloadPage,
  setLoadingCommunityUpdates,
  systemMessage,
  setTeamListLoading,
  setHaveChampsTeams,
  appUpdates,
  setEventLabel,
  systemBell,
  setSystemBell,
  eventBell,
  setEventBell,
  eventMessage,
  setEventMessage,
  putEventNotifications,
  useCheesyArena,
  setUseCheesyArena,
  useFourTeamAlliances,
  setUseFourTeamAlliances,
  ftcLeagues,
  ftcRegions,
  ftcTypes,
  useFTCOffline,
  setUseFTCOffline,
  FTCServerURL,
  setFTCServerURL,
  FTCKey,
  requestFTCKey,
  checkFTCKey,
  FTCOfflineAvailable,
  getFTCOfflineStatus,
  getCheesyStatus,
  manualOfflineMode,
  setManualOfflineMode,
  darkMode,
  setDarkMode,
  useOsTheme,
  setUseOsTheme,
  appearanceDark,
}) {
  const { selectedEvent, selectedYear, eventLabel, ftcMode, teamList, qualSchedule, playoffSchedule, rankings, alliances, allianceCount } = useEventData();
  const { setSelectedEvent, setSelectedYear, setFTCMode, getSchedule, getCommunityUpdates, getTeamList, getAlliances } = useEventActions();
    const {
        timeFormat, setTimeFormat, showSponsors, setShowSponsors, autoHideSponsors, setAutoHideSponsors,
        showAwards, setShowAwards, showMinorAwards, setShowMinorAwards, showNotes, setShowNotes,
        showNotesAnnounce, setShowNotesAnnounce, showMottoes, setShowMottoes,
        showChampsStats, setShowChampsStats, showDistrictChampsStats, setShowDistrictChampsStats,
        showChampsStatsAtDistrictRegional, setShowChampsStatsAtDistrictRegional,
        showBlueBanners, setShowBlueBanners, hidePracticeSchedule, setHidePracticeSchedule,
        monthsWarning, setMonthsWarning, showInspection, setShowInspection,
        showWorldAndStatsOnAnnouncePlayByPlay, setShowWorldAndStatsOnAnnouncePlayByPlay,
        swapScreen, setSwapScreen, autoAdvance, setAutoAdvance, highScoreMode, setHighScoreMode,
        autoUpdate, setAutoUpdate, awardsMenu, setAwardsMenu,
        showQualsStats, setShowQualsStats, showQualsStatsQuals, setShowQualsStatsQuals,
        teamReduction, setTeamReduction, reverseEmcee, setReverseEmcee,
        useSwipe, setUseSwipe, usePullDownToUpdate, setUsePullDownToUpdate,
        useScrollMemory, setUseScrollMemory,
        // Phase 8: previously prop-drilled from App.jsx, now read from SettingsContext
        eventFilters, setEventFilters, regionFilters, setRegionFilters,
        timeFilter, setTimeFilter, playoffCountOverride, setPlayoffCountOverride,
        syncEvent, setSyncEvent, screenMode, setScreenMode,
        screenModeSyncFrequency, setScreenModeSyncFrequency,
        backgroundDataRefresh, setBackgroundDataRefresh,
        backgroundDataRefreshFrequency, setBackgroundDataRefreshFrequency,
        nonStandardPlayoffs, setNonStandardPlayoffs,
    } = useSettings();
    const isOnline = useOnlineStatus();
    const firstGlobalMode = ftcMode?.value === "FIRSTGlobal";
    const canEdit = canEditTeamData({ isAuthenticated, user, firstGlobalMode });
    const PWASupported = isCacheRefreshSupported({ isSafari, isChrome, isIOS, browserVersion, fullBrowserVersion, osVersion });

    const [deleteSavedModal, setDeleteSavedModal] = useState(false);
    const [showUpdateHistory, setShowUpdateHistory] = useState(false);
    const [manageAnnouncements, setManageAnnouncements] = useState(false);
    const [eventMessageFormData, setEventMessageFormData] = useState(eventMessage);
    const [showTeamInfoSettings, setShowTeamInfoSettings] = useState(false);
    const [showStatsSettings, setShowStatsSettings] = useState(false);
    const [showUISettings, setShowUISettings] = useState(false);

    const filtersMenu = [
        ...districts,
        { value: "regional", label: "Regional Events" },
        { value: "champs", label: "FIRST Championship" },
        { value: "offseason", label: "Offseason Events" }
    ];

    function getFTCLeagueOptions(filters) {
        if (!filters?.length) return _.orderBy(ftcLeagues, "label", "asc");
        const matchingLeagueCodes = new Set((eventList || [])
            .filter((event) => filters.some((filter) =>
                event.value?.regionCode === filter.value || event.value?.type === filter.value))
            .map((event) => event.value?.leagueCode)
            .filter(Boolean));
        return _.orderBy(ftcLeagues.filter((league) => matchingLeagueCodes.has(league.value)), "label", "asc");
    }

    const ftcFiltersMenu = getFTCLeagueOptions(regionFilters);

    function handleRegionFilters(filters) {
        setRegionFilters(filters);
        const availableLeagues = new Set(getFTCLeagueOptions(filters).map((league) => league.value));
        setEventFilters((eventFilters || []).filter((league) => availableLeagues.has(league.value)));
    }

    const regionFiltersMenu = [..._.filter(ftcTypes, (/** @type {{ type: string }} */ type) => String(type?.type ?? "").trim().toUpperCase() !== "KICKOFF").map((/** @type {{ type: string; description: string; }} */ type) => {
        return { value: type.type, label: type.description }
    }), ..._.orderBy(ftcRegions.map((/** @type {{ regionCode: string; description: string; }} */ region) => {
        return { value: region.regionCode, label: region.description }
    }), "label", "asc")];

    function filterEvents(events) {
        // FTC: hide kickoffs in the picker (covers persisted cache and any API shape quirks)
        var working = ftcMode
            ? _.filter(events, (o) => {
                const t = String(_.get(o, "value.type") ?? "").trim().toUpperCase();
                const tn = String(_.get(o, "value.typeName") ?? "").trim().toUpperCase();
                return t !== "KICKOFF" && tn !== "KICKOFF";
            })
            : events;

        //filter the array
        var filters = [...eventFilters?.map((e) => { return e?.value }), ...regionFilters?.map((e) => { return e?.value })];

        var filteredEvents = working;
        //reduce the list by time, then additively include other filters
        if (timeFilter && (timeFilter?.value !== "all")) {
            filteredEvents = _.filter(filteredEvents, function (o) { return (_.indexOf(o?.filters, timeFilter.value) >= 0) });
        }
        var filterTemp = [];
        if (ftcMode && !firstGlobalMode) {
            filterTemp = filteredEvents.filter((event) =>
                (!regionFilters?.length || regionFilters.some((filter) =>
                    event.value?.regionCode === filter.value || event.value?.type === filter.value)) &&
                (!eventFilters?.length || eventFilters.some((filter) =>
                    event.value?.leagueCode === filter.value)));
        } else if (filters.length > 0) {
            filters.forEach((filter) => {
                filterTemp = filterTemp.concat(_.filter(filteredEvents, function (o) { return (_.indexOf(o.filters, filter) >= 0) }));
            })

            //remove duplicates
            filterTemp = filterTemp.filter((item, index) => {
                return (filterTemp.indexOf(item) === index)
            })
        } else filterTemp = filteredEvents;


        //sort the list alphabetically
        filterTemp.sort(function (a, b) {
            if (a.value.name < b.value.name) {
                return -1
            }
            if (a.value.name > b.value.name) {
                return 1
            }
            return 0
        });
        return filterTemp
    }

    const uploadLocalUpdates = async () => {
        if (!canEdit) return;
        const localUpdatesTemp = _.cloneDeep(localUpdates);
        const results = await Promise.allSettled(
            localUpdatesTemp.map(async (update) => {
                const response = await putTeamData(update.teamNumber, update.update);
                if (response.status !== 204) {
                    const errorText = `Your update for team ${update.teamNumber} was not successful. We have preserved the change locally, and you can send it later from here.`;
                    toast.error(errorText);
                    throw new Error(errorText);
                }
                toast.success(`Your update for team ${update.teamNumber} was successful.`);
                return update.teamNumber;
            })
        );
        const successfulTeams = new Set(
            results
                .filter((r) => r.status === "fulfilled")
                .map((r) => r.value)
        );
        setLocalUpdates(localUpdatesTemp.filter((u) => !successfulTeams.has(u.teamNumber)));
    }

    const deleteLocalUpdates = () => {
        setDeleteSavedModal(true);
    }

    const confirmDeleteLocalUpdates = async () => {
        setLocalUpdates([]);
        await setLoadingCommunityUpdates(false);
        handleClose();
        // Refresh community updates from server, ignoring local updates to get pure server state
        // This ensures the reset button can find teams again after deletion
        getCommunityUpdates(false, null, true);
    }

    function handleClose() {
        setDeleteSavedModal(false);
    }

    const handleHistory = () => {
        setShowUpdateHistory(!showUpdateHistory);
    }

    const handleGetTeamUpdates = () => {
        if (selectedEvent?.value.type === "Championship") {
            setHaveChampsTeams(false);
            getAlliances();
        } else {
            setTeamListLoading("");
            getTeamList();
        }

    }

    const handleEventSelection = (e) => {
        setSelectedEvent(e);
        setEventLabel(e.label);
    }

    const handleFTCMode = (checked) => {
        setFTCMode(checked.value === "FRC" ? false : checked);
        setUseFTCOffline(checked.value === "FTCLocal");
        setEventFilters([]);
        setRegionFilters([]);
        setTimeFilter({ label: "All Events", value: "all" });
        setSelectedEvent(null);
        const yearList = checked.value === "FRC"
            ? supportedYears
            : checked.value === "FIRSTGlobal"
                ? FGSupportedYears
                : FTCSupportedYears;
        setSelectedYear(yearList[0]);
        setNonStandardPlayoffs(null);
        setPlayoffCountOverride(null);
        setUseFourTeamAlliances(null);
    }

    const handleEventNotification = (property, index, value, user) => {
        var eventNotificationsTemp = _.cloneDeep(eventMessageFormData);
        if (property === "delete") {
            eventNotificationsTemp.splice(index, 1);
        } else if (property === "duplicate") {
            eventNotificationsTemp.push({ ...eventNotificationsTemp[index], user: user?.email });
        }
        else if (property === "add") {
            eventNotificationsTemp.push({ "message": "", "onTime": moment().add(1, "days").format("YYYY-MM-DDTHH:mm:ss"), "expiry": moment().add(1, "days").format("YYYY-MM-DDTHH:mm:ss"), "variant": "primary", "link": "" });
        }
        else {
            eventNotificationsTemp[index][property] = value;
            eventNotificationsTemp[index]["user"] = user?.email;
        }
        setEventMessageFormData(eventNotificationsTemp);
    }

    const handleEventNotificationOpen = () => {
        setEventMessageFormData(_.cloneDeep(eventMessage));
        setManageAnnouncements(true);
    }

    const handleEventNotificationClose = () => {
        setEventMessageFormData(null);
        setManageAnnouncements(false);
    }

    const handleEventNotificationSave = async () => {
        if (!selectedEvent?.value?.code) {
            toast.error("Please select an event before saving event notifications.");
            return;
        }
        const filteredMessages = _.filter(eventMessageFormData, (o) => o.message !== "");
        const eventMessageFormDataTemp = eventMessageFormData.map((message) => ({
            ...message,
            onDate: moment(message.onTime).format("YYYY-MM-DD"),
            onTime: moment(message.onTime).format("HH:mm:ss"),
            offDate: moment(message.expiry).format("YYYY-MM-DD"),
            offTime: moment(message.expiry).format("HH:mm:ss"),
        }));

        try {
            const result = await putEventNotifications(eventMessageFormDataTemp);
            if (result?.status === 200 || result?.status === 204) {
                setEventMessage(filteredMessages);
                setEventMessageFormData(null);
                setManageAnnouncements(false);
                toast.success("Event notifications saved successfully.");
            } else {
                toast.error(`Save failed: ${result?.statusText || "Unknown error"}. Please try again.`);
            }
        } catch (e) {
            // Error toast already shown by httpClient; keep modal open so user can retry or fix
        }
    }

    const handleUseCheesy = async (checked) => {
        await setUseCheesyArena(checked);
        if (checked) {
            getCheesyStatus(true);
        }
    }


    var updatedTeamList = localUpdates.map((update) => {
        return update.teamNumber
    })

    return (
        <Container fluid>
            {!isOnline && <Row>
                <Alert variant="danger"><b>You're offline. Only cached data is available. Some options may be unavailable. <br />Reconnect to the internet to choose a different event.</b></Alert>
            </Row>}
            {(ftcMode === null || !selectedYear) && <Row>
                <Alert variant="danger" className="gatool-awaiting-message"><b>Awaiting event list - {ftcMode === null ? "please select a program" : "please select a season"}</b></Alert>
            </Row>}
            <Row className={firstGlobalMode ? "fgSetupPageMenus" : ftcMode ? "ftcSetupPageMenus" : "setupPageMenus"}>
                <Col sm={2}>
                    <b>Choose a program...</b><br /><Select classNamePrefix="gatool-rs" options={ftcModeOptions} value={ftcMode === false ? { label: "FRC", value: "FRC" } : ftcMode} onChange={handleFTCMode} placeholder="Select a program" isDisabled={false} />
                </Col>
                <Col sm={3}><b>Choose a year...</b><br /><Select classNamePrefix="gatool-rs" options={ftcMode === false ? supportedYears : (ftcMode?.value === "FIRSTGlobal" ? FGSupportedYears : (ftcMode ? FTCSupportedYears : []))} value={selectedYear} onChange={setSelectedYear} isDisabled={!isOnline || ftcMode === null} placeholder={ftcMode === null ? "Select program first" : "Select a year"} />
                </Col>
                <Col sm={7}>
                    {eventList && <span><b>...then choose {ftcMode?.value === "FIRSTGlobal" ? "a field set" : "an event"}.</b><br /><Select classNamePrefix="gatool-rs"
                        options={filterEvents(eventList)}
                        placeholder={ftcMode === null ? "Select program first" : !selectedYear ? "Select season first" : (eventList?.length > 0 ? "Select an event" : "Loading event list")}
                        value={selectedEvent}
                        onChange={handleEventSelection}
                        getOptionValue={(option) => option?.value?.code}
                        getOptionLabel={(option) => option?.label}
                        classNames={{
                            option: (optState) =>
                                optState.data?.eventMenuTint === "offseasonAzure"
                                    ? "gatool-event-option-offseason-azure"
                                    : optState.data?.eventMenuTint === "offseason"
                                      ? "gatool-event-option-offseason"
                                      : "",
                        }}
                        styles={{
                            // @ts-ignore
                            option: (styles, { data, isSelected }) => {
                                if (isSelected) {
                                    return {
                                        ...styles,
                                        backgroundColor: "#2684FF",
                                        color: "white",
                                        fontWeight: "bold",
                                    };
                                }
                                if (data.eventMenuTint) {
                                    return { ...styles, fontWeight: "normal" };
                                }
                                return {
                                    ...styles,
                                    backgroundColor: data.color || styles.backgroundColor,
                                    color: data.color ? "black" : styles.color,
                                    fontWeight: "normal",
                                };
                            },
                            // @ts-ignore
                            singleValue: (styles, { data }) => {
                                if (data.eventMenuTint === "offseasonAzure") {
                                    return {
                                        ...styles,
                                        backgroundColor: appearanceDark
                                            ? "rgba(37, 99, 235, 0.42)"
                                            : "rgba(191, 219, 254, 0.9)",
                                        color: appearanceDark ? "#f1f5f9" : "#0c1929",
                                        padding: "2px 6px",
                                        borderRadius: "3px",
                                    };
                                }
                                if (data.eventMenuTint === "offseason") {
                                    return {
                                        ...styles,
                                        backgroundColor: appearanceDark
                                            ? "rgba(161, 98, 7, 0.5)"
                                            : "rgba(254, 229, 165, 0.95)",
                                        color: appearanceDark ? "#fffbeb" : "#3d2914",
                                        padding: "2px 6px",
                                        borderRadius: "3px",
                                    };
                                }
                                return {
                                    ...styles,
                                    backgroundColor: data.color,
                                    color: "black",
                                    padding: "2px 6px",
                                    borderRadius: "3px",
                                };
                            },
                        }}
                        isDisabled={!isOnline || ftcMode === null || !selectedYear} /></span>}
                </Col>
            </Row>
            {eventList && !useFTCOffline && ftcMode?.value !== "FIRSTGlobal" && <Row className="setupPageFilters">
                <Col sm={4}><b>Filter by event timeframe here...</b><br />
                    <Select classNamePrefix="gatool-rs" options={ftcMode ? filterTimeFTC : filterTime} value={timeFilter ? timeFilter : ftcMode ? filterTimeFTC[0] : filterTime[0]} onChange={setTimeFilter} isDisabled={!isOnline || ftcMode === null || !selectedYear} />
                </Col>
                {ftcMode && <Col sm={4}><b>Filter by Event Type or Region here...</b><br />
                    <Select classNamePrefix="gatool-rs" isMulti options={regionFiltersMenu} value={regionFilters} onChange={handleRegionFilters} isDisabled={!isOnline || ftcMode === null || !selectedYear} />
                </Col>}
                <Col sm={ftcMode ? 4 : 8}><b>Filter by  {ftcMode ? "League" : "event type or District"} here...</b><br />
                    <Select classNamePrefix="gatool-rs" isMulti options={ftcMode ? ftcFiltersMenu : filtersMenu} value={eventFilters} onChange={setEventFilters} isDisabled={!isOnline || ftcMode === null || !selectedYear} />
                </Col>
            </Row>}
            {useFTCOffline && <Row className="ftcSetupPageMenus">
                <Col><h4>You must configure gatool to use a local FTC server.<br />
                    Please take the following steps:</h4>
                    <div style={{ textAlign: "left" }}><ol>
                        <li>Ensure that your browser is configured to use unsafe content.</li>
                        <li>Enter the URL for the local FTC server</li>
                        <li>Request API access, which your FTA must approve</li>
                        <li>Once approved, verify API status</li>
                        <li>Select your event from the menu above</li>
                    </ol></div>
                </Col>
                <Col style={{ textAlign: "left" }}><Form>
                    <Form.Group controlId="FTCServerURL">
                        <Form.Label className={"formLabel"}><b>Server URL (usually in http://10.0.100.5 format)</b></Form.Label>
                        <Form.Control type="text" placeholder={"usually in http://10.0.100.5 format"} value={FTCServerURL} onChange={(e) => setFTCServerURL(e.target.value)} />
                    </Form.Group>
                </Form>
                    {!FTCKey?.key && !FTCKey?.active && FTCOfflineAvailable && <Button onClick={requestFTCKey}>Request API Access</Button>}
                    {FTCKey?.key && FTCKey?.FTCServerURL !== FTCServerURL && FTCOfflineAvailable && <Button onClick={requestFTCKey}>Request new API Access</Button>}
                    {FTCKey?.key && FTCKey?.FTCServerURL === FTCServerURL && !FTCKey?.active && FTCOfflineAvailable && <Button onClick={checkFTCKey}>Verify API Access</Button>}
                    {FTCKey?.key && FTCKey?.FTCServerURL === FTCServerURL && FTCKey?.active && FTCOfflineAvailable && <><Button onClick={checkFTCKey} variant="success">API Access Granted!</Button>{FTCKey?.key ? <><br />{`Key: ${FTCKey?.key}`}</> : ""}</>}
                    {!FTCOfflineAvailable && <Button onClick={getFTCOfflineStatus} variant={"danger"}>FTC Local Server unavailable. Click to check status.</Button>}
                    <br /><br />
                    {useFTCOffline && <table>
                        <tbody>
                            <tr className="UISettings">
                                <td><Switch checked={manualOfflineMode === null ? false : manualOfflineMode} onChange={setManualOfflineMode} /></td>
                                <td><b>I have no Internet connection on the FTC Local Server network.</b><br />Enable this when you're connected to the FTC Local Server network but don't have internet access.</td>
                            </tr>
                        </tbody>
                    </table>}
                </Col>
            </Row>}
            {!selectedEvent && <div>
                <Alert variant="warning" className="gatool-awaiting-message">You need to select an event before you can see anything here. {isAuthenticated && <LogoutButton disabled={!isOnline} />}
                    {!isAuthenticated && <LoginButton disabled={!isOnline} />}</Alert>

            </div>}
            {systemBell !== JSON.stringify(systemMessage) &&
                    <Row><NotificationBanner notification={systemMessage} systemBell={systemBell} setSystemBell={setSystemBell} />
                    </Row>}
            {selectedEvent && <div>
                
                <Row>
                    <Button size="lg" onClick={getSchedule} variant="success" disabled={!isOnline}><b><ArrowClockwise /> Tap to refresh Schedule.</b> <br />Use after Alliance Selection to load Playoffs.</Button>
                </Row>
                <br />
                <h4>{eventLabel}</h4>
                <Row className="leftTable">
                    <Col sm={4}>
                        <p><b>Event Code: </b>{selectedEvent?.value.code}</p>
                        {!selectedEvent?.value.type.includes("OffSeason") && !ftcMode && <p><b>Event Week: </b>{selectedEvent?.value.weekNumber}</p>}
                        {selectedEvent?.value.type === "Regional" && <p><b>Regional Event</b></p>}
                        {selectedEvent?.value.type === "OffSeasonWithAzureSync" && <p><b>FMS Registered Offseason Event</b></p>}
                        {(selectedEvent?.value.type === "OffSeason") && <p><b>Offseason Event not registered with FMS</b></p>}
                        {(selectedEvent?.value.type === "OffSeason") && selectedEvent?.value?.tbaEventKey && <p>Using TBA event key <b>{selectedEvent?.value?.tbaEventKey}</b> for data</p>}
                        {selectedEvent?.value.districtCode && <p><b>District Code: </b>{selectedEvent?.value.districtCode}</p>}
                        {selectedEvent?.value.type === "ChampionshipDivision" && <p><b>Championship Division</b></p>}
                        {selectedEvent?.value.type === "ChampionshipSubdivision" && <p><b>Championship Subdivision</b></p>}
                        {selectedEvent?.value.type === "Championship" && <p><b>FIRST Championship</b></p>}
                        {selectedEvent?.value.type === "DistrictChampionship" && <p><b>District Championship</b></p>}
                        {selectedEvent?.value.type === "DistrictChampionshipDivision" && <p><b>District Championship Division</b></p>}
                        {selectedEvent?.value.type === "DistrictChampionshipWithLevels" && <p><b>District Championship</b></p>}
                        {selectedEvent?.value.city && <p><b>Event Location: </b><br />{selectedEvent?.value.venue} in {selectedEvent?.value.city}, {selectedEvent?.value.stateprov} {selectedEvent?.value.country}</p>}
                        {teamList?.teams.length > 0 && <p><b>Number of Competing teams: </b>{teamList?.teams.length}</p>}
                        {selectedEvent?.value.dateStart && <p><b>Event Start: </b>{moment(selectedEvent?.value.dateStart, 'YYYY-MM-DDTHH:mm:ss').format('ddd, MMM Do YYYY')}</p>}
                        {selectedEvent?.value.dateEnd && <p><b>Event End: </b>{moment(selectedEvent?.value.dateEnd, 'YYYY-MM-DDTHH:mm:ss').format('ddd, MMM Do YYYY')}</p>}
                        <Alert variant={"danger"}><b>ADVANCED EVENT SETTINGS:</b><br />If your event includes non-competing teams in the team list, indicate the number of non-competing teams here. <b>THIS IS A RARE CONDITION</b><Select classNamePrefix="gatool-rs" options={teamReducer} value={teamReduction ? teamReduction : teamReducer[0]} onChange={setTeamReduction} isDisabled={!teamList?.teamCountTotal} /><br />
                        {(selectedEvent?.value?.type === "OffSeason" || selectedEvent?.value?.type === "OffSeasonWithAzureSync") && <>
                                <label style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "8px" }}>
                                    <Switch checked={nonStandardPlayoffs === null ? false : nonStandardPlayoffs} onChange={setNonStandardPlayoffs} />
                                    <span><b>Use nonstandard playoff format</b> — Enable when the event uses a playoff bracket or format that differs from the standard double-elimination bracket.</span>
                                </label><br />
                            </>}
                            {selectedEvent?.value?.type?.includes("OffSeason")
                                ? "If your event requires a non-standard Alliance Count, you can override the Alliance Count here."
                                : <span>If your event requires a reduced Alliance Count, you can override the Alliance Count here. {!ftcMode && <b>THIS SHOULD ONLY APPLY TO EVENTS WITH LESS THAN 26 TEAMS.</b>}</span>
                            }
                            <Select classNamePrefix="gatool-rs"
                                options={ftcMode ? playoffOverrideMenuFTC : (selectedEvent?.value?.type?.includes("OffSeason") ? playoffOverrideMenuOffseason : playoffOverrideMenu)}
                                value={playoffCountOverride ? playoffCountOverride : (allianceCount?.menu ? allianceCount.menu : (ftcMode ? playoffOverrideMenuFTC[0] : (selectedEvent?.value?.type?.includes("OffSeason") ? playoffOverrideMenuOffseason[0] : playoffOverrideMenu[0])))}
                                onChange={(val) => { setPlayoffCountOverride(val); getAlliances(undefined, val?.value); }} />
                                {!ftcMode && (selectedEvent?.value?.type === "OffSeason" || selectedEvent?.value?.type === "OffSeasonWithAzureSync") &&
                                <><br/><label style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "8px" }}>
                                <Switch checked={useFourTeamAlliances === null ? false : useFourTeamAlliances} onChange={setUseFourTeamAlliances} />
                                <span><b>Use 4 team Alliances for playoffs</b></span>
                            </label></>
                                }
                                {ftcMode && ["0", "10", "17"].includes(selectedEvent?.value?.type) &&
                                <><br/><label style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "8px" }}>
                                <Switch checked={useFourTeamAlliances === null ? false : useFourTeamAlliances} onChange={setUseFourTeamAlliances} />
                                <span><b>Use 3 team Alliances for playoffs</b></span>
                            </label></>
                                }
                        </Alert>
                        <div>
                            {!ftcMode && (
                                <img
                                    style={{ width: "100%" }}
                                    src={
                                        appearanceDark
                                            ? "/images/first_age_frc_rebuilt_logo_vertical_rgb_fullcolorreverse.png"
                                            : "/images/first_age_frc_rebuilt_logo_vertical_rgb_fullcolor.gif"
                                    }
                                    alt="REEFSCAPE℠ presented by Haas Logo"
                                />
                            )}
                            {ftcMode && ftcMode?.value === "FIRSTGlobal" && (
                                <img
                                    style={{ width: "100%" }}
                                    src={
                                        appearanceDark
                                            ? "/images/FIRST-Global-2026-Logo.png"
                                            : "/images/FIRST-Global-2026-Logo.png"
                                    }
                                    alt="FIRST Global Logo"
                                />
                            )}
                            {ftcMode && ftcMode?.value !== "FIRSTGlobal" && (
                                <img
                                    style={{ width: "100%" }}
                                    src={
                                        appearanceDark
                                            ? "/images/first_canopy_ftc_biobuzz_logo_vertical_rgb_onecolorreverse.png"
                                            : "/images/first_canopy_ftc_biobuzz_logo_vertical_rgb_fullcolor.png"
                                    }
                                    alt="BIOBUZZ™ presented by RTX Logo"
                                />
                            )}
                        </div>
                    </Col>
                    <Col sm={4}>
                        {selectedEvent?.value.allianceCount === "EightAlliance" && <p><b>Playoff Type: </b>8 Alliance Playoffs</p>}
                        {selectedEvent?.value.allianceCount === "SixAlliance" && <p><b>Playoff Type: </b>6 Alliance Playoffs</p>}
                        {selectedEvent?.value.allianceCount === "FourAlliance" && <p><b>Playoff Type: </b>4 Alliance Playoff</p>}
                        {selectedEvent?.value.allianceCount === "TwoAlliance" && <p><b>Playoff Type: </b>Best 2 out of 3 Playoff</p>}
                        {qualSchedule?.scheduleLastModified && <p><b>Quals Schedule last updated: </b><br />{moment(qualSchedule?.scheduleLastModified).format("ddd, MMM Do YYYY, " + timeFormat.value)}{qualSchedule?.dataSource && <> <span className="data-source-badge">via {qualSchedule.dataSource}</span></>}</p>}
                        {qualSchedule?.matchesLastModified && <p><b>Quals Results last updated: </b><br />{moment(qualSchedule?.matchesLastModified).format("ddd, MMM Do YYYY, " + timeFormat.value)}{qualSchedule?.dataSource && <> <span className="data-source-badge">via {qualSchedule.dataSource}</span></>}</p>}
                        {playoffSchedule?.scheduleLastModified && <p><b>Playoff Schedule last updated: </b><br />{moment(playoffSchedule?.scheduleLastModified).format("ddd, MMM Do YYYY, " + timeFormat.value)}{playoffSchedule?.dataSource && <> <span className="data-source-badge">via {playoffSchedule.dataSource}</span></>}</p>}
                        {playoffSchedule?.matchesLastModified && <p><b>Playoff Results last updated: </b><br />{moment(playoffSchedule?.matchesLastModified).format("ddd, MMM Do YYYY, " + timeFormat.value)}{playoffSchedule?.dataSource && <> <span className="data-source-badge">via {playoffSchedule.dataSource}</span></>}</p>}
                        {teamList?.lastUpdate && <p><b>Team List last updated: </b><br />{moment(teamList?.lastUpdate).format("ddd, MMM Do YYYY, " + timeFormat.value)}{selectedEvent?.value?.type === "OffSeason" && <> <span className="data-source-badge">via TBA</span></>}</p>}
                        {rankings?.lastModified && <p><b>Rankings last updated: </b><br />{moment(rankings?.lastModified).format("ddd, MMM Do YYYY, " + timeFormat.value)}{rankings?.dataSource && <> <span className="data-source-badge">via {rankings.dataSource}</span></>}</p>}
                        {alliances?.lastUpdate && <p><b>Alliances last updated: </b><br />{moment(alliances?.lastUpdate).format("ddd, MMM Do YYYY, " + timeFormat.value)}{alliances?.dataSource && <> <span className="data-source-badge">via {alliances.dataSource}</span></>}</p>}
                        {(canEdit && localUpdates.length > 0) &&
                            <Alert>
                                <p><b>You have {localUpdates.length === 1 ? "an update for team" : "updates for teams"} {_.sortBy(updatedTeamList).join(", ")} that can be uploaded to gatool Cloud.</b></p>
                                <span><Button disabled={!isOnline} style={{ width: "45%" }} onClick={uploadLocalUpdates}>Upload to gatool Cloud now</Button>  <Button disabled={!isOnline} variant={"warning"} style={{ width: "50%" }} onClick={deleteLocalUpdates}>Delete stored updates</Button></span>
                            </Alert>
                        }
                        {firstGlobalMode && !canEdit &&
                            <Alert variant="secondary">
                                <b>FIRST Global team data is read-only for this account.</b>{localUpdates.length > 0 && <> Existing local updates cannot be uploaded without FIRST Global write access.</>}
                            </Alert>
                        }
                        <Alert variant={"warning"}>
                            <p><b>Update Team Data</b><br />
                                You can refresh your community-sourced team data if it has changed on another device. <i><b>Know that we fetch all team data automatically when you load an event</b></i>, so you should not need this very often.</p>
                            <Button variant={"warning"} disabled={!isOnline} onClick={() => { handleGetTeamUpdates() }}>Update now</Button>
                        </Alert>
                        {(isAuthenticated && (user["https://gatool.org/roles"].indexOf("user") >= 0 || user["https://gatool.org/roles"].indexOf("admin") >= 0)) &&
                            <Alert variant="info">
                                <p><b>Announcements</b><br />
                                    You can manage your event's announcements here. You can add, edit, or delete announcements. You can also set the time and date for each announcement to appear and disappear.</p>
                                <Button variant="info" onClick={() => { handleEventNotificationOpen() }}>Manage event notifications</Button></Alert>}

                        {eventBell.length > 0 &&
                            <Button variant="warning" size="sm" onClick={() => { setEventBell([]) }} >Reset dismissed Event Announcements</Button>}

                        {systemBell === JSON.stringify(systemMessage) &&
                            <ButtonGroup>
                                <Button variant="warning" size="sm" onClick={() => {
                                    setSystemBell("")
                                }} >
                                    <BellFill />Reset dismissed System Notifications</Button>
                            </ButtonGroup>}
                        {(isAuthenticated && user["https://gatool.org/roles"].indexOf("admin") >= 0) &&
                            <Link to="/dev">
                                <Button variant="outline-danger" size="sm" onClick={() => { }} >Go to developer tools</Button>
                            </Link>}



                    </Col>
                    <Col sm={4}>
                        <table>
                            <tbody>
                                <tr onClick={() => { setShowTeamInfoSettings(!showTeamInfoSettings) }} className={"teamInfoSettings"}>
                                    <td colSpan={2} style={{ fontSize: "1.25em" }}>{showTeamInfoSettings ? <CaretUpFill /> : <CaretDownFill />} <b>{showTeamInfoSettings ? "Hide" : "Show"} Team Info Settings</b></td>
                                </tr>
                                {showTeamInfoSettings && <>
                                    <tr className={"teamInfoSettings"}>
                                        <td><Switch checked={showSponsors === null ? false : showSponsors} onChange={setShowSponsors} /></td>
                                        <td><b>Always show Sponsors on Announce </b></td>
                                    </tr>
                                    <tr className={"teamInfoSettings"}>
                                        <td><Switch checked={autoHideSponsors === null ? true : autoHideSponsors} onChange={setAutoHideSponsors} disabled={showSponsors} /></td>
                                        <td><b>Hide Sponsors on Announce after first appearance</b></td>
                                    </tr>
                                    <tr className={"teamInfoSettings"}>
                                        <td><Switch checked={showAwards === null ? true : showAwards} onChange={setShowAwards} /></td>
                                        <td><b>Show Awards on Announce</b></td>
                                    </tr>
                                    <tr className={"teamInfoSettings"}>
                                        <td colSpan={2}>
                                            <label><b>For how many years should we display awards on the Announce Screen?</b><Select classNamePrefix="gatool-rs" options={awardsMenuOptions} value={awardsMenu ? awardsMenu : awardsMenuOptions[0]} onChange={setAwardsMenu} /></label>
                                        </td>
                                    </tr>
                                    <tr className={"teamInfoSettings"}>
                                        <td><Switch checked={_.isNull(showMinorAwards) ? true : showMinorAwards} onChange={setShowMinorAwards} disabled={!(showAwards || _.isNull(showAwards))} /></td>
                                        <td><b>Show Minor Awards on Announce</b></td>
                                    </tr>
                                    <tr className={"teamInfoSettings"}>
                                        <td>
                                            <Switch checked={showNotesAnnounce === null ? true : showNotesAnnounce} onChange={setShowNotesAnnounce} />
                                        </td>
                                        <td>
                                            <b>Show Notes on Announce</b>
                                        </td>
                                    </tr>
                                    <tr className={"teamInfoSettings"}>
                                        <td>
                                            <Switch checked={showNotes === null ? true : showNotes} onChange={setShowNotes} />
                                        </td>
                                        <td>
                                            <b>Show Notes on Play-By-Play</b>
                                        </td>
                                    </tr>
                                    <tr className={"teamInfoSettings"}>
                                        <td>
                                            <Switch checked={showMottoes === null ? true : showMottoes} onChange={setShowMottoes} />
                                        </td>
                                        <td>
                                            <b>Show Mottoes on Announce & Play-By-Play</b>
                                        </td>
                                    </tr>
                                    <tr>

                                    </tr>
                                    <tr>
                                        <td colSpan={2} className={"teamInfoSettings"}>
                                            <label><b>How many months before we consider a team's data to be stale? The default is 6 months.</b><Select classNamePrefix="gatool-rs" options={monthsWarningMenu} value={monthsWarning ? monthsWarning : monthsWarningMenu[2]} onChange={setMonthsWarning} /></label>
                                        </td>
                                    </tr>
                                </>}
                                <tr onClick={() => { setShowStatsSettings(!showStatsSettings) }} className={"statsSettings"} >
                                    <td style={{ fontSize: "1.25em" }} colSpan={2}>{showStatsSettings ? <CaretUpFill /> : <CaretDownFill />} <b>{showStatsSettings ? "Hide" : "Show"} Event Statistics Settings</b></td>
                                </tr>
                                {showStatsSettings && <>
                                    {!ftcMode && <tr className={"statsSettings"}>
                                        <td>
                                            <Switch checked={showChampsStats === null ? false : showChampsStats} onChange={setShowChampsStats} />
                                        </td>
                                        <td>
                                            <b>Show teams' lifetime Champs Statistics on Announce in World and District Champs</b>
                                        </td>
                                    </tr>}
                                    {!ftcMode && <tr className={"statsSettings"}>
                                        <td>
                                            <Switch checked={showChampsStatsAtDistrictRegional === null ? false : showChampsStatsAtDistrictRegional} onChange={setShowChampsStatsAtDistrictRegional} />
                                        </td>
                                        <td>
                                            <b>Show teams' lifetime Champs Statistics on Announce at District and Regional Events</b>
                                        </td>
                                    </tr>}
                                    {selectedEvent?.value?.districtCode && !ftcMode && <tr className={"statsSettings"}>
                                        <td>
                                            <Switch checked={showDistrictChampsStats === null ? false : showDistrictChampsStats} onChange={setShowDistrictChampsStats} />
                                        </td>
                                        <td>
                                            <b>Show teams' lifetime District Champs Statistics on Announce in Playoffs outside of District Champs</b>
                                        </td>
                                    </tr>}
                                    {!ftcMode && <tr className={"statsSettings"}>
                                        <td>
                                            <Switch checked={showBlueBanners === null ? false : showBlueBanners} onChange={setShowBlueBanners} />
                                        </td>
                                        <td>
                                            <b>Show teams' lifetime Blue Banners Statistics on Announce.</b>
                                        </td>
                                    </tr>}
                                    <tr className={"statsSettings"}>
                                        <td>
                                            <Switch checked={showQualsStatsQuals === null ? true : showQualsStatsQuals} onChange={setShowQualsStatsQuals} />
                                        </td>
                                        <td>
                                            <b>Show Quals Statistics on Play-By-Play during Quals</b>
                                        </td>
                                    </tr>
                                    <tr className={"statsSettings"}>
                                        <td>
                                            <Switch checked={showQualsStats === null ? false : showQualsStats} onChange={setShowQualsStats} />
                                        </td>
                                        <td>
                                            <b>Show Quals Statistics in Playoffs</b>
                                        </td>
                                    </tr>
                                    <tr className={"statsSettings"}>
                                        <td>
                                            <Switch checked={highScoreMode === null ? false : highScoreMode} onChange={setHighScoreMode} />
                                        </td>
                                        <td>
                                            <b>Always show <b><i>event high score</i></b> on Announce and Play-By-Play</b>
                                        </td>
                                    </tr>
                                </>}
                                <tr onClick={() => { setShowUISettings(!showUISettings) }} className={"UISettings"} >
                                    <td style={{ fontSize: "1.25em" }} colSpan={2}>{showUISettings ? <CaretUpFill /> : <CaretDownFill />} <b>{showUISettings ? "Hide" : "Show"} User Interface Settings</b></td>
                                </tr>
                                {showUISettings && <><tr className={"UISettings"}>
                                    <td>
                                        <Switch checked={_.isNull(showInspection) || _.isUndefined(showInspection) ? false : showInspection} onChange={setShowInspection} />
                                    </td>
                                    <td>
                                        <b>Show Inspection/Alliance Selection reminder on Announce and Play-By-Play</b>
                                    </td>
                                </tr>
                                    <tr className={"UISettings"}>
                                        <td>
                                            <Switch checked={showWorldAndStatsOnAnnouncePlayByPlay === null ? true : showWorldAndStatsOnAnnouncePlayByPlay} onChange={setShowWorldAndStatsOnAnnouncePlayByPlay} />
                                        </td>
                                        <td>
                                            <b>Show World and other high scores on Announce and Play-by-Play</b>
                                        </td>
                                    </tr>
                                    <tr className={"UISettings"}>
                                        <td>
                                            <Switch checked={swapScreen === null ? false : swapScreen} onChange={setSwapScreen} />
                                        </td>
                                        <td>
                                            <b>Swap Play-By-Play Screen Orientation</b>
                                        </td>
                                    </tr>
                                    <tr className={"UISettings"}>
                                        <td>
                                            <Switch checked={reverseEmcee === null ? false : reverseEmcee} onChange={setReverseEmcee} />
                                        </td>
                                        <td>
                                            <b>Swap Emcee Screen Orientation</b>
                                        </td>
                                    </tr>
                                    <tr className={"UISettings"}>
                                        <td>
                                            <Switch checked={autoAdvance === null ? false : autoAdvance} onChange={setAutoAdvance} />
                                        </td>
                                        <td>
                                            <b>Automatically advance to the next match when loading the event <i style={{ "color": "red" }}>(Only affects when you load an event)</i></b>
                                        </td>
                                    </tr>
                                    <tr className={"UISettings"}>
                                        <td>
                                            <Switch checked={autoUpdate === null ? false : autoUpdate} onChange={setAutoUpdate} />
                                        </td>
                                        <td>
                                            <b>Automatically track event progress, refreshing every 15 seconds <i style={{ "color": "red" }}>(will advance matches on all screens)</i></b>
                                        </td>
                                    </tr>
                                    <tr className={"UISettings"}>
                                        <td>
                                            <Switch checked={backgroundDataRefresh === null ? false : backgroundDataRefresh} onChange={setBackgroundDataRefresh} />
                                        </td>
                                        <td>
                                            <b>Refresh schedule, scores and rankings in background</b><br />
                                            <i>When enabled, schedule, scores and rankings are updated periodically without changing the current match or your view. Use this to get ranking updates during matches while staying on the same match.</i>
                                        </td>
                                    </tr>
                                    {backgroundDataRefresh && (
                                        <tr className={"UISettings"}>
                                            <td>
                                            </td>
                                            <td>
                                                <b>Background refresh frequency</b><br />
                                                <div style={{ padding: "5px 10px", display: "flex", alignItems: "center", gap: "10px" }}>
                                                    <span style={{ fontSize: "28px" }}>🐇&nbsp;</span>
                                                    <Range
                                                        values={[backgroundDataRefreshFrequency || 15]}
                                                        step={1}
                                                        min={5}
                                                        max={60}
                                                        onChange={(values) => setBackgroundDataRefreshFrequency(values[0])}
                                                        renderTrack={({ props, children }) => (
                                                            <div
                                                                {...props}
                                                                style={{
                                                                    ...props.style,
                                                                    height: '6px',
                                                                    width: '100%',
                                                                    backgroundColor: '#ccc',
                                                                    borderRadius: '3px'
                                                                }}
                                                            >
                                                                {children}
                                                            </div>
                                                        )}
                                                        renderThumb={({ props, isDragged }) => (
                                                            <div
                                                                {...props}
                                                                style={{
                                                                    ...props.style,
                                                                    height: '24px',
                                                                    width: '24px',
                                                                    backgroundColor: '#007bff',
                                                                    borderRadius: '50%',
                                                                    display: 'flex',
                                                                    alignItems: 'center',
                                                                    justifyContent: 'center',
                                                                    boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
                                                                    outline: 'none'
                                                                }}
                                                            >
                                                                {isDragged && (
                                                                    <div
                                                                        style={{
                                                                            position: 'absolute',
                                                                            top: '-28px',
                                                                            color: '#007bff',
                                                                            fontWeight: 'bold',
                                                                            fontSize: '12px',
                                                                            backgroundColor: 'white',
                                                                            padding: '2px 6px',
                                                                            borderRadius: '4px',
                                                                            whiteSpace: 'nowrap',
                                                                            boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                                                                        }}
                                                                    >
                                                                        {backgroundDataRefreshFrequency || 15}s
                                                                    </div>
                                                                )}
                                                            </div>
                                                        )}
                                                    />
                                                    <span style={{ fontSize: "28px" }}>🐢</span>
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                    <tr className={"UISettings"}>
                                        <td>
                                            <Switch checked={(_.isNull(hidePracticeSchedule) || _.isUndefined(hidePracticeSchedule)) ? false : hidePracticeSchedule} onChange={setHidePracticeSchedule} />
                                        </td>
                                        <td>
                                            <b>Hide Practice Schedule before before Quals start</b>
                                        </td>
                                    </tr>
                                    <tr className={"UISettings"}>
                                        <td>
                                            <Switch checked={(_.isNull(useSwipe) || _.isUndefined(useSwipe)) ? false : useSwipe} onChange={setUseSwipe} />
                                        </td>
                                        <td>
                                            <b>Enable swipe gestures to go to next/previous match<i><br />NOTE: You will need to use two fingers to scroll up/down when using this feature</i></b>
                                        </td>
                                    </tr>
                                    <tr className={"UISettings"}>
                                        <td>
                                            <Switch checked={(_.isNull(usePullDownToUpdate) || _.isUndefined(usePullDownToUpdate)) ? false : usePullDownToUpdate} onChange={setUsePullDownToUpdate} disabled={!useSwipe} />
                                        </td>
                                        <td>
                                            <b>Enable pull down to update scores/ranks</b>
                                        </td>
                                    </tr>
                                    <tr className={"UISettings"}>
                                        <td>
                                            <Switch checked={(_.isNull(useScrollMemory) || _.isUndefined(useScrollMemory)) ? true : useScrollMemory} onChange={setUseScrollMemory} />
                                        </td>
                                        <td>
                                            <b>Enable screen scroll memory</b>
                                        </td>
                                    </tr>
                                    <tr className={"UISettings"}>
                                        <td colSpan={2}>
                                            <label><b>Set your time format</b><Select classNamePrefix="gatool-rs" options={timeFormatMenu} value={timeFormat} onChange={setTimeFormat} /></label>
                                        </td>
                                    </tr>
                                    <tr className={"UISettings"} id="Aucoin-Bradshaw-1">
                                        <td>
                                            <Switch checked={syncEvent === null ? false : syncEvent} onChange={(checked) => { setSyncEvent(checked); if (checked) setScreenMode(false); }} disabled={!isAuthenticated || screenMode} />
                                        </td>
                                        <td>
                                            <b>Sync Event</b><br />
                                            <i>When enabled, your settings and current match will be automatically synced to gatool Cloud. Devices in Screen Mode will follow this device's settings and current match.</i>
                                            {!isAuthenticated && (
                                                <>
                                                    <br />
                                                    <b style={{ color: "red" }}>You must be logged in to use this feature.</b>
                                                </>
                                            )}
                                            {screenMode && (
                                                <>
                                                    <br />
                                                    <b style={{ color: "orange" }}>Disabled when Screen Mode is enabled.</b>
                                                </>
                                            )}
                                            </td>
                                    </tr>
                                            {syncEvent && isAuthenticated && (
                                                <tr className={"UISettings"}  id="Aucoin-Bradshaw-2">
                                                <td>
                                                    
                                                </td>
                                                    <td>
                                                    <b>Client Sync Frequency<br />(affects all Screens in Screen Mode)</b><br />
                                                    <div style={{ padding: "5px 10px", display: "flex", alignItems: "center", gap: "10px" }}>
                                                        <span style={{ fontSize: "28px" }}>🐇&nbsp;</span>
                                                        <Range
                                                            values={[screenModeSyncFrequency || 10]}
                                                            step={1}
                                                            min={5}
                                                            max={30}
                                                            onChange={(values) => setScreenModeSyncFrequency(values[0])}
                                                            renderTrack={({ props, children }) => (
                                                                <div
                                                                    {...props}
                                                                    style={{
                                                                        ...props.style,
                                                                        height: '6px',
                                                                        width: '100%',
                                                                        backgroundColor: '#ccc',
                                                                        borderRadius: '3px'
                                                                    }}
                                                                >
                                                                    {children}
                                                                </div>
                                                            )}
                                                            renderThumb={({ props, isDragged }) => (
                                                                <div
                                                                    {...props}
                                                                    style={{
                                                                        ...props.style,
                                                                        height: '24px',
                                                                        width: '24px',
                                                                        backgroundColor: '#007bff',
                                                                        borderRadius: '50%',
                                                                        display: 'flex',
                                                                        alignItems: 'center',
                                                                        justifyContent: 'center',
                                                                        boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
                                                                        outline: 'none'
                                                                    }}
                                                                >
                                                                    {isDragged && (
                                                                        <div
                                                                            style={{
                                                                                position: 'absolute',
                                                                                top: '-28px',
                                                                                color: '#007bff',
                                                                                fontWeight: 'bold',
                                                                                fontSize: '12px',
                                                                                backgroundColor: 'white',
                                                                                padding: '2px 6px',
                                                                                borderRadius: '4px',
                                                                                whiteSpace: 'nowrap',
                                                                                boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                                                                            }}
                                                                        >
                                                                            {screenModeSyncFrequency || 10}s
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            )}
                                                        />
                                                        <span style={{ fontSize: "28px" }}>🐢</span>
                                                    </div>
                                                    </td>
                                                </tr>
                                            )}
                                        

                                    <tr className={"UISettings"} id="Aucoin-Bradshaw-3">
                                        <td>
                                            <Switch checked={screenMode === null ? false : screenMode} onChange={(checked) => { setScreenMode(checked); if (checked) setSyncEvent(false); }} disabled={!isAuthenticated || syncEvent} />
                                        </td>
                                        <td>
                                            <b>Screen Mode</b><br />
                                            <i>When enabled, this screen will automatically follow the current match and event settings from another device with Sync Event enabled.</i>
                                            {!isAuthenticated && (
                                                <>
                                                    <br />
                                                    <b style={{ color: "red" }}>You must be logged in to use this feature.</b>
                                                </>
                                            )}
                                            {syncEvent && (
                                                <>
                                                    <br />
                                                    <b style={{ color: "orange" }}>Disabled when Sync Event is enabled.</b>
                                                </>
                                            )}
                                        </td>
                                    </tr>
                                </>}
                                <tr className="appearanceSettings">
                                    <td>
                                        <Switch checked={useOsTheme === true} onChange={setUseOsTheme} />
                                    </td>
                                    <td>
                                        <b>Use OS Dark/Light Theme</b><br />
                                        <i>When enabled, the app follows your operating system appearance (light or dark). Your manual Dark mode choice below is saved for when this is off.</i>
                                    </td>
                                </tr>
                                <tr className="appearanceSettings">
                                    <td>
                                        <Switch checked={darkMode === true} onChange={setDarkMode} disabled={useOsTheme} />
                                    </td>
                                    <td>
                                        <b>Dark mode</b><br />
                                        <i>Choose light or dark when “Use OS Dark/Light Theme” is off. Saved on this device; also syncs when Sync Event is enabled.</i>
                                    </td>
                                </tr>
                                <tr>
                                    <td>
                                        <Switch checked={adHocMode === null ? false : adHocMode} onChange={setAdHocMode} />
                                    </td>
                                    <td>
                                        <b>Enable Test Match Mode. If you enable this mode, you will need to enter team numbers on the Announce Screen. This will disable match navigation.</b>
                                    </td>
                                </tr>
                                {!ftcMode && selectedEvent?.value?.type === "OffSeason" && <tr>
                                    <td>
                                        <Switch checked={useCheesyArena === null ? false : useCheesyArena} onChange={handleUseCheesy} />
                                    </td>
                                    <td>
                                        <b>Use Cheesy Arena for match data. This is an escape hatch for offseason events that don't sync with FIRST or TBA. Please ensure that your device is on the same network as the Cheesy Arena field system.{useCheesyArena && <span style={{ color: "red" }}><br /><i>NOTE: you may need to tap Refresh Schedule above to fetch the initial data from Cheesy Arena.</i></span>}</b>
                                    </td>
                                </tr>}
                                <tr>
                                    <td colSpan={2}>
                                        <Alert variant={"warning"}><p><b>Reload cached gatool code</b><br />If you know that there are updates to gatool, but you are not seeing them here, you can reload the code. This will not remove any stored settings or team data. Your browser is {browserName} version {fullBrowserVersion} on {isDesktop ? <>desktop</> : isTablet ? <>tablet</> : isMobile ? <>mobile</> : <>unknown surface</>}.{!PWASupported ? <><br /><b><i>Note: Your browser may not support clearing cache this way. Please delete and restore your Home Screen {isIOS ? "icon" : "tile"}.</i></b></> : <></>}</p>
                                            <Row><Col><Button variant={"warning"} onClick={handleHistory}>Show update history</Button></Col>
                                                <Col><Button variant={"warning"} disabled={!isOnline} onClick={reloadPage}>Clear page cache</Button></Col>
                                            </Row>
                                        </Alert>

                                    </td>
                                </tr>
                                <tr>
                                    <td colSpan={2}>
                                        {isAuthenticated && <LogoutButton disabled={!isOnline} />}
                                        {!isAuthenticated && <LoginButton disabled={!isOnline} />}
                                    </td>
                                </tr>
                            </tbody>
                        </table>

                    </Col>
                </Row>
                <br />
                <br />
                <br />
                <Modal centered={true} show={deleteSavedModal} size="lg" onHide={handleClose}>
                    <Modal.Header className={"allianceDecline"} closeVariant={"white"} closeButton>
                        <Modal.Title >Delete Stored Team Details</Modal.Title>
                    </Modal.Header>
                    <Modal.Body key={"storedUpdatesModal"}>
                        <p><b>Are you sure you want to delete the stored {localUpdates.length === 1 ? "update for team" : "updates for teams"} {_.sortBy(updatedTeamList).join(", ")}?</b></p>
                        <p>Know that {localUpdates.length === 1 ? "this update is" : "these updates are"} still loaded and visible in all team displays. If you reload this event, however, {localUpdates.length === 1 ? "this update" : "these updates"} will be lost unless you upload {localUpdates.length === 1 ? "it" : "them"} now from the Team Info screen.</p>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={handleClose}>Close without deleting updates</Button>
                        <Button variant="danger" onClick={confirmDeleteLocalUpdates}>Delete stored updates</Button>
                    </Modal.Footer>
                </Modal>
                <Modal centered={true} show={showUpdateHistory} size="lg" onHide={handleHistory}>
                    <Modal.Header className={"allianceDecline"} closeVariant={"white"} closeButton>
                        <Modal.Title >Update History</Modal.Title>
                    </Modal.Header>
                    <Modal.Body key={"updatesHistory"}>
                        <Container>
                            {appUpdates.map((appUpdate, index) => {
                                return <Row key={`appUpdate-${index}`}><Col xs={3}><b>{appUpdate.date}</b></Col>
                                    <Col xs={9}>{appUpdate.message}</Col></Row>
                            })}
                        </Container>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="secondary" onClick={handleHistory}>Done</Button>
                    </Modal.Footer>
                </Modal>
                <Modal centered={true} show={manageAnnouncements} fullscreen onHide={() => { handleEventNotificationClose() }}>
                    <Modal.Header className={"allianceDecline"} closeVariant={"white"} closeButton>
                        <Modal.Title >Manage announcements for {selectedEvent?.label}</Modal.Title>
                    </Modal.Header>
                    <Modal.Body key={"manageAnnouncements"}>
                        <Container fluid>
                            <Row>
                                <Col xs={12}>Each announcement must have an on time and an off time. You can also set an alert level for each announcement. Once you save, all users at {selectedEvent?.label} will see these announcements on their next refresh. You can delete, duplicate or add new announcements here.</Col>
                            </Row>
                            <Row>
                                <Col xs={4}><b>Timing</b></Col>
                                <Col xs={5}><b>Message (edit in the alert area)</b></Col>
                                <Col xs={2}><b>Variant</b></Col>
                                <Col xs={1}><Plus onClick={() => { handleEventNotification("add", user) }} size={30} /></Col>
                            </Row>
                            {eventMessageFormData && eventMessageFormData.map((message, index) => {
                                return <Row key={`eventMessage-${index}`} style={{ borderTop: "1px solid black", paddingTop: "5px", paddingBottom: "5px", marginTop: "5px" }}>
                                    <Col xs={4}>
                                        <InputGroup>
                                            <InputGroup.Text>On</InputGroup.Text>
                                            <Form.Control
                                                size="sm"
                                                type="datetime-local"
                                                value={message?.onTime && moment(message.onTime).isValid() ? moment(message.onTime).format("YYYY-MM-DDTHH:mm") : ""}
                                                onChange={(e) =>
                                                    handleEventNotification("onTime", index, e.target.value, user)
                                                }
                                            />
                                        </InputGroup>

                                        <InputGroup>
                                            <InputGroup.Text>Off</InputGroup.Text>
                                            <Form.Control
                                                size="sm"
                                                type="datetime-local"
                                                value={message?.expiry && moment(message.expiry).isValid() ? moment(message.expiry).format("YYYY-MM-DDTHH:mm") : ""}
                                                onChange={(e) =>
                                                    handleEventNotification("expiry", index, e.target.value, user)
                                                }
                                            />
                                        </InputGroup>
                                    </Col>
                                    <Col xs={5}>
                                        <Alert variant={message?.variant}>
                                            <Contenteditable
                                                placeholder="Enter your announcement here"
                                                onChange={(e) =>
                                                    handleEventNotification("message", index, e, user)
                                                }
                                                value={message?.message} />
                                        </Alert>
                                    </Col>
                                    <Col xs={2}>

                                        <Form.Select
                                            size="sm"
                                            value={message?.variant}
                                            onChange={(e) => handleEventNotification("variant", index, e.target.value, user)}
                                        >
                                            <option value={"info"}>Info</option>
                                            <option value={"success"}>All OK</option>
                                            <option value={"warning"}>Warning</option>
                                            <option value={"danger"}>Urgent</option>
                                        </Form.Select>
                                    </Col>
                                    <Col xs={1}>
                                        <div
                                            style={{
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "center",
                                                gap: "10px",
                                                minHeight: "38px",
                                            }}
                                        >
                                            <Trash
                                                size={24}
                                                style={{ color: "red", cursor: "pointer" }}
                                                onClick={() => handleEventNotification("delete", index)}
                                            />
                                            <Copy
                                                size={24}
                                                style={{ cursor: "pointer" }}
                                                onClick={() => handleEventNotification("duplicate", index, user)}
                                            />
                                        </div>
                                    </Col>
                                </Row>
                            })}
                            {eventMessageFormData && eventMessageFormData.length === 0 && <Row>
                                <Col xs={12}><Alert variant="warning">No announcements have been created for this event. You can add one by clicking the plus sign <Plus size={25} /> above.</Alert></Col>
                            </Row>}
                        </Container>
                    </Modal.Body>
                    <Modal.Footer>
                        <Button variant="primary" disabled={JSON.stringify(eventMessage) === JSON.stringify(eventMessageFormData)} onClick={() => { handleEventNotificationSave() }}>Save Changes</Button>
                        <Button variant="secondary" onClick={() => { handleEventNotificationClose() }}>Close</Button>
                    </Modal.Footer>
                </Modal>
            </div>
            }

        </Container>

    )
}

export default SetupPage;
