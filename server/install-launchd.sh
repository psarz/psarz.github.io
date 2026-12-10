#!/bin/bash
# Install the Race Day Phase 2 server + tunnel as launchd services
# (start now, restart on crash, start at login/reboot).
set -euo pipefail

SRC_DIR="$(cd "$(dirname "$0")" && pwd)"
DEST="$HOME/Library/LaunchAgents"
mkdir -p "$DEST" "$HOME/Library/Logs"

for plist in com.raceday.server com.raceday.tunnel; do
  cp "$SRC_DIR/launchd/$plist.plist" "$DEST/$plist.plist"
  launchctl bootout "gui/$(id -u)/$plist" 2>/dev/null || true
  launchctl bootstrap "gui/$(id -u)" "$DEST/$plist.plist"
  echo "installed + started: $plist"
done

echo
echo "Server log:  ~/Library/Logs/raceday-server.log"
echo "Tunnel log:  ~/Library/Logs/raceday-tunnel.log  (contains the public URL)"
echo "Uninstall:   launchctl bootout gui/\$(id -u)/com.raceday.server; launchctl bootout gui/\$(id -u)/com.raceday.tunnel"
