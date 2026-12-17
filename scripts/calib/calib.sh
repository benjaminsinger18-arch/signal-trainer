#!/bin/bash
# Run any calibration command with the site banner on; it goes off when the command ends, even on failure.
# Usage: scripts/calib/calib.sh <command...>
B=~/signal-trainer/scripts/calib/banner.sh
$B on
trap "$B off" EXIT
"$@"
