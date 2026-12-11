import { useEffect, useState } from "react";
import { Button, CloseButton, Col, Form, Modal, Row } from "react-bootstrap";
import moment from "moment";
import { useEventData } from "../contexts/EventDataContext";
import { useSettings } from "../contexts/SettingsContext";
import { UseAuthClient } from "../contextProviders/AuthClientContext";
import { ftcBaseURL } from "../utils/programConstants";

const impacts = [
  "No change in ranking points (W/L/T also stays the same)",
  "Ranking points change, but the W/L/T record stays the same",
  "Ranking points change, including the W/L/T record",
];

const reasons = [
  "an ARENA FAULT that was MATCH affecting",
  "the MATCH being stopped prematurely",
];

function scheduleRows(schedule) {
  const rows = schedule?.schedule?.schedule ?? schedule?.schedule;
  return Array.isArray(rows) ? rows : [];
}

function matchPhase(match) {
  const level = match?.tournamentLevel?.toLowerCase();
  if (level === "playoff" || level === "finals") return "playoff";
  if (level === "qualification" || level === "qual") return "qualification";
  return null;
}

function getScheduleContext(data, hidePracticeSchedule) {
  const quals = scheduleRows(data.qualSchedule);
  const practice = scheduleRows(data.practiceSchedule);
  const includePractice = practice.length > 0 && (
    quals.length === 0 ||
    (!hidePracticeSchedule && moment().isBefore(moment(quals[0]?.startTime).subtract(20, "minutes")))
  );
  const schedule = [
    ...(includePractice ? practice : []),
    ...scheduleRows(data.offlinePlayoffSchedule),
    ...quals,
    ...scheduleRows(data.playoffSchedule),
  ];
  const current = schedule[data.currentMatch - 1];
  const phase = matchPhase(current);
  const matches = schedule
    .map((match, index) => ({ match, index }))
    .filter(({ match }) => matchPhase(match) === phase && phase);
  return { matches, currentIndex: data.currentMatch - 1, phase, qualCount: quals.length };
}

function matchLabel(match, qualCount, showField) {
  const label = matchPhase(match) === "qualification"
    ? `${match.description} of ${qualCount}` : match.description;
  return showField && match.fieldNumber != null ? `${label} (Field ${match.fieldNumber})` : label;
}

function MatchPicker({ id, value, onChange, entries, qualCount, showField }) {
  return (
    <>
      <Form.Select id={id} aria-label="Match" value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">Choose a scheduled match</option>
        {entries.map(({ match, index }) => (
          <option key={index} value={index}>{matchLabel(match, qualCount, showField)}</option>
        ))}
      </Form.Select>
    </>
  );
}

function selectedMatch(value, entries) {
  return entries.find(({ index }) => String(index) === value);
}

function fieldText(match) {
  if (match.fieldNumber != null) return ` on Field ${match.fieldNumber}`;
  const field = String(match.field ?? "").trim();
  if (!field) return "";
  if (/^\d+$/.test(field)) return ` on Field ${field}`;
  return /^field\b/i.test(field) ? ` on ${field}` : ` on the ${field} field`;
}

function findRawField(match, rows, phase) {
  if (phase === "playoff" && match.series == null) return null;
  const number = match.originalMatchNumber ?? match.matchNumber;
  const candidates = rows.filter((row) =>
    String(row.matchNumber) === String(number) &&
    (phase !== "playoff" || String(row.series) === String(match.series))
  );
  const sameTime = candidates.filter((row) => row.startTime && row.startTime === match.startTime);
  const found = sameTime.length === 1 ? sameTime[0] : candidates.length === 1 ? candidates[0] : null;
  return found?.field ?? null;
}

function addScheduleFields(matches, rows, phase) {
  return matches.map((entry) => {
    if (fieldText(entry.match)) return entry;
    const field = findRawField(entry.match, rows, phase);
    return field == null ? entry : { ...entry, match: { ...entry.match, field } };
  });
}

function useScheduleFields(data, phase, matches) {
  const [httpClient] = UseAuthClient();
  const year = data.selectedYear?.value;
  const code = data.selectedEvent?.value?.code;
  const source = phase === "playoff" ? data.playoffSchedule?.dataSource : data.qualSchedule?.dataSource;
  const onlineSchedule = data.ftcMode?.value === "FTCOnline" ||
    (data.ftcMode?.value === "FTCLocal" && source === "FTC API");
  const shouldLoad = onlineSchedule && year && code &&
    !code.includes("OFFLINE") && !code.includes("PRACTICE") &&
    matches.some(({ match }) => !fieldText(match));
  const [result, setResult] = useState({ status: shouldLoad ? "loading" : "ready", rows: [] });

  useEffect(() => {
    if (!shouldLoad) return undefined;
    const controller = new AbortController();
    setResult({ status: "loading", rows: [] });
    async function loadFields() {
      try {
        const path = `${encodeURIComponent(year)}/schedule/${encodeURIComponent(code)}/${phase === "playoff" ? "Playoff" : "Qual"}`;
        const response = await httpClient.getNoAuth(path, ftcBaseURL, undefined, undefined, controller.signal);
        if (!response.ok) throw new Error(`FTC schedule request failed (${response.status}).`);
        const payload = await response.json();
        if (!Array.isArray(payload.schedule)) throw new Error("FTC schedule response has no schedule array.");
        if (!controller.signal.aborted) setResult({ status: "ready", rows: payload.schedule });
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Could not load FTC schedule fields:", error);
          setResult({ status: "error", rows: [] });
        }
      }
    }
    loadFields();
    return () => controller.abort();
  }, [httpClient, year, code, phase, shouldLoad]);

  return result;
}

function announcement({ type, match, phase, impact, timing, afterMatch, minutes, reason, eventLabel, showField }) {
  const name = match.description || `${phase === "playoff" ? "Playoff" : "Qualification"} Match ${match.matchNumber}`;
  const location = `${showField ? fieldText(match) : ""}${eventLabel ? ` at ${eventLabel}` : ""}`;
  if (type === "repost") {
    const outcome = [
      "Ranking points and win-loss-tie records remain unchanged.",
      "Ranking points have changed, but win-loss-tie records remain unchanged.",
      "Ranking points and win-loss-tie records have changed.",
    ][Number(impact)];
    return `The results for ${name}${location} have been reposted. ${outcome} Please check the updated results.`;
  }
  const when = {
    after: afterMatch ? `after ${afterMatch.description}` : "",
    day: "at the end of the day",
    lunch: "right before lunch",
    minutes: `in ${minutes} ${Number(minutes) === 1 ? "minute" : "minutes"}`,
  }[timing];
  const why = reason === "0" ? "an arena fault that affected the match" : "the match stopping prematurely";
  return `${name}${location} will be replayed ${when} because of ${why}. Teams, please be ready for the replay.`;
}

function ReplayTiming({ timing, chooseTiming, after, setAfter, afterEntries, qualCount, minutes, setMinutes, chooseMinutes, pickedAfter, showField }) {
  const options = [
    { value: "after", label: "After match" },
    { value: "day", label: "At the end of the day" },
    { value: "lunch", label: "Right before lunch" },
    { value: "minutes", label: "In a number of minutes" },
  ];
  return (
    <>
      <ChoiceButtons label="Choose the replay time" options={options} value={timing} onChange={chooseTiming} />
      {timing === "after" && (
        <div className="mt-3">
          <MatchPicker id="after-match" value={after} onChange={setAfter} entries={afterEntries} qualCount={qualCount} showField={showField} />
          {after && !pickedAfter && <p className="text-danger mt-2">Choose a scheduled match at or after the currently selected match.</p>}
        </div>
      )}
      {timing === "minutes" && (
        <Form.Group className="mt-3">
          <Form.Label className="fw-bold" htmlFor="replay-minutes">Minutes</Form.Label>
          <Form.Control id="replay-minutes" type="number" min="1" step="1" inputMode="numeric" value={minutes} onChange={(event) => setMinutes(event.target.value)} />
          <div className="mt-2">
            <ChoiceButtons label="Suggested minutes" variant="secondary" options={Array.from({ length: 12 }, (_, index) => ({ value: String((index + 1) * 5), label: `${(index + 1) * 5} minutes` }))} value={minutes} onChange={chooseMinutes} />
          </div>
        </Form.Group>
      )}
    </>
  );
}

function ChoiceButtons({ label, options, value, onChange, variant }) {
  const variants = ["primary", "success", "danger", "secondary"];
  return (
    <div role="group" aria-label={label}>
      <p className="mb-2 fw-bold">{label}</p>
      <Row xs={Math.min(options.length, 4)} className="g-2">
        {options.map((option, index) => (
          <Col key={option.value} className="d-flex">
            <Button className="w-100 text-white text-center text-wrap d-flex align-items-center justify-content-center" variant={variant ?? variants[index % variants.length]} active={value === option.value} aria-pressed={value === option.value} onClick={() => onChange(option.value)}>
              {option.label}
            </Button>
          </Col>
        ))}
      </Row>
    </div>
  );
}

function isTimingValid(timing, pickedAfter, minutes) {
  if (!timing) return false;
  if (timing === "after") return Boolean(pickedAfter);
  if (timing === "minutes") return Number.isInteger(Number(minutes)) && Number(minutes) > 0;
  return true;
}

function AnnouncementContent(props) {
  const { step, finalStep, type, phase, match, setMatch, choices, qualCount, picked, impact, chooseImpact, reason, chooseReason, scriptReady, timing, pickedAfter, minutes, eventLabel, fieldPending, showField } = props;
  if (step === 0) {
    return (
      <>
        <p className="fw-bold">Choose a {phase === "playoff" ? "playoff" : "qualification"} match up to the currently selected match.</p>
        <MatchPicker id="announcement-match" value={match} onChange={setMatch} entries={choices} qualCount={qualCount} showField={showField} />
        {match && !picked && <p className="text-danger mt-2">Choose an available scheduled match.</p>}
        {showField && picked && !fieldPending && !fieldText(picked.match) && <p className="text-warning mt-2">The field for this match could not be determined from the schedule.</p>}
      </>
    );
  }
  if (step === 1 && type === "repost") {
    return (
      <ChoiceButtons label="Choose the impact" options={impacts.map((label, index) => ({ value: String(index), label }))} value={impact} onChange={chooseImpact} />
    );
  }
  if (step === 1) return <ReplayTiming {...props} />;
  if (step === 2 && type === "replay") {
    return (
      <ChoiceButtons label="Choose the replay reason" options={reasons.map((label, index) => ({ value: String(index), label }))} value={reason} onChange={chooseReason} />
    );
  }
  if (step !== finalStep) return null;
  if (fieldPending) return null;
  if (!scriptReady) return <p className="text-danger">The selected match or replay time is no longer available. Go back and choose again.</p>;
  return (
    <>
      {showField && !fieldText(picked.match) && <p className="text-warning">The field for this match could not be determined from the schedule.</p>}
      <p className="fs-4">{announcement({ type, match: picked.match, phase, impact, timing, afterMatch: pickedAfter?.match, minutes, reason, eventLabel, showField })}</p>
    </>
  );
}

function AnnouncementAlerts({ fieldPending, fields, picked, step, finalStep, type, timingValid }) {
  return (
    <>
      {fieldPending && <p role="status">Loading the FTC schedule field assignment...</p>}
      {fields.status === "error" && picked && !fieldText(picked.match) && <p className="text-danger">Could not load field assignments from the FTC schedule.</p>}
      {step > 0 && step < finalStep && !picked && <p className="text-danger">The selected match is no longer available. Go back and choose another match.</p>}
      {step === 2 && type === "replay" && !timingValid && <p className="text-danger">The replay time is no longer available. Go back and choose another time.</p>}
    </>
  );
}

function AnnouncementDialog({ type, onClose, context, eventLabel }) {
  const data = useEventData();
  const showField = Boolean(data.ftcMode);
  const { currentIndex, phase, qualCount } = context;
  const fields = useScheduleFields(data, phase, context.matches);
  const matches = addScheduleFields(context.matches, fields.rows, phase);
  const [step, setStep] = useState(0);
  const [match, setMatch] = useState("");
  const [impact, setImpact] = useState("");
  const [timing, setTiming] = useState("");
  const [after, setAfter] = useState("");
  const [minutes, setMinutes] = useState("5");
  const [reason, setReason] = useState("");
  const choices = matches.filter(({ index }) => index <= currentIndex);
  const picked = selectedMatch(match, choices);
  const afterEntries = matches.filter(({ index }) => index >= currentIndex);
  const pickedAfter = selectedMatch(after, afterEntries);
  const timingValid = isTimingValid(timing, pickedAfter, minutes);
  const fieldPending = fields.status === "loading" && picked && !fieldText(picked.match);
  const canAdvance = Boolean(picked) && !fieldPending;
  const canContinue = canAdvance && (step === 0 ||
    (type === "repost" ? impact !== "" : step === 1 ? timingValid : reason !== "" && timingValid));
  const finalStep = type === "repost" ? 2 : 3;
  const scriptReady = canAdvance && (type === "repost" ? impact !== "" : timingValid && reason !== "");
  function chooseImpact(value) {
    setImpact(value);
    if (canAdvance) setStep(2);
  }
  function chooseTiming(value) {
    setTiming(value);
    if (canAdvance && (value === "day" || value === "lunch")) setStep(2);
  }
  function chooseMinutes(value) {
    setMinutes(value);
    if (canAdvance) setStep(2);
  }
  function chooseReason(value) {
    setReason(value);
    if (canAdvance && timingValid) setStep(3);
  }
  return (
    <Modal show onHide={onClose} size="lg" centered aria-labelledby="match-announcement-title">
      <Modal.Header className="bg-primary text-white position-relative">
        <Modal.Title id="match-announcement-title" className="w-100 text-center px-4">{type === "repost" ? "Match repost" : "Match replay"} announcement</Modal.Title>
        <CloseButton variant="white" className="position-absolute end-0 me-3" aria-label="Close announcement" onClick={onClose} />
      </Modal.Header>
      <Modal.Body>
        <AnnouncementAlerts fieldPending={fieldPending} fields={fields} picked={picked} step={step} finalStep={finalStep} type={type} timingValid={timingValid} />
        <AnnouncementContent step={step} finalStep={finalStep} type={type} phase={phase} match={match} setMatch={setMatch} choices={choices} qualCount={qualCount} picked={picked} impact={impact} chooseImpact={chooseImpact} timing={timing} chooseTiming={chooseTiming} after={after} setAfter={setAfter} afterEntries={afterEntries} pickedAfter={pickedAfter} minutes={minutes} setMinutes={setMinutes} chooseMinutes={chooseMinutes} reason={reason} chooseReason={chooseReason} scriptReady={scriptReady} eventLabel={eventLabel} fieldPending={fieldPending} showField={showField} />
      </Modal.Body>
      <Modal.Footer>
        {step > 0 && <Button variant="primary" onClick={() => setStep(step - 1)}>Back</Button>}
        <Button variant="secondary" onClick={onClose}>Close</Button>
        {step < finalStep && <Button variant="success" onClick={() => setStep(step + 1)} disabled={!canContinue}>Next</Button>}
      </Modal.Footer>
    </Modal>
  );
}

export default function MatchAnnouncements({ onAnnouncePenalty }) {
  const data = useEventData();
  const { hidePracticeSchedule } = useSettings();
  const [type, setType] = useState(null);
  const context = getScheduleContext(data, hidePracticeSchedule);
  return (
    <>
      <Row className="mt-3" aria-label="Match announcements">
        <Col xs={4}>
          <Button size="lg" className="w-100 h-100" onClick={onAnnouncePenalty}>Announce Card</Button>
        </Col>
        <Col xs={4}>
          <Button size="lg" className="w-100 h-100" disabled={!context.phase} onClick={() => setType("replay")}>Match Replay</Button>
        </Col>
        <Col xs={4}>
          <Button size="lg" className="w-100 h-100" disabled={!context.phase} onClick={() => setType("repost")}>Match Repost</Button>
        </Col>
      </Row>
      {!context.phase && <p>Select a qualification or playoff match on Announce or Play by Play to create a replay or repost announcement.</p>}
      {type && context.phase && (
        <AnnouncementDialog key={`${type}-${data.ftcMode?.value}-${data.selectedYear?.value}-${data.selectedEvent?.value?.code}-${context.phase}`} type={type} onClose={() => setType(null)} context={context} eventLabel={data.eventLabel} />
      )}
    </>
  );
}
