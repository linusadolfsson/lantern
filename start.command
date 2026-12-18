#!/bin/sh
cd "$(dirname "$0")"
if ! command -v node >/dev/null 2>&1; then echo "Node.js is not installed. Get it from https://nodejs.org and run this file again."; read _; exit 1; fi
npm start
echo; echo "Press Enter to close."; read _
