#!/bin/bash
# Claude Streak: the Mac logger. It saves only when Claude was in front, as start and end times, in your Build Log calendar.
# Run once:   bash claude-streak-mac.sh
# Remove it later:                           bash claude-streak-mac.sh remove
DIR="$HOME/.claude-streak"
PLIST="$HOME/Library/LaunchAgents/com.claudestreak.logger.plist"

# remove: stop the background job and delete its files
if [ "$1" = "remove" ]; then
  launchctl bootout "gui/$(id -u)" "$PLIST" 2>/dev/null
  rm -rf "$DIR" "$PLIST"; echo "Removed."; exit 0
fi

mkdir -p "$DIR" "$HOME/Library/LaunchAgents"

# ---- the logger, runs once a minute ----
cat > "$DIR/logger.sh" <<'LOGGER'
#!/bin/bash
DIR="$HOME/.claude-streak"; STATE="$DIR/state"; now=$(date +%s)
GAP=300   # 5 min without activity ends a session

# add one event to the Build Log calendar
add_event() {  # title, start time, end time
  osascript - "$1" "$((now - $2))" "$((now - $3))" <<'OSA'
on run argv
  tell application "Calendar"
    set c to first calendar whose name is "Build Log"
    set s to (current date) - ((item 2 of argv) as integer)
    set e to (current date) - ((item 3 of argv) as integer)
    make new event at end of events of c with properties {summary:item 1 of argv, start date:s, end date:e}
  end tell
end run
OSA
}

# active = Mac not idle AND Claude is the front app (or a claude.ai tab)
active() {
  idle=$(ioreg -c IOHIDSystem | awk '/HIDIdleTime/ {print int($NF/1000000000); exit}')
  [ "${idle:-9999}" -lt "$GAP" ] || return 1
  app=$(lsappinfo info -only name "$(lsappinfo front)" | cut -d'"' -f4)
  case "$app" in
    Claude) return 0 ;;
    "Google Chrome") url=$(osascript -e 'tell application "Google Chrome" to get URL of active tab of front window' 2>/dev/null) ;;
    Safari) url=$(osascript -e 'tell application "Safari" to get URL of front document' 2>/dev/null) ;;
    *) return 1 ;;
  esac
  [[ "$url" == https://claude.ai/* ]]
}

start=""; last=""
[ -f "$STATE" ] && read -r start last < "$STATE"

# queue a finished (or hour-long) session, then save the queue; failures retry next minute
if [ -n "$start" ] && { [ $((now - last)) -gt $GAP ] || [ $((now - start)) -ge 3600 ]; }; then
  end=$((last + 60)); [ $end -gt $now ] && end=$now
  echo "$start $end" >> "$DIR/queue"; start=""
fi
if [ -s "$DIR/queue" ]; then
  : > "$DIR/queue.new"
  while read -r s e; do
    add_event "Claude Mac" "$s" "$e" </dev/null || echo "$s $e" >> "$DIR/queue.new"
  done < "$DIR/queue"
  mv "$DIR/queue.new" "$DIR/queue"
fi

if active; then
  [ -z "$start" ] && start=$now
  last=$now
fi

if [ -n "$start" ]; then echo "$start $last" > "$STATE"; else rm -f "$STATE"; fi

# once a day: "I'm alive" ping, so the widget can warn if this stops
today=$(date +%F)
if [ "$(cat "$DIR/pingday" 2>/dev/null)" != "$today" ]; then
  add_event "Ping Mac" $((now - 60)) "$now" && echo "$today" > "$DIR/pingday"
fi
LOGGER
chmod +x "$DIR/logger.sh"

# ---- tell macOS to run it every minute ----
cat > "$PLIST" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>com.claudestreak.logger</string>
  <key>ProgramArguments</key><array><string>/bin/bash</string><string>$DIR/logger.sh</string></array>
  <key>StartInterval</key><integer>60</integer>
  <key>RunAtLoad</key><true/>
  <key>StandardErrorPath</key><string>$DIR/error.log</string>
</dict></plist>
EOF

# first run by hand, so the permission pop-up appears now (click Allow)
rm -f "$DIR/pingday"
/bin/bash "$DIR/logger.sh"
launchctl bootout "gui/$(id -u)" "$PLIST" 2>/dev/null
launchctl bootstrap "gui/$(id -u)" "$PLIST"

if [ -f "$DIR/pingday" ]; then
  echo "Done. Check your Build Log calendar for 'Ping Mac'."
else
  echo "Could not write to Build Log. Check the calendar name and permissions, then run this again."
fi
