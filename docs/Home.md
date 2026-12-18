# gatool - Game Announcer Tool

## What is gatool?

gatool provides FIRST® Game Announcers with up-to-date information while announcing events during the FIRST Robotics season. As a web-based Progressive Web App (PWA), it uses real-time information about events to provide a comprehensive set of useful data to Game Announcers and MCs. It is designed to work on desktops, laptops, and tablet devices. In a pinch, it can be used on a mobile device.

## Key Features

- **Dual Program Support**: Works with both FRC (FIRST Robotics Competition) and FTC (FIRST Tech Challenge)
- **Real-time Data**: Automatically syncs with FIRST APIs and The Blue Alliance
- **Offline Capable**: Progressive Web App that works without internet connectivity
- **Team Management**: Edit and annotate team information for announcements
- **Match Scheduling**: View and track practice, qualification, and playoff matches
- **Live Rankings**: Real-time team rankings with qualification statistics
- **Alliance Selection**: Guided interface for alliance selection process
- **Playoff Brackets**: Visual brackets for 2, 4, and 6 alliance tournaments
- **Awards Management**: Comprehensive award announcement tools
- **Statistics**: Event and world record tracking
- **Play-by-Play**: Real-time match commentary tools
- **Cheat Sheets**: Quick reference guides for game rules and scoring

## Accessing gatool

gatool is available at:
- **Production**: [https://gatool.org](https://gatool.org)
- **Beta**: [https://beta.gatool.org](https://beta.gatool.org)

You will need a login to access the tool's team details editor. See the [Game Announcer Resource Page](https://www.firstinspires.org/resource-library/frc/game-announcer-resources) for details on how to register for an account.

## System Requirements

- **Modern Web Browser**: Chrome, Firefox, Safari, or Edge (latest versions)
- **iPad**: iPadOS 14 or later
- **Internet Connection**: Required for initial setup and data sync (optional after initial load)
- **Recommended Screen Size**: 10" tablet or larger for best experience
- **Authentication**: Google OAuth or gatool account

## Getting Started

1. **Navigate to gatool**: Visit [gatool.org](https://gatool.org)
2. **[Optional] Sign In**: Use your authorized Google account or gatool credentials
3. **Select Mode**: Choose FRC or FTC mode based on your event
4. **Select Year**: Choose the competition season
5. **Select Event**: Pick your event from the dropdown list
6. **Start Announcing**: Navigate through the tabs to access different features

## Navigation Overview

gatool features a top navigation bar with the following main sections:

- **⚙️ Setup**: Configure year, event, and program mode
- **📅 Schedule**: View match schedules (practice, quals, playoffs)
- **📋 Teams**: Manage team data and notes
- **🔢 Ranks**: View current rankings and statistics
- **📢 Announce**: Main announcement screen with team details. FRC and FTC events have Announce Card, Match Replay, and Match Repost buttons below the match controls on Announce and Play-by-Play.
  For card announcements, select a card and foul, choose one or more teams (or playoff alliances), then select Next. Use Add Card to include another card in the same announcement.
- **⚡ Play-by-Play**: Live match commentary tools
- **👍 Alliance Selection/Playoffs**: Alliance selection process and playoff brackets
- **🏆 Awards**: Award announcement tools
- **🚩 Stats**: Event and world records
- **👁️ Cheat Sheet**: Game rules quick reference
- **🎁 Emcee #s**: Special numbers and statistics for MCs
- **❓ Help**: Link to this documentation

## Support and Resources

- **Documentation**: [gatool Wiki](https://github.com/arthurlockman/gatool-ui/wiki)
- **Video Tutorial**: [Watch on YouTube](https://youtu.be/-n96KgtgYF0)
- **Issues**: [GitHub Issue Tracker](https://github.com/arthurlockman/gatool-ui/issues)
- **FIRST Resources**: [Game Announcer Resources](https://www.firstinspires.org/resource-library/frc/game-announcer-resources)

## Quick Tips

- **RP** appears during the final third of qualification matches (rounded up to a whole match). It shows the team's pre-match RP total and the points needed to exceed the next higher team in the order after adjusting every team's total to the event's highest completed match count using its own RP average. The points needed are calculated from the team's actual pre-match total. A value of 0 means no other adjusted total is higher; N/A means sufficient supported results are unavailable. FIRST Global continues to show the match score needed to increase its average, accounting for the dropped lowest score. Estimates cover 2026 official FRC and non-league FTC matches, and FIRST Global when complete match and card data are available. Offline and other data sources are not supported.
- **Install as App**: Use your browser's "Install" or "Add to Home Screen" feature for full-screen experience
- **Tab Colors**: Navigation tabs change color to indicate data readiness
  - 🔴 Red: Data not loaded
  - 🟢 Green: Data ready and current
  - 🟡 Yellow: Data ready but offline
  - 🟠 Orange: Data may be stale
- **Keyboard Shortcuts**: Available on most pages for quick navigation
- **Auto-Refresh**: Data automatically refreshes during events
- **Cloud Sync**: Your team notes and customizations sync across devices

---

© 2017-2025 Arthur Rosa & James Lockman, FIRST Robotics Team 172 Northern Force and the Gorham-Falmouth Alliance for Robotics. Think Pink!

