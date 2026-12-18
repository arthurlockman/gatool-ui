import {
  ButtonToolbar,
  Button,
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Alert,
} from "react-bootstrap";
import { Children, isValidElement, useEffect, useState } from "react";
import _ from "lodash";
import { useHotkeysContext, useHotkeys } from "react-hotkeys-hook";
import { commonFouls } from "../data/fouls";
import { commonFoulsFTC } from "../data/foulsFTC";
import { commonFoulsFirstGlobal } from "../data/foulsFirstGlobal";
import { isFirstGlobalMode } from "../utils/programConstants";
import { getPlayByPlayDisplayOrder } from "../utils/playByPlayDisplayOrder";

function violationText(node) {
  return Children.toArray(node).map((child) =>
    isValidElement(child) ? violationText(child.props.children) : String(child)
  ).join(" ");
}

function FoulDialogBody({
  step, card, foul, foulData, inPlayoffs, recipients, announcements, matchDetails, displayOrder,
  remapNumberToString, setCard, setStep, setFoul, setRecipient,
}) {
  if (step === "card" || step === "yellowCard") {
    return (
      <div className="foulCardChoices">
        {(step === "yellowCard" ? [
          ["yellow", "Yellow Card"],
          ["secondYellow", "Second Yellow Card"],
        ] : [
          ["yellow", "Yellow Card"],
          ["secondYellow", "Second Yellow Card"],
          ["red", "Red Card"],
        ]).map(([value, label]) => (
          <Button
            key={value}
            variant={value === "red" ? "danger" : "warning"}
            size="lg"
            onClick={() => {
              setCard(value);
              setStep(step === "yellowCard" ? "recipient" : "rule");
            }}
          >{label}</Button>
        ))}
      </div>
    );
  }

  if (step === "rule") {
    const selectedColor = card === "red" ? "red" : "yellow";
    const ruleChoices = _.sortBy(foulData, ["code"]).filter((rule) =>
      ["yellow", "red"].includes(rule.card) &&
      (rule.card === selectedColor ||
        new RegExp(`\\b${selectedColor}\\b`, "i").test(violationText(rule.violation)))
    );
    return (
      <>
        {ruleChoices.length === 0 && (
          <Alert variant="warning">No rules can issue this card.</Alert>
        )}
        <div className="foulRuleChoices">
          {ruleChoices.map((rule) => (
            <Button
              key={rule.code}
              variant={selectedColor === "red" ? "danger" : "warning"}
              size="lg"
              onClick={() => {
                setFoul(rule);
                setStep("recipient");
              }}
            >{rule.code}</Button>
          ))}
        </div>
      </>
    );
  }

  if (step === "recipient") {
    return (
      <FoulRecipientChoices
        inPlayoffs={inPlayoffs}
        matchDetails={matchDetails}
        displayOrder={displayOrder}
        remapNumberToString={remapNumberToString}
        recipients={recipients}
        onSelect={(value) => setRecipient((selected) => selected.includes(value)
          ? selected.filter((item) => item !== value) : [...selected, value])}
      />
    );
  }

  if (step === "detail") {
    return (
      <div className="foulAnnouncementBody text-center">
        <p><i>Announce match score results first. Then read this script to the audience TWICE.</i></p>
        {[...announcements, { recipients, card, foul }].map((entry, index) => (
          <p key={index}><b>{getAnnouncement(inPlayoffs, entry.recipients, entry.card, entry.foul)}</b></p>
        ))}
      </div>
    );
  }

  return (
    <>
      <h5>{foul?.text}</h5>
      <p><i>Violation: {foul?.violation}</i></p>
    </>
  );
}

function FoulRecipientChoices({ inPlayoffs, matchDetails, displayOrder, remapNumberToString, onSelect, recipients }) {
  const allianceOrder = displayOrder[0]?.startsWith("Red")
    ? ["Red", "Blue"] : ["Blue", "Red"];
  return (
    <>
      {!inPlayoffs && !matchDetails?.teams?.some((team) => team.teamNumber) && (
        <Alert variant="warning">No teams are available for this match.</Alert>
      )}
      <div className="foulRecipientChoices">
        {allianceOrder.map((alliance) => (
          <div key={alliance} className="foulAllianceChoices" role="group" aria-label={`${alliance} Alliance`}>
            {inPlayoffs ? (
              <Button
                variant={alliance === "Red" ? "danger" : "primary"}
                size="lg"
                active={recipients.includes(alliance)}
                aria-pressed={recipients.includes(alliance)}
                onClick={() => onSelect(alliance)}
              >{alliance} Alliance</Button>
            ) : displayOrder.filter((station) => station.startsWith(alliance)).map((station) => {
              const team = matchDetails?.teams?.find((entry) => entry.station === station);
              return team?.teamNumber ? (
                <Button
                  key={station}
                  variant={alliance === "Red" ? "danger" : "primary"}
                  size="lg"
                  active={recipients.includes(remapNumberToString(team.teamNumber))}
                  aria-pressed={recipients.includes(remapNumberToString(team.teamNumber))}
                  onClick={() => onSelect(remapNumberToString(team.teamNumber))}
                >{remapNumberToString(team.teamNumber)}</Button>
              ) : null;
            })}
          </div>
        ))}
      </div>
    </>
  );
}

function FoulList({ foulData, handleShow }) {
  const sorted = _.sortBy(foulData, ["card", "code", "rp"]);
  const cardFouls = sorted.filter((foul) => foul.card === "red" || foul.card === "yellow");
  const otherFouls = sorted.filter((foul) => foul.card !== "red" && foul.card !== "yellow");
  return [...cardFouls, ...otherFouls].map((foul) => (
    <Button
      onClick={() => handleShow(foul)}
      className="foulButtons"
      variant={foul.card === "yellow" ? "warning" : foul.card === "red" ? "danger" : "info"}
      key={foul.code}
    >
      {foul.rp && <><b>RP</b>{" "}</>}
      {foul.code}
    </Button>
  ));
}

function getAnnouncement(inPlayoffs, recipients, card, foul) {
  const names = recipients.length > 1
    ? `${recipients.slice(0, -1).join(", ")} and ${recipients[recipients.length - 1]}`
    : recipients[0];
  const subject = inPlayoffs
    ? recipients.length > 1 ? `The ${names} Alliances` : `The ${names} Alliance`
    : `${recipients.length > 1 ? "Teams" : "Team"} ${names}`;
  const description = card === "secondYellow"
    ? "a second Yellow card, escalating to a Red card,"
    : `a ${card === "red" ? "Red" : "Yellow"} card`;
  return `${subject} ${recipients.length > 1 ? "are each" : "is"} receiving ${description} for ${foul.code} – ${foul.name}`;
}

function getDialogTitle(step, inPlayoffs, card, foul) {
  if (step === "card" || step === "yellowCard") return "Choose a card";
  if (step === "rule") return "Choose a foul by rule number";
  if (step === "recipient") return `Choose one or more ${inPlayoffs ? "Alliances" : "teams"} for ${foul.code}`;
  if (step === "detail") return `${card === "yellow" ? "Yellow" : "Red"} card announcement`;
  return `${foul?.code}: ${foul?.name}`;
}

function getFoulData(ftcMode, firstGlobalMode) {
  if (firstGlobalMode) return commonFoulsFirstGlobal;
  return ftcMode ? commonFoulsFTC : commonFouls;
}

function FoulDialogHeading({ step, inPlayoffs, card, foul }) {
  return (
    <div className={step === "detail" ? "w-100 text-center foulAnnouncementHeading" : undefined}>
      <b id="foul-dialog-title">
        {getDialogTitle(step, inPlayoffs, card, foul)}
      </b>
    </div>
  );
}

function FoulDialogFooter({ step, foul, foulFirst, effectiveColor, handleClose, setStep, setFoul, setCard, recipients, onAddCard, hasMultipleFouls }) {
  function goBack() {
    if (step === "foulDetails") {
      setStep("detail");
      return;
    }
    if (step === "detail") setStep("recipient");
    else if (step === "recipient" && foulFirst) {
      setCard(null);
      setStep("yellowCard");
    }
    else {
      setFoul(null);
      setStep(step === "recipient" ? "rule" : "card");
    }
  }

  return (
    <ModalFooter>
      {step && step !== "card" && step !== "yellowCard" &&
        !(step === "recipient" && foulFirst && foul?.card === "red") && (
        <Button variant="secondary" onClick={goBack}>Back</Button>
      )}
      {step === "detail" && (
        <>
          {!hasMultipleFouls && <Button variant="info" onClick={() => setStep("foulDetails")}>Foul Details</Button>}
          <Button variant="primary" onClick={onAddCard}>Add Card</Button>
        </>
      )}
      {step === "recipient" && <Button variant="success" disabled={recipients.length === 0} onClick={() => setStep("detail")}>Next</Button>}
      <Button
        variant={effectiveColor === "yellow" ? "warning" : "danger"}
        onClick={handleClose}
        id="closeFoul"
      >
        {step === "detail" ? "Close Fouls" : step && step !== "foulDetails" ? "Cancel" : `Close ${foul?.code}`}
      </Button>
    </ModalFooter>
  );
}

function FoulButtons({
  currentYear,
  ftcMode = null,
  matchDetails,
  displayOrder = getPlayByPlayDisplayOrder(ftcMode, false),
  remapNumberToString = (number) => number,
  renderAnnouncementActions,
}) {
  const [showFoul, setShowFoul] = useState(false);
  const [foul, setFoul] = useState(null);
  const [step, setStep] = useState(null);
  const [card, setCard] = useState(null);
  const [recipients, setRecipient] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [foulFirst, setFoulFirst] = useState(false);
  const { disableScope, enableScope } = useHotkeysContext();

  const firstGlobalMode = isFirstGlobalMode(ftcMode);
  const foulData = getFoulData(ftcMode, firstGlobalMode);

  useEffect(() => {
    if (!showFoul) return;
    disableScope("matchNavigation");
    disableScope("tabNavigation");
    enableScope("foulDialog");
    return () => {
      enableScope("matchNavigation");
      enableScope("tabNavigation");
      disableScope("foulDialog");
    };
  }, [showFoul, disableScope, enableScope]);

  const handleShow = (foul) => {
    const isCardFoul = foul.card === "yellow" || foul.card === "red";
    setFoulFirst(isCardFoul);
    setStep(foul.card === "yellow" ? "yellowCard" : foul.card === "red" ? "recipient" : null);
    setCard(foul.card === "red" ? "red" : null);
    setRecipient([]);
    setAnnouncements([]);
    setShowFoul(true);
    setFoul(foul);
  };

  const handleClose = () => {
    setShowFoul(false);
  };

  useHotkeys("enter", handleClose, {
    scopes: "foulDialog",
  });

  const fullScreen = foul?.code === "LOOKUP";
  const inPlayoffs = ["playoff", "finals"].includes(
    matchDetails?.tournamentLevel?.toLowerCase()
  );
  const effectiveColor = step === "foulDetails" ? foul?.card
    : card === "secondYellow" ? "red" : card || foul?.card;

  const announceFoul = () => {
    setFoul(null);
    setFoulFirst(false);
    setCard(null);
    setRecipient([]);
    setAnnouncements([]);
    setStep("card");
    setShowFoul(true);
  };

  const addCard = () => {
    setAnnouncements((previous) => [...previous, { recipients, card, foul }]);
    setRecipient([]);
    setFoul(null);
    setCard(null);
    setFoulFirst(false);
    setStep("card");
  };

  return (
    <>
      {renderAnnouncementActions?.(announceFoul)}
      <ButtonToolbar
        style={{
          alignContent: "center",
          width: "100%",
          display: "block",
          marginTop: "10px",
        }}
      >
        <Button
          className="foulButtons"
          size="lg"
          onClick={announceFoul}
        >
          Announce Card
        </Button>
        <FoulList foulData={foulData} handleShow={handleShow} />

        {!firstGlobalMode && (
          <Button
            className={"foulButtons"}
            key={"foulLookup"}
            onClick={() => {
              handleShow({
                year: currentYear,
                code: "LOOKUP",
                name: "Lookup Foul",
                level: null,
                card: null,
                rp: null,
                text: (
                  <div style={{ height: "calc(100vh - 200px)" }}>
                    <iframe
                      width="100%"
                      height="100%"
                      src={
                        ftcMode
                          ? "https://ftc.game/cm-html"
                          : `https://frctools.com/${currentYear}`
                      }
                      title="Foul Lookup"
                    />
                  </div>
                ),
                violation: <></>,
              });
            }}
          >
            Lookup Foul...
          </Button>
        )}
      </ButtonToolbar>
      <Modal
        centered={true}
        show={showFoul}
        onHide={handleClose}
        fullscreen={fullScreen}
        size={step && step !== "foulDetails" ? "lg" : undefined}
        aria-labelledby="foul-dialog-title"
      >
        <ModalHeader
          className={
            effectiveColor === "red" ? "btn btn-danger" : "btn btn-warning"
          }
        >
          <FoulDialogHeading step={step} inPlayoffs={inPlayoffs} card={card} foul={foul} />
        </ModalHeader>
        <ModalBody>
          <FoulDialogBody
            step={step}
            card={card}
            foul={foul}
            foulData={foulData}
            inPlayoffs={inPlayoffs}
            recipients={recipients}
            announcements={announcements}
            matchDetails={matchDetails}
            displayOrder={displayOrder}
            remapNumberToString={remapNumberToString}
            setCard={setCard}
            setStep={setStep}
            setFoul={setFoul}
            setRecipient={setRecipient}
          />
        </ModalBody>
        <FoulDialogFooter
          step={step}
          foul={foul}
          foulFirst={foulFirst}
          effectiveColor={effectiveColor}
          handleClose={handleClose}
          setStep={setStep}
          setFoul={setFoul}
          setCard={setCard}
          recipients={recipients}
          onAddCard={addCard}
          hasMultipleFouls={announcements.length > 0}
        />
      </Modal>
    </>
  );
}

export default FoulButtons;
