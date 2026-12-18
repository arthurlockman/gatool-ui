export const appUpdates = [
  {
    date: "December 17, 2026",
    message: (
      <ul>
        <li>All programs:</li>
        <ul>
          <li>Updated "Announce Card" flow to support multiple cards in one match</li>
        </ul>
      </ul>
    ),
  },{
    date: "December 14, 2026",
    message: (
      <ul>
        <li>FTC:</li>
        <ul>
          <li>FTCScout quickstats now load in one event-wide request, while preserving per-team season records. Thanks to the FTC Scout team for taking quick action!</li>
          <li>Fixed a bug that incorrectly processed DQ in FTC Scout Season records.</li>
          <li>FTC flash cards on the Cheat Sheet page now show robot GIFs from FTC Videos when available. Also, avatars now appear above the team name.</li>
        </ul>
      </ul>
    ),
  },
  {
    date: "December 9, 2026",
    message: (
      <ul>
        <li>All programs:</li>
        <ul>
          <li>Added a new "Announce Card" button to facilitate reporting fouls during matches.</li>
        </ul>
        <li>FRC and FTC:</li>
        <ul>
          <li>Added column in Play-by-Play team stats section to show how many RP a team needs to increase their ranking.</li>
          <li>Added buttons to announce Cards, Match Replays and Match Reposts</li>
        </ul>
      </ul>
    ),
  },{
    date: "November 29, 2026",
    message: (
      <ul>
        <li>All Programs:</li>
        <ul>
          <li>Fixed event data requests that could prevent team lists from loading on older iPads.</li>
          <li>Improved compatibility with iPadOS 14 and corrected cache-clearing guidance for newer Safari versions.</li>
          <li>Improved startup compatibility on older Safari versions, with support for iOS 12 and later on iPads.</li>
        </ul>
        <li>FRC:</li>
        <ul>
          <li>Added logo for 2027 BIOCORE℠ presented by Haas season.</li>
        </ul>
      </ul>
    ),
  },
  {
    date: "October 28, 2026",
    message: (
      <ul>
        <li>All Programs:</li>
        <ul>
          <li>Alliance affiliations on Announce and Play-by-Play now appear only for playoff matches, not qualification matches, across all programs.</li>
        </ul>
        <li>FRC</li>
        <ul>
          <li>Fixed an issue with OFFLINE match where switching to Play by Play could cause corruption in the schedule, which could also leave matches blank on Schedule and Announce.</li>
          <li>When using TBA for offseason events, extra robots now show both identifiers (e.g. 9984/841B) on Teams, Ranks, Schedule, Alliance Selection, Awards, and Flash Cards. Playoff brackets and Stats retain 99XX IDs</li>
        </ul>
      </ul>
    ),
  },
  {
    date: "October 26, 2026",
    message: (
      <ul>
        <li>FRC:</li>
        <ul>
          <li>Adding <i>2027 BIOCORE℠ presented by Haas</i> to Season menu</li>
          <li>Fixed missing letter-suffixed teams in TBA offseason Alliance Selection, including team filtering and selection on Alliance Selection and Awards.</li>
          <li>The Team List now displays remapped team numbers for extra robots, matching Schedule, Announce, and Play-by-Play.</li>
          <li>Regional championship advancement is now requested only for regional events, avoiding invalid requests for TBA offseason teams.</li>
          <li>Fixed intermittent "400 error from backend" messages when loading team history, robot images, and EPA for events with letter-suffixed teams, empty schedule slots, or 3-team alliances.</li>
          <li>Sorting by team number on the Teams, Ranks, Awards, and Alliance Selection pages now orders letter-suffixed teams by number, then letter (e.g. 841, 841B, 842).</li>
        </ul>
      </ul>
    ),
  },
  {
    date: "October 25, 2026",
    message: (
      <>
        <ul>
          <li>FRC:</li>
          <ul>
            <li>Fixed offline playoff schedule imports to display matches, retain future matches with unassigned teams, and preserve Excel match dates and times.</li>
            <li>Fixed issue with finals match synthetic schedule when using Playoff Bracket tap-to-advance matches</li>
            <li>Fixed offline finals advancement to keep alliances in their assigned colors and show the correct series advantage on Announce and Play-by-Play screens.</li>
            <li>Restored finals series advantage below the alliance numbers on the Emcee numbers screen for FRC and FTC.</li>
          </ul>
          <li>FTC:</li>
          <ul>
            <li>Improved League filtering to account for similarly named Leagues across Regions</li>
            <li>Event choices now respect both the selected Region/Event Type and League filters.</li>
          </ul>
          <li><i><b>FIRST</b></i> Global:</li>
          <ul>
            <li>Updated background tint on Settings screen to differentiate between FGC and FTC</li>
            <li>Removed erroneous Region scores on the Stats page</li>
            <li></li>
          </ul>
        </ul></>
    ),
  },
  {
    date: "October 23, 2026",
    message: (
      <>
        <ul>
          <li><i><b>FIRST</b></i> Global:</li>
          <ul>
            <li>Corrected the playoff bracket to show three round-robin finals matches and the winning alliance, ranked by the sum of its two finals scores.</li>
          </ul>
        </ul></>
    ),
  },
  {
    date: "October 19, 2026",
    message: (
      <>
        <ul>
          <li>All Programs:</li>
          <ul>
            <li>Updated how match results are reported on Playoff Brackets and Schedule screens to remove incorrectly characterized ties for unplayed matches.</li>
          </ul>
        </ul></>
    ),
  }, {
    date: "October 13, 2026",
    message: (
      <>
        <ul>
          <li>FTC:</li>
          <ul>
            <li>Updated Cheat Sheet</li>
          </ul>
        </ul></>
    ),
  }, {
    date: "October 8, 2026",
    message: (
      <>
        <ul>
          <li><i><b>FIRST</b></i> Global:</li>
          <ul>
            <li>Users can now filter the event by Field, Field Set or by the entire schedule</li>
            <li>Qual Average now calculates properly when filtering by Field or Field Set</li>
            <li>Updated Score Display when you tap on a result in the Schedule screen</li>
          </ul>
        </ul></>
    ),
  }, {
    date: "October 7, 2026",
    message: (
      <>
        <ul>
          <li><i><b>FIRST</b></i> Global:</li>
          <ul>
            <li>Fixed issue with team list due to late substitution</li>
          </ul>
        </ul>
        <ul>
          <li>All Programs:</li>
          <ul>
            <li>Updated CSS to better support Chrome</li>
          </ul>
        </ul>
      </>
    ),
  }, {
    date: "October 6, 2026",
    message: (
      <>
        <ul>
          <li><i><b>FIRST</b></i> Global:</li>
          <ul>
            <li>Updated Cheat Sheet</li>
          </ul>
        </ul></>
    ),
  }, {
    date: "October 2, 2026",
    message: (
      <>
        <ul>
          <li><i><b>FIRST</b></i> Global:</li>
          <ul>
            <li>Made it so that Awards screencan be filtered by three-character country code or by country name</li>
          </ul>
        </ul></>
    ),
  }, {
    date: "September 27, 2026",
    message: (
      <>
        <ul>
          <li>FTC:</li>
          <ul>
            <li>Updated foul buttons for BIOBUZZ™</li>
            <li>Added BIOBUZZ™ logo graphics</li>
            <li>Added BIOBUZZ™ Cheat Sheet</li>
          </ul>
        </ul></>
    ),
  }, {
    date: "September 9, 2026",
    message: (
      <>
        <ul>
          <li><i><b>FIRST</b></i> Global:</li>
          <ul>
            <li>Added Awards</li>
            <li>Added Foul buttons</li>
            <li>Ensured 2026 event isproperly displayed</li>
            <li>Introduced role controls to limit edit access</li>
          </ul>
          <li>FRC:</li>
          <ul>
            <li>Removed Caster's Tool stats</li>
          </ul>
          <li>All programs</li>
          <ul>
            <li><i>Show Quals Statistics in Playoffs</i> now toggles Ranking on Announce</li>
          </ul>
        </ul>
      </>
    ),
  }, {
    date: "June 22, 2026",
    message: (
      <>
        <b>OFFSEASON UPDATES</b><br />
        <ul>
          <li><i><b>FIRST</b></i> Global:</li>
          <ul>
            <li>Adding support for FIRST Global</li>
            <li>Users can now select FIRST Global and filter matches by Field Set</li>
            <li>Team data can be updated per country</li>
            <li>Includes Cheat Sheet and flash cards for FIRST Global</li>
          </ul>
        </ul>
      </>
    ),
  }, {
    date: "June 7, 2026",
    message: (
      <>
        <b>OFFSEASON UPDATES</b><br />
        <ul>
          <li>FTC:</li>
          <ul>
            <li>3-Team Alliances are now supported for FTC events</li>
            <li>Proper support for offseason demo teams in FTC events</li>
          </ul>
        </ul>
      </>
    ),
  }, {
    date: "June 5, 2026",
    message: (
      <>
        <b>OFFSEASON UPDATES</b><br />
        <ul>
          <li>FRC:</li>
          <ul>
            <li>When using a registered FRC event, if gatool cannot get event data from FIRST API, we will now attempt to load event data from TBA API. If that fails, we will fall back to Nexus API for schedule.</li>
          </ul>
        </ul>
      </>
    ),
  }, {
    date: "June 3, 2026",
    message: (
      <>
        <b>OFFSEASON UPDATES</b><br />
        <ul>
          <li>FRC:</li>
          <ul>
            <li>Test Match mode:</li>
            <ul>
              <li>Users can now add a 4th team to an Alliance in Test Match mode</li>
              <li>Users can now add choose Alliances in Test Match mode</li>
            </ul>
            <li>Alliance Selection:</li>
            <ul>
              <li>Alliance Selection now supports more than 8 Alliances</li>
              <li>Alliance Selection now supports changing the order of the Alliance Selection rounds</li>
            </ul>
          </ul>
        </ul>
      </>
    ),
  }, {
    date: "May 8, 2026",
    message: (
      <>
        <b>MAJOR REFACTORING OF THE APP CODEBASE</b><br />
        <ul>
          <li>ALL PROGRAMS:</li>
          <ul>
            <li>You can now use Passkeys or email OTP when authenticating</li>
            <li>Choosing FIRST Championship in the Timeframe selector on Setup Page now works for both FRC and FTC</li>
            <li>Internatinal teams' countries repeated in many placeswhen users entered updated city/state details. This no longer happens.</li>
            <li>You can now see the date when Notes fields were last updated.</li>
          </ul>
          <li>FRC:</li>
          <ul>
            <li>Users can now reorder teams for unplayed matches during FRC Championship Division and Einstein playoffs</li>
            <li>Removed Reserve Team list on Alliance Selection screen for FRC Championship Divisions</li>
            <li>Added Impact and Einstein winners</li>
          </ul>
          <li>FTC:</li>
          <ul>
            <li>Restored the third Alliance member during Champs Divisional playoffs and Finals tournaments for FTC</li>
            <li>Removed Reserve Team list on Alliance Selection screen</li>
            <li>Added Inspire and da Vinci winners</li>
            <li>Adding da Vinci Tournament Bracket for FTC</li>
          </ul>
        </ul>
      </>
    ),
  }, {
    date: "April 29, 2026",
    message: (
      <ul>
        <li>ALL PROGRAMS:</li>
        <ul>
          <li>Added FIRST Championship to the Timeframe selector on Setup Page</li>
          <li>On Awards, internatinal teams' countries repeated when users entered updated city/state details. This no longer happens.</li>
          <li>Performance improvements when rendering some screens</li>
          <li>Made prior years' awards' event names dynamic to reduce maintenance</li>
        </ul>
      </ul>
    ),
  }, {
    date: "April 22, 2026",
    message: (
      <ul>
        <li>FRC:</li>
        <ul>
          <li>Updated Cheat Sheet to include World Champs Ranking Point thresholds</li>
          <li>Updated text for G211</li>
        </ul>
        <li>FTC:</li>
        <ul>
          <li>Updated Cheat Sheet to include World Champs Ranking Point thresholds</li>
        </ul>
      </ul>
    ),
  }, {
    date: "April 20, 2026",
    message: (
      <ul>
        <li>FRC:</li>
        <ul>
          <li>Fixing issues related to playoff schedule corruption</li>
          <li>Restoring Engineering Inspiration and Rookie All-Star non-competing teams to the team list for District Champs events</li>
        </ul>
      </ul>
    ),
  }, {
    date: "April 16, 2026",
    message: (
      <ul>
        <li>FRC:</li>
        <ul>
          <li>Adding G415</li>
        </ul>
      </ul>
    ),
  }, {
    date: "April 13, 2026",
    message: (
      <ul>
        <li>ALL PROGRAMS:</li>
        <ul>
          <li>Updated winning Alliance detection logic to allow earleir propagation of Alliances during playoffs</li>
          <li>Users can now sort teams in Playoffs</li>
          <li>Performance improvements when loading event data</li>
          <li>Other UI tweaks and improvements</li>
        </ul>
        <li>FRC:</li>
        <ul>
          <li>Updated Practice Events to match current playoff model</li>
        </ul>
      </ul>
    ),
  }, {
    date: "April 7, 2026",
    message: (
      <ul>
        <li>ALL PROGRAMS:</li>
        <ul>
          <li>Alliance Selection screen now displays the correct title over the list of Alliances (Round 1 of 1, Round 1 of 2, etc. <i>Thank you Austin Jenchi for the fix!</i></li>
        </ul>
        <li>FTC:</li>
        <ul>
          <li>We no longer display KICKOFF events in the event list.</li>
        </ul>
      </ul>
    ),
  }, {
    date: "April 5, 2026",
    message: (
      <ul>
        <li>ALL PROGRAMS:</li>
        <ul>
          <li>Help system now renders properly within the app.</li>
          <li>The app now follows the system theme for dark mode. Users can still manually choose dark mode in the Settings page.</li>
        </ul>
      </ul>
    ),
  }, {
    date: "April 3, 2026",
    message: (
      <ul>
        <li>ALL PROGRAMS:</li>
        <ul>
          <li>Dark Mode refinements</li>
        </ul>
      </ul>
    ),
  }, {
    date: "April 1, 2026",
    message: (
      <ul>
        <li>ALL PROGRAMS:</li>
        <ul>
          <li>Fixed a bug that crashed the app when hitting "ESC" to close an Alliance Selection modal</li>
          <li>Adjusted the spacing of the Event Notifications buttons on the Setup page to make them easier to click/tap</li>
          <li>Fixed a display issue for the first match that displayed a "0" instead of the event high score</li>
          <li>Help now renders within the app.</li>
          <li>Fixed Emcee Screen guidance about how an Alliance got to the current match</li>
          <li>Changed default behavior to always keep event details (team lists, schedule, rankings, scores, etc) up to date.</li>
          <li>Dark mode. Yes, it's finally here!</li>
        </ul>
        <li>FTC:</li>
        <ul>
          <li>Fixed a bug that prevented Alliance numbers from displaying correctly</li>
          <li>Restoring Alliances to Playoffs Brackets and Emcee screens</li>
        </ul>
        <li>FRC:</li>
        <ul>
          <li>Updated Cheat Sheet to include District Champs RP thresholds</li>
        </ul>
      </ul>
    ),
  }, {
    date: "March 23, 2026",
    message: (
      <ul>
        <li>FRC:</li>
        <ul>
          <li>Refined the Reserve Team flow in Playoffs. Reserve teams can now be removed, and reserve teams will persist until a match completes.</li>
          <li>Prior partnerships. In playoffs, we now display prior partnerships on Announce in the Playoffs.</li>
        </ul>
      </ul>
    ),
  }, {
    date: "March 19, 2026",
    message: (
      <ul>
        <li>FRC:</li>
        <ul>
          <li>Added switch to enable Champs statistics visibility for District and Regional events</li>
          <li>Restored Blue Banner stats on team export spreadsheet</li>
          <li>Fixed a bug that prevented District Champs stats from displaying in Playoffs in non-District Champs events when the option was enabled</li>
        </ul>
      </ul>
    ),
  }, {
    date: "March 10, 2026",
    message: (
      <ul>
        <li>ALL PROGRAMS:</li>
        <ul>
          <li>Added support for background data refresh. When enabled, schedule, scores and rankings are updated periodically without changing the current match or your view.</li>
        </ul>
      </ul>
    ),
  }, {
    date: "March 8, 2026",
    message: (
      <ul>
        <li>ALL PROGRAMS:</li>
        <ul>
          <li>Changed how screens are displayed to ensure proper scrolling behavior, especially on tablets</li>
          <li>Ensured that the top buttons are always visible when scrolling</li>
        </ul>
        <li>FRC:</li>
        <ul>
          <li>Added World rankings to Rankings page</li>
          <li>Improved handling for offseason demo teams in 6 Alliance events with bye match filler Alliances</li>
          <li>Updated Show Flow document for Leadership Awards</li>
        </ul>
      </ul>
    ),
  }, {
    date: "February 28, 2026",
    message: (
      <ul>
        <li>ALL PROGRAMS:</li>
        <ul>
          <li>Introducing a new high score category: <b>score minus penalties,</b> which shows the Alliance's contribution to the finalscore.</li>
        </ul>
        <li>FTC:</li>
        <ul>
          <li>Updated Playoffs Brackets to properly display Alliances in future matches, based on results from previous matches</li>
          <li>Restoring scores for finals matches in 6-Alliance Brackets</li>
        </ul>
      </ul>
    ),
  }, {
    date: "February 26, 2026",
    message: (
      <ul>
        <li>ALL PROGRAMS:</li>
        <ul>
          <li>Added World and District/Regional/League high scores to Announce, Play-By-Play</li>
        </ul>
        <li>FTC:</li>
        <ul>
          <li>Added League High Scores to Stats page</li>
          <li>Restored school/organization name to Play-By-Play</li>
          <li>Restored finals match results in 4-alliance Brackets for FTC</li>
          <li>Updated Playoffs Brackets to properly display Alliances in future matches, based on results from previous matches</li>
        </ul>
      </ul>
    ),
  }, {
    date: "February 22, 2026",
    message: (
      <ul>
        <li>ALL PROGRAMS:</li>
        <ul>
          <li>Fixed a bug which crashed the app when displaying score details on the Schedule page</li>
        </ul>
        <li>FTC:</li>
        <ul>
          <li>Added World and Regional High Scores to Stats page</li>
          <li>Fixed a bug which caused the event high score (no penalties to winner) to be displayed incorrectly on the Stats page</li>
          <li>Updated Playoffs Brackets to properly display Alliances in future matches, based on results from previous matches</li>
        </ul>
      </ul>
    ),
  }, {
    date: "February 18, 2026",
    message: (
      <ul>
        <li>ALL PROGRAMS:</li>
        <ul>
          <li>Fixed a bug which prevented event notifications from displaying correctly</li>
          <li>Cosmetic updates to System Notification banner</li>
          <li>Made Refresh Schedule button more visible on Setup page</li>
        </ul>
      </ul>
    ),
  }, {
    date: "February 13, 2026",
    message: (
      <ul>
        <li>FTC:</li>
        <ul>
          <li>Fixed a bug where team avatars were not displaying correctly on Team Data and Cheat Sheet pages</li>
        </ul>
      </ul>
    ),
  }, {
    date: "February 2, 2026",
    message: (
      <ul>
        <li>ALL PROGRAMS:</li>
        <ul>
          <li>Refactored the Playoff Brackets to use reusable components for each match and finals match.</li>
          <li>Tuned match display to improve readability and consistency on Playoff screen.</li>
          <li>Tuned Emcee screen for readability.</li>
          <li>Improved handling of case when Top Seeded Alliance declines to play in the Playoffs.</li>
        </ul>
        <li>FTC:</li>
        <ul>
          <li>Removed Skip Alliance option from Alliance Selection for FTC.</li>
          <li>Fixed a bug that prevented proper display of tiebreakers in the Playoff Brackets</li>
          <li>Fixed the match results guidance on Announce, Play-By-Play and Emcee pages to account for ties in FTC</li>
          <li>Fixed a bug that prevented proper display of match results in the Playoff Brackets for FTC</li>
        </ul>
      </ul>
    ),
  }, {
    date: "January 25, 2026",
    message: (
      <ul>
        <li>ALL PROGRAMS:</li>
        <ul>
          <li>Added Screen Mode. When Sync Event is enabled, other devices in Screen Mode will automatically follow the current match and event settings from this device. Requires login.</li>
          <li>Fixed a bug that prevented team-entered robot names from displaying correctly on the Play-By-Play page</li>
          <li>Fixed a server-side bug that prevented awards from displaying correctly</li>
        </ul>
      </ul>
    ),
  }, {
    date: "January 18, 2026",
    message: (
      <ul>
        <li>FTC:</li>
        <ul>
          <li>Fixed a bug that prevented awards for some events from displaying correctly on the Awards page</li>
          <li>Added a routine to filter out ranks for teams that have not played any matches yet. This will ensure that Sponsors appear correctly on the Awards page</li>
        </ul>
      </ul>
    ),
  }, {
    date: "January 16, 2026",
    message: (
      <ul>
        <li>ALL PROGRAMS:</li>
        <ul>
          <li>Added button on Team List screento reset sponsors, robot names and optionally team notes for teams that have not been updated since the start of the season</li>
          <li>Fixed a bug that prevented awards from displaying correctly on the Announce page</li>
        </ul>
      </ul>
    ),
  }, {
    date: "January 12, 2026",
    message: (
      <ul>
        <li>FTC: </li>
        <ul>
          <li>Fixed an issue where updates to team data were not being saved correctly and causing the app to crash</li>
        </ul>

        <li>FRC:</li>
        <ul>
          <li>Updated fouls to match REBUILT™ game rules</li>
          <li>Updated cheat sheet to match REBUILT™ game</li>
        </ul>
      </ul>
    ),
  }, {
    date: "December 16, 2025",
    message: (
      <ul>
        <li>ALL PROGRAMS: </li>
        <ul>
          <li>Added option to remove a team from the list of available teams in Alliance Selection</li>
          <li>Added button to refresh rankings in Alliance Selection. This also restarts Alliance Selection to ensure proper ranking order is displayed</li>
          <li>Fixed timing issue with displaying event stats on first event load</li>
          <li>Fixed 🤞 rendering issue which caused the footer to move when scrolling on the Alliance Selection screen</li>
          <li>Added scrolling memory for screens. Enabled by default, can be disabled on the Setup page</li>
        </ul>

        <li>FRC:</li>
        <ul>
          <li>Updated game brand on Setting page to animated REBUILT™ logo</li>
        </ul>
      </ul>
    ),
  }, {
    date: "December 9, 2025",
    message: (
      <ul>
        <li>ALL PROGRAMS: Updated logic for Alliance Selection to only show teams that are competing in the event</li>
        <li>FRC: Updated game brand on Setting page to REBUILT™</li>
        <li>FTC: Updated Alliance Selection screen to show correct number of rounds for FTC events</li>
        <li>FTC: Removed non-competing teams from rankings on League Meet events</li>
        <li>FTC: Fixed a bug that prevented OPA and season stats from displaying correctly on the Ranks and Play-By-Play pages</li>
      </ul>
    ),
  }, {
    date: "November 17, 2025",
    message: (
      <ul>
        <li>ALL PROGRAMS:Refined the reload experience to reduce the number of times a user must choose program, season and events</li>
        <li>FRC: Persisting OFFLINE event details across reloads</li>
        <li>FTC: Fixing a bug that prevented Alliance Selection screen from activating</li>
        <li>FTC: Fixed event winner display on the Playoff Brackets for FTC events</li>
        <li>FTC: Fixed cache timing issues in our APIs that prevented some team data from loading in a timely manner</li>
      </ul>
    ),
  }, {
    date: "November 8, 2025",
    message: (
      <ul>
        <li>Refined how offline works for FTC. There is now a switch to enable true offline mode when using FTC Local Server mode. Use when the FTC Local Server networks is completely isolated.</li>
        <li>Included support for remapping team numbers for TBA offseason events</li>
        <li>Added switch to enable 4-team Alliances for Offseason events</li>
        <li>Fixed a bug where Blue Banner statistics were not displayed correctly on Announce for TBA-soueces events</li>
      </ul>
    ),
  }, {
    date: "November 3, 2025",
    message: (
      <ul>
        <li>Added event high scores to Announce, Play-By-Play and Stats pages for FTC and Offline events</li>
        <li>Fixed a bug that mixed up the placement of teams on Alliances in the Schedule and Brackets pages</li>
        <li>Added ••OFFLINE•• to the event list for all seasons.</li>
        <li>Added support for csv schedule uploads for FRC Offline events</li>
        <li>Added Blue Banner statistics to Announce pages, configurable on Setup page</li>
        <li>Fixed a bug that ignored certain event properties when loading from TBA</li>
      </ul>
    ),
  }, {
    date: "October 25, 2025",
    message: (
      <ul>
        <li>Fixed TBA offseason event data loading - events without FIRST equivalents now appear in the event list</li>
        <li>Ranking points now display immediately after match completion (previously delayed until next match)</li>
        <li>Added FTC-specific resource buttons (FTC Scout, FTC event links) in Team Data page</li>
        <li>Fixed crashes when loading TBA events without score data</li>
      </ul>
    ),
  }, {
    date: "October 23, 2025",
    message: (
      <ul>
        <li>Ofseason demo team updates will now be keyed to a specific event. No more cross-contamination of updates during events!</li>
        <li>Added support for Offline Events using TBA! gatool will now attempt to load event details from TBA for events that do not sync with FIRST API.</li>
        <ul>
          <li>When you select an Offseason Event that's got a beige tint, gatool will attempt to load event details from TBA.</li>
          <li>When you select an Offseason Event that's got a blue tint, gatool will attempt to load event details from FIRST API.</li>
          <li>If TBA doesn't have the event details, you should try using OFFLINE mode if the event uses the FIRST field system.</li>
        </ul>
      </ul>
    ),
  }, {
    date: "October 5, 2025",
    message: (
      <ul>
        <li>Added support for FTC!</li>
        <li>gatool now support loading events from FTC's Cloud API*. With this update, you can:</li>
        <ul>
          <li>Load FTC events and filter by event type, region and league</li>
          <li>Edit team details and save to gatool Cloud</li>
          <li>Announce teams and call matches</li>
          <li>Use gatool's Alliance Selection mode</li>
          <li>Announce awards</li>
          <li>See team stats from FTCScout</li>
        </ul>
        <i>* Loading live event data from a local Event server is available but requires browser configuration.</i>
      </ul>
    ),
  }, {
    date: "July 14, 2025",
    message: (
      <ul>
        <li>Added support for Cheesy Arena</li>
        <li>Improved handling of statbotics responses to reduce error notifications</li>
      </ul>
    ),
  }, {
    date: "May 12, 2025",
    message: (
      <ul>
        <li>Added links to TBA and Statbotics in footer</li>
        <li>Possible solution to moving footer on Announce</li>
        <li>Consolidated settings into groups on Setup</li>
        <li>Word spacing tweaks in Playoff match result guidance at bottom of Announce & Play-By-Play</li>
      </ul>
    ),
  }, {
    date: "May 6, 2025",
    message: (
      <ul>
        <li>Added notification bell for system-wide notifications</li>
        <li>Added event-level announcement reminders. You can now add time-bound announcements that appear on Announce and Play-By-Play</li>
        <li>Made notifications and announcements dismissible.</li>
      </ul>
    ),
  }, {
    date: "April 28, 2025",
    message: (
      <ul>
        <li>Small Screen support on Alliance Selection and Awards</li>
        <li>Adding EPA and season record to Rankings and Play-By-Play</li>
      </ul>
    ),
  }, {
    date: "April 26, 2025",
    message: (
      <ul>
        <li><b>Introducing Unauthenticated mode.</b><br /> Users can now use gatool without login. Unauthenticated users can load events, see schedule and score details, announce teams and call matches. </li>
        <li>On Announce and Play-By-Play, gatool now shows the high score based on tournament phase. You can make it show the event high score instead via a switch on the Setup page</li>
        <li>Auto Advance now allows you to advance beyond the last known completed match + 1.</li>
        <li>Updated how we calculate Tiebreakers for Playoff matches</li>
      </ul>
    ),
  }, {
    date: "April 23, 2025",
    message: (
      <ul>
        <li>Updates content on Cheat Sheet page</li>
        <li>Adds additional foul buttons</li>
        <li>Adds District Points and District Point details to Ranks page</li>
        <li>Adds button to reset Top Sponsors</li>
        <li>Adds switch on Setup to suppress non-major awards</li>
        <li>Adds button on Practice matches to substitute teams</li>
        <li>Cosmetic updates and crash prevention</li>
      </ul>
    ),
  }, {
    date: "April 18, 2025",
    message: (
      <ul>
        <li>Expanded exported schedule (from Team Data page) to include additional score details</li>
      </ul>
    ),
  }, {
    date: "April 15, 2025",
    message: (
      <ul>
        <li>Fixed an issue with downloaded file names</li>
      </ul>
    ),
  }, {
    date: "April 10, 2025",
    message: (
      <ul>
        <li>Formatting improvements for score details on Schedule page</li>
        <li>Adding Rookie All Star teams to District Champs attendees</li>
        <li>Updated major awards highlighting</li>
      </ul>
    ),
  }, {
    date: "April 8, 2025",
    message: (
      <ul>
        <li>Adding verbose score details on Schedule page</li>
        <li>Adding in additional fouls</li>
      </ul>
    ),
  }, {
    date: "March 28, 2025",
    message: (
      <ul>
        <li>Fixing a bug that could cause a white screen while loading an event</li>
      </ul>
    ),
  }, {
    date: "March 25, 2025",
    message: (
      <ul>
        <li>Per Team Update 19, changed the calculation for Playoff Tiebreakers</li>
      </ul>
    ),
  }, {
    date: "March 20, 2025",
    message: (
      <ul>
        <li>Added Ranking Point highlighting to the Schedule page</li>
        <li>Fixed a bug that suppressed highlighting the winning Alliance on the Schedule page when Red's score was zero</li>
      </ul>
    ),
  }, {
    date: "March 19, 2025",
    message: (
      <ul>
        <li>Added District High Scores to Stats Page</li>
        <li>Added new high score to Stats page to align with TBA</li>
      </ul>
    ),
  },
  {
    date: "March 16, 2025",
    message: (
      <ul>
        <li>
          Restored Practice Matches to Schedule, Announce and Play by Play pages
        </li>
        <li>
          Added switch to control Inspection/Alliance Selection alert on Setup
          screen
        </li>
        <li>Changed Top Sponsors form field to text area for easier editing</li>
        <li>Added Ranking Points Achieved to match results on Schedule page</li>
      </ul>
    ),
  },
  {
    date: "March 4, 2025",
    message: (
      <ul>
        <li>
          Alliance Captains are now removed from the list of available teams
          during Alliance Selection.
        </li>
        <li>Declined teams who become Alliance Captains can now be skipped.</li>
      </ul>
    ),
  },
  {
    date: "February 28, 2025",
    message: (
      <ul>
        <li>
          Updating definition of Playoff tiebreaker to include
          "endGameBargePoints" as the level three tiebreaker
        </li>
      </ul>
    ),
  },
  {
    date: "February 27, 2025",
    message: (
      <ul>
        <li>Redesigned Alliance Selection skipping process</li>
      </ul>
    ),
  },
  {
    date: "February 9, 2025",
    message: (
      <ul>
        <li>
          Removed top ranked team from Available teams in Alliance Selection
        </li>
      </ul>
    ),
  },
  {
    date: "February 8, 2025",
    message: (
      <ul>
        <li>Fixed issues with skipped Alliances in Alliance Selection</li>
        <li>
          Updated Alliance Selection page to include more relevant visual
          information about teams and Alliances
        </li>
      </ul>
    ),
  },
  {
    date: "January 19, 2025",
    message: (
      <ul>
        <li>
          Updated Cheat Sheet for names of Fouls and extended Alliance Area
        </li>
        <li>
          Ensured that you can't have the same team on both Alliances as a
          replacement in Playoffs
        </li>
      </ul>
    ),
  },
  {
    date: "January 11, 2025",
    message: (
      <ul>
        <li>Fixed stale data highlighting on Team Data page</li>
        <li>Added Foul lookup on Play-by-Play page</li>
      </ul>
    ),
  },
  {
    date: "January 10, 2025",
    message: (
      <ul>
        <li>
          Added buttons to view TBA and FIRST Team pages from Team Details page
        </li>
        <li>Added support to close Awards Announce dialog via enter key</li>
        <li>
          Added button to Team Details page to erase all locally entered data
          for a team, effectively resetting it to TIMS values.
        </li>
      </ul>
    ),
  },
  {
    date: "January 10, 2025",
    message: (
      <ul>
        <li>Updated branding for Reefscape</li>
        <li>
          Added support for skipping Alliance choice during Alliance Selection
        </li>
        <li>Updated playoff tiebreakers</li>
      </ul>
    ),
  },
  {
    date: "June 22, 2024",
    message: (
      <ul>
        <li>
          Fixed a bug in Rankings page that prevented updated team names from
          displaying
        </li>
        <li>
          Fixed a bug that hid the "Add Team" button on Announce and
          Play-by-play during Playoffs
        </li>
      </ul>
    ),
  },
  {
    date: "June 11, 2024",
    message: (
      <ul>
        <li>
          Implemented handling for offseason playoff variations, including 5, 6
          and 7 Alliance playoffs using the double-elimination format
        </li>
        <li>Implemented better handling for offseason demo teams</li>
      </ul>
    ),
  },
  {
    date: "April 21, 2024",
    message: (
      <ul>
        <li>Added switch to enable/disable swipe action</li>
        <li>
          Added pull down to refresh scores/schedule/ranks to Announce, Play By
          Play, Emcee and Bracket
        </li>
        <li>
          Fixed a bug that prevented updated team data from displaying in the
          Alliance Selection flow
        </li>
        <li>Added 2024 Championship Impact and event winners</li>
        <li>Fixed Hall of Fame text sizing for Impact winners</li>
        <li>Replaced "Backup" with "Add Team" in Playoffs</li>
      </ul>
    ),
  },
  {
    date: "April 18, 2024",
    message: (
      <ul>
        <li>{`Restored highlighting for Regional IMPACT Winners (requires event reload)`}</li>
      </ul>
    ),
  },
  {
    date: "April 16, 2024",
    message: (
      <ul>
        <li>Adding button to show update history on Setup</li>
        <li>
          Added support for Playoff-only OFFLINE events, such as Einstein.
        </li>
      </ul>
    ),
  },
  {
    date: "April 15, 2024",
    message: (
      <ul>
        <li>Fixing bug in Update Team Data flow for Einstein</li>
        <li>Fixing tab highlighting for Announce and Play By Play</li>
        <li>Fixed Team Table headers</li>
      </ul>
    ),
  },
  {
    date: "April 14, 2024",
    message: (
      <ul>
        <li>Making how we store team updates consistent on every page</li>
        <li>
          Added new top sponsor option for World Champs Divisions and Champs
        </li>
        <li>
          Added additional checks in Alliance Selection to ensure reset when
          conditions change
        </li>
        <li>Restoring team info sheet downloads from Teams tab</li>
        <li>
          Adding highlighting when Team Notes are present on Team Data form
        </li>
      </ul>
    ),
  },
  {
    date: "April 8, 2024",
    message: (
      <ul>
        <li>Fixed a bug that hid custom Awards Text on Awards</li>
        <li>
          Added current match highlighting to Playoff brackets for 8 and 4
          Alliance events
        </li>
        <li>
          Added 's' and 'F5' keyboard shortcut to refresh schedules/scores
        </li>
        <li>Update team data on Setup screen now reloads all team data</li>
      </ul>
    ),
  },
  {
    date: "April 4, 2024",
    message: (
      <ul>
        <li>Updating behavior of Update Team Data button</li>
        <li>Fixing a flashing re-inspection banner</li>
      </ul>
    ),
  },
  {
    date: "April 3, 2024",
    message: (
      <ul>
        <li>System-wide messaging</li>
      </ul>
    ),
  },
  {
    date: "April 2, 2024",
    message: (
      <ul>
        <li>Fixed a bug in the match clock</li>
        <li>Added OFFLINE support for Emcee page</li>
        <li>
          Added support to load Team List from Teams Table page when it doesn't
          load
        </li>
      </ul>
    ),
  },
  {
    date: "April 1, 2024",
    message: (
      <ul>
        <li>
          Fixed a bug in OFFLINE playoffs that prevented the first match from
          rendering properly
        </li>
        <li>Added OFFLINE support for Emcee page</li>
        <li>
          Fixed bug in manual Playoff advancement that incorrectly displayed Tie
          as a choice
        </li>
      </ul>
    ),
  },
  {
    date: "March 31, 2024",
    message: (
      <ul>
        <li>
          Fixed a bug in OFFLINE playoffs that prevented the first match from
          rendering properly
        </li>
        <li>Additional work on Practice Match controls</li>
        <li>Adjusted timing for re-inspection notice at the end of Quals</li>
      </ul>
    ),
  },
  {
    date: "March 28, 2024",
    message: (
      <ul>
        <li>Fixed a big that prevented replacing teams in Practice matches</li>
        <li>
          Fixed bug that prevented locally stored updates from working properly
        </li>
        <li>Added control for Practice Match schedule visibility</li>
        <li>
          Adds framework for notifications, starting with alert for Inspection &
          Alliance Selection
        </li>
      </ul>
    ),
  },
  {
    date: "March 26, 2024",
    message: (
      <ul>
        <li>
          Fixed bug that prevented District Champs EI teams' community updates
          from loading
        </li>
        <li>Added Restore option to Team update History</li>
        <li>Restored OFFLINE Event ranking file upload</li>
      </ul>
    ),
  },
  {
    date: "March 25, 2024",
    message: (
      <ul>
        <li>
          Added contextual warning to Reload cached gatool code if browser
          doesn't support PWA
        </li>
        <li>Updated language and functionality of Show Sponsors switches</li>
        <li>
          Added confirm dialog when choosing teams during OFFLINE Playoff
          advancement via Playoff Tab
        </li>
      </ul>
    ),
  },
  {
    date: "March 21, 2024",
    message: (
      <ul>
        <li>Restore Test Match when no schedule is loaded</li>
        <li>Hotfix for Team Excel downloads</li>
        <li>Added OFFLINE Playoff advancement via Playoff Tab</li>
      </ul>
    ),
  },
  {
    date: "March 19, 2024",
    message: (
      <ul>
        <li>Practice Match upload fix</li>
        <li>Patched bug that prevented community updates from loading</li>
      </ul>
    ),
  },
  {
    date: "March 18, 2024",
    message: (
      <ul>
        <li>Test match fixes</li>
        <li>
          Restored all controls for OFFLINE match schedule loading/unloading
        </li>
        <li>Better controls for managing overlapping team list loads</li>
      </ul>
    ),
  },
  {
    date: "March 15, 2024",
    message: (
      <ul>
        <li>Enabled Offline Qual Schedule upload from Schedule Tab</li>
        <li>Enabled Offline Playoff Schedule upload from Schedule Tab</li>
        <li>
          Fixed issue which prevented Team Lists from loading when selecting an
          event
        </li>
      </ul>
    ),
  },
  {
    date: "March 14, 2024",
    message: (
      <ul>
        <li>Fixed blank Schedule page when no schedule is available</li>
      </ul>
    ),
  },
  {
    date: "March 10 & 11, 2024",
    message: (
      <ul>
        <li>Major performance improvement when loading events</li>
        <li>Major performance improvement when changing matches</li>
        <li>Adding District EI winners to District Champs team list</li>
        <li>Adding switch to automatically hide Sponsors on Announce</li>
        <li>Fixed Tab highlighting</li>
        <li>Layout adjustments for tablets</li>
      </ul>
    ),
  },
  {
    date: "March 3, 2024",
    message: (
      <ul>
        <li>Added support for Practice Matches</li>
        <li>Fixed the auto advance feature</li>
        <li>Added match time clock to the Emcee screen</li>
        <li>Updated match clock to display how many minutes ahead/behind</li>
        <li>
          Separating switches to display notes on Announce and Play-by-play
        </li>
        <li>Fixed winner highlighting issue in Playoff Bracket</li>
        <li>Fixed a typo on Announce Screen</li>
      </ul>
    ),
  },
  {
    date: "February 28, 2024",
    message: (
      <ul>
        <li>Updates to Anonymous user page</li>
        <li>Fixing a crasher on the Cheat Sheet screen</li>
        <li>Updates to the Sponsor field workflow</li>
        <li>Restored World High Scores on Stats page</li>
      </ul>
    ),
  },
  {
    date: "February 25, 2024",
    message: (
      <ul>
        <li>Added V2 of Bill Aucoin's playoff guide</li>
        <li>Fixed flashcard size issue on cheatsheet page</li>
        <li>Hide flashcards when no event is selected</li>
      </ul>
    ),
  },
  {
    date: "February 24, 2024",
    message: (
      <ul>
        <li>
          Added Logout button to the Setup Screen when user has not yet selected
          an event
        </li>
        <li>Added Reload button to the Setup Screen</li>
      </ul>
    ),
  },
  {
    date: "February 23, 2024",
    message: (
      <ul>
        <li>
          Update to Bill Aucoin's playoff guide, which is available on the Cheat
          Sheet screen
        </li>
      </ul>
    ),
  },
  {
    date: "February 22, 2024",
    message: (
      <ul>
        <li>Change how PDF documents download to better support iOS devices</li>
      </ul>
    ),
  },
  {
    date: "February 21, 2024",
    message: (
      <ul>
        <li>
          Updates to Emcee Page playoff display to reduce overset on small
          screens
        </li>
        <li>
          Adding Rich Text editor to notes fields on the Team Details page
        </li>
      </ul>
    ),
  },
  {
    date: "February 20, 2024",
    message: (
      <ul>
        <li>Many updates to Test Match setup screen</li>
        <li>Added robot images to flash cards on the Cheat Sheet</li>
      </ul>
    ),
  },
  {
    date: "February 18, 2024",
    message: (
      <ul>
        <li>Fixed Week 0 filter on Setup Screen</li>
      </ul>
    ),
  },
  {
    date: "January 23, 2024",
    message: (
      <ul>
        <li>Updated Playoff tiebreaker criteria for Crescendo</li>
        <li>
          Adding Rich Text editor to notes fields on the Team Details page
        </li>
      </ul>
    ),
  },
  {
    date: "January 12, 2024",
    message: (
      <ul>
        <li>Adjustments to Team Info form to optimize vertical space</li>
      </ul>
    ),
  },
  {
    date: "January 8, 2024",
    message: (
      <ul>
        <li>Updated Cheat Sheets for Crescendo</li>
        <li>Added option to keep event details up to date automatically</li>
      </ul>
    ),
  },
  {
    date: "December 13, 2023",
    message: (
      <ul>
        <li>Updated Practice Match schedule to always happen "today"</li>
      </ul>
    ),
  },
  {
    date: "December 11, 2023",
    message: (
      <ul>
        <li>Updated to include 2024 season</li>
      </ul>
    ),
  },
  {
    date: "October 23, 2023",
    message: (
      <ul>
        <li>Added support for uploading Rankings for Offline events</li>
        <li>Fixed selectors for This Week and This Month</li>
      </ul>
    ),
  },
  {
    date: "October 3, 2023",
    message: (
      <ul>
        <li>Fixed an issue when reloading Quals schedule in Offline</li>
      </ul>
    ),
  },
  {
    date: "October 3, 2023",
    message: (
      <ul>
        <li>Added support for Offline events</li>
      </ul>
    ),
  },
];
