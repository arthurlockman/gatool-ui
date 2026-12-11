import { useEffect, useState } from "react";
import _ from "lodash";
import moment from "moment";
import Select from "react-select";
import { Alert, Button, Col, Container, Form, Modal, Row } from "react-bootstrap";
import { toast } from "react-toastify";
import { UseAuthClient } from "../contextProviders/AuthClientContext";

// Season year choices generated around the calendar year so this tool keeps
// working without a UI release when the next season starts.
const seasonYearOptions = _.range(moment().year() - 2, moment().year() + 3).map((year) => ({
  value: year,
  label: String(year),
}));

/**
 * One line of the confirmation modal describing a program's current season,
 * e.g. "FRC: 2026 → 2027" when changed, or "FRC: stays at 2026" when not.
 */
function SeasonLine({ label, saved, selected }) {
  const changed = saved != null && selected !== saved;
  return (
    <div>
      <b>{label}:</b>{" "}
      {changed ? (
        <>
          {saved} <span className="text-muted">→</span> <b>{selected}</b>
        </>
      ) : (
        <>stays at {saved ?? "unknown"}</>
      )}
    </div>
  );
}

/**
 * Confirmation dialog shown before saving current seasons. Warns that the
 * global high-scores jobs pick up the change immediately.
 */
function ConfirmSeasonsModal({ show, saving, saved, selected, onClose, onSave }) {
  return (
    <Modal show={show} onHide={onClose} centered>
      <Modal.Header closeButton>
        <Modal.Title>Update current seasons?</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <p>
          The global high-scores jobs will start using the new season
          immediately after you save.
        </p>
        <SeasonLine label="FRC" saved={saved?.frc} selected={selected?.frc} />
        <SeasonLine label="FTC" saved={saved?.ftc} selected={selected?.ftc} />
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="primary" onClick={onSave} disabled={saving}>
          {saving ? "Saving..." : "Save Changes"}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}

/**
 * Admin tool for viewing and editing the season the gatool API treats as
 * current for FRC and FTC. Changes take effect immediately for the global
 * high-scores jobs. The parent page only renders this for admins.
 */
function SeasonSettingsTab() {
  const [httpClient] = UseAuthClient();
  const [seasons, setSeasons] = useState(null);
  const [seasonsLoading, setSeasonsLoading] = useState(false);
  const [seasonsError, setSeasonsError] = useState("");
  const [selectedFrcYear, setSelectedFrcYear] = useState(null);
  const [selectedFtcYear, setSelectedFtcYear] = useState(null);
  const [savingSeasons, setSavingSeasons] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    let active = true;
    setSeasonsLoading(true);
    setSeasonsError("");
    httpClient
      .get("system/seasons")
      .then(async (response) => {
        if (response?.status !== 200 || typeof response.json !== "function") {
          throw new Error(response?.statusText || "Could not load current seasons");
        }
        const data = await response.json();
        if (active) applySeasons(data);
      })
      .catch(() => {
        if (active) setSeasonsError("Could not load current seasons.");
      })
      .finally(() => {
        if (active) setSeasonsLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [httpClient]);

  /**
   * Applies a seasons payload from the API to state, keeping the selects in
   * sync with the saved values.
   * @function applySeasons
   * @param {object} data - { frc, ftc, updatedBy, updatedAt }
   */
  const applySeasons = (data) => {
    setSeasons(data);
    setSelectedFrcYear(
      data?.frc != null ? { value: data.frc, label: String(data.frc) } : null
    );
    setSelectedFtcYear(
      data?.ftc != null ? { value: data.ftc, label: String(data.ftc) } : null
    );
  };

  const handleSaveSeasons = async () => {
    setSavingSeasons(true);
    try {
      const response = await httpClient.put("system/seasons", {
        frc: selectedFrcYear?.value,
        ftc: selectedFtcYear?.value,
      });
      if (response?.status !== 200 || typeof response.json !== "function") {
        throw new Error(response?.statusText || "Unknown error");
      }
      const data = await response.json();
      applySeasons(data);
      toast.success("Current seasons saved successfully.");
    } catch (e) {
      toast.error(`Save failed: ${e.message || "Unknown error"}. Please try again.`);
    } finally {
      setSavingSeasons(false);
      setShowConfirm(false);
    }
  };

  const selectedSeasons = {
    frc: selectedFrcYear?.value,
    ftc: selectedFtcYear?.value,
  };

  return (
    <Container>
      <h5>Current Seasons</h5>
      <p>
        Sets the season the gatool API treats as current for each program.
        Changes take effect immediately for the global high-scores jobs. The
        season menus on the Setup page ship with each gatool release and are
        not affected by this setting.
      </p>
      {seasonsError && <Alert variant="danger">{seasonsError}</Alert>}
      <Row>
        <Col sm={3}>
          <Form.Group className="mb-3" controlId="frcSeason">
            <Form.Label>FRC Current Season</Form.Label>
            <Select
              aria-label="FRC current season"
              options={seasonYearOptions}
              value={selectedFrcYear}
              onChange={setSelectedFrcYear}
              isDisabled={seasonsLoading || savingSeasons}
              placeholder={seasonsLoading ? "Loading..." : "Select a year"}
            />
          </Form.Group>
        </Col>
        <Col sm={3}>
          <Form.Group className="mb-3" controlId="ftcSeason">
            <Form.Label>FTC Current Season</Form.Label>
            <Select
              aria-label="FTC current season"
              options={seasonYearOptions}
              value={selectedFtcYear}
              onChange={setSelectedFtcYear}
              isDisabled={seasonsLoading || savingSeasons}
              placeholder={seasonsLoading ? "Loading..." : "Select a year"}
            />
          </Form.Group>
        </Col>
      </Row>
      {seasons?.updatedAt && (
        <p className="text-muted">
          Last updated by {seasons.updatedBy ?? "unknown"} on{" "}
          {moment(seasons.updatedAt).format("ddd, MMM Do YYYY, h:mm a")}
        </p>
      )}
      <Button
        variant="primary"
        onClick={() => setShowConfirm(true)}
        disabled={savingSeasons || seasonsLoading || !selectedFrcYear || !selectedFtcYear}
      >
        {savingSeasons ? "Saving..." : "Save Current Seasons"}
      </Button>

      <ConfirmSeasonsModal
        show={showConfirm}
        saving={savingSeasons}
        onClose={() => setShowConfirm(false)}
        onSave={handleSaveSeasons}
        saved={seasons}
        selected={selectedSeasons}
      />
    </Container>
  );
}

export default SeasonSettingsTab;
