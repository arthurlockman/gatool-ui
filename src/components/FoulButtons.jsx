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

function FoulButtons({
  currentYear,
  ftcMode = null,
  matchDetails,
  displayOrder = getPlayByPlayDisplayOrder(ftcMode, false),
  remapNumberToString = (number) => number,
}) {
  const [showFoul, setShowFoul] = useState(false);
  const [foul, setFoul] = useState(null);
  const [step, setStep] = useState(null);
  const [card, setCard] = useState(null);
  const [recipient, setRecipient] = useState(null);
  const { disableScope, enableScope } = useHotkeysContext();

  const firstGlobalMode = isFirstGlobalMode(ftcMode);
  const foulData = firstGlobalMode
    ? commonFoulsFirstGlobal
    : ftcMode
    ? commonFoulsFTC
    : commonFouls;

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
    setStep(null);
    setCard(null);
    setRecipient(null);
    setShowFoul(true);
    setFoul(foul);
  };

  const handleClose = () => {
    setShowFoul(false);
    setStep(null);
    setCard(null);
    setRecipient(null);
    setFoul(null);
  };

  useHotkeys("enter", handleClose, {
    scopes: "foulDialog",
  });

  const fullScreen = foul?.code === "LOOKUP";
  const inPlayoffs = ["playoff", "finals"].includes(
    matchDetails?.tournamentLevel?.toLowerCase()
  );
  const selectedColor = card === "red" ? "red" : "yellow";
  const ruleChoices = _.sortBy(foulData, ["code"]).filter((rule) =>
    ["yellow", "red"].includes(rule.card) &&
    (rule.card === selectedColor ||
      new RegExp(`\\b${selectedColor}\\b`, "i").test(violationText(rule.violation)))
  );
  const allianceOrder = displayOrder[0]?.startsWith("Red")
    ? ["Red", "Blue"] : ["Blue", "Red"];
  const announcement = recipient && foul
    ? `${inPlayoffs ? `The ${recipient} Alliance` : `Team ${recipient}`} is receiving ${
        card === "secondYellow"
          ? "a second Yellow card, escalating to a Red card,"
          : `a ${card === "red" ? "Red" : "Yellow"} card`
      } for ${foul.code} – ${foul.name}`
    : null;
  const effectiveColor = card === "secondYellow" ? "red" : card || foul?.card;

  return (
    <>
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
          onClick={() => {
            setFoul(null);
            setCard(null);
            setRecipient(null);
            setStep("card");
            setShowFoul(true);
          }}
        >
          Announce Foul
        </Button>
        {_.filter(
          _.sortBy(foulData, ["card", "code", "rp"]),
          (foul) => {
            return foul.card === "red" || foul.card === "yellow";
          }
        ).map((foul) => {
          return (
            <Button
              onClick={() => handleShow(foul)}
              className={"foulButtons"}
              variant={
                foul?.card === "yellow"
                  ? "warning"
                  : foul?.card === "red"
                  ? "danger"
                  : ""
              }
              key={foul.code}
            >
              {foul?.rp ? (
                <>
                  <b>RP</b>{" "}
                </>
              ) : (
                ""
              )}
              {foul.code}
            </Button>
          );
        })}
        {_.filter(
          _.sortBy(foulData, ["card", "code", "rp"]),
          (foul) => {
            return foul.card !== "red" && foul.card !== "yellow";
          }
        ).map((foul) => {
          return (
            <Button
              onClick={() => handleShow(foul)}
              className={"foulButtons"}
              variant={"info"}
              key={foul.code}
            >
              {foul?.rp ? (
                <>
                  <b>RP</b>{" "}
                </>
              ) : (
                ""
              )}
              {foul.code}
            </Button>
          );
        })}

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
        size={step ? "lg" : undefined}
        aria-labelledby="foul-dialog-title"
      >
        <ModalHeader
          className={
            effectiveColor === "red" ? "btn btn-danger" : "btn btn-warning"
          }
        >
          <b id="foul-dialog-title">
            {step === "card" ? "Choose a card"
              : step === "rule" ? "Choose a foul by rule number"
              : step === "recipient" ? `Choose ${inPlayoffs ? "an alliance" : "a team"}`
              : announcement || `${foul?.code}: ${foul?.name}`}
          </b>
        </ModalHeader>
        <ModalBody>
          {step === "card" ? (
            <div className="foulCardChoices">
              {[
                ["yellow", "Yellow Card"],
                ["secondYellow", "Second Yellow Card"],
                ["red", "Red Card"],
              ].map(([value, label]) => (
                <Button
                  key={value}
                  variant={value === "red" ? "danger" : "warning"}
                  size="lg"
                  onClick={() => {
                    setCard(value);
                    setStep("rule");
                  }}
                >{label}</Button>
              ))}
            </div>
          ) : step === "rule" ? (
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
          ) : step === "recipient" ? (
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
                        onClick={() => {
                          setRecipient(alliance);
                          setStep("detail");
                        }}
                      >{alliance} Alliance</Button>
                    ) : displayOrder.filter((station) => station.startsWith(alliance)).map((station) => {
                      const team = matchDetails?.teams?.find((entry) => entry.station === station);
                      return team?.teamNumber ? (
                        <Button
                          key={station}
                          variant={alliance === "Red" ? "danger" : "primary"}
                          size="lg"
                          onClick={() => {
                            setRecipient(remapNumberToString(team.teamNumber));
                            setStep("detail");
                          }}
                        >{remapNumberToString(team.teamNumber)}</Button>
                      ) : null;
                    })}
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              <h5>{foul?.text}</h5>
              <p><i>Violation: {foul?.violation}</i></p>
            </>
          )}
        </ModalBody>
        <ModalFooter>
          {step && step !== "card" && (
            <Button variant="secondary" onClick={() => {
              setRecipient(null);
              if (step === "detail") setStep("recipient");
              else {
                setFoul(null);
                setStep(step === "recipient" ? "rule" : "card");
              }
            }}>Back</Button>
          )}
          <Button
            variant={effectiveColor === "yellow" ? "warning" : "danger"}
            onClick={handleClose}
            id={"closeFoul"}
          >
            {step && step !== "detail" ? "Cancel" : `Close ${foul?.code}`}
          </Button>
        </ModalFooter>
      </Modal>
    </>
  );
}

export default FoulButtons;
