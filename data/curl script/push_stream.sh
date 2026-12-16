#!/usr/bin/env bash
# Push a data file to a Coveo source via the Stream API:
#   1. Open a Stream -> 2. Upload data to the file container -> 3. Close the Stream
#
# Usage:
#   ACCESS_TOKEN=... ORG_ID=... SOURCE_ID=... ./push_stream.sh data.json
#
# Requires: curl, jq

set -euo pipefail

usage() {
  echo "Usage: ACCESS_TOKEN=... ORG_ID=... SOURCE_ID=... $0 <data-file>" >&2
  exit 1
}

[[ $# -eq 1 ]] || usage
DATA_FILE="$1"
[[ -f "$DATA_FILE" ]] || { echo "Error: file not found: $DATA_FILE" >&2; exit 1; }

: "${ACCESS_TOKEN:?ACCESS_TOKEN is not set}"
: "${ORG_ID:?ORG_ID is not set}"
: "${SOURCE_ID:?SOURCE_ID is not set}"
command -v jq >/dev/null || { echo "Error: jq is required" >&2; exit 1; }

BASE="https://api.cloud.coveo.com/push/v1/organizations/$ORG_ID/sources/$SOURCE_ID"

# Run curl, fail on non-2xx and print the response body on error.
call() {
  local out status
  out=$(mktemp)
  status=$(curl -sS -o "$out" -w '%{http_code}' "$@")
  if [[ "$status" -lt 200 || "$status" -ge 300 ]]; then
    echo "Error: HTTP $status" >&2
    cat "$out" >&2; echo >&2
    rm -f "$out"
    return 1
  fi
  cat "$out"
  rm -f "$out"
}

# 5. Open a Stream
echo "Opening stream..."
RESP=$(call -X POST "$BASE/stream/open" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json")

STREAM_ID=$(jq -r '.streamId' <<<"$RESP")
UPLOAD_URI=$(jq -r '.uploadUri' <<<"$RESP")
FILE_ID=$(jq -r '.fileId' <<<"$RESP")
[[ -n "$STREAM_ID" && "$STREAM_ID" != "null" ]] || { echo "Error: no streamId in response: $RESP" >&2; exit 1; }
echo "  streamId: $STREAM_ID"
echo "  fileId:   $FILE_ID"

# 2. Upload data to the file container (pre-signed S3 URL, no auth header)
echo "Uploading $DATA_FILE..."
call -X PUT "$UPLOAD_URI" \
  -H "x-amz-server-side-encryption: AES256" \
  -H "Content-Type: application/octet-stream" \
  --data-binary "@$DATA_FILE" >/dev/null

# 6. Close the Stream
echo "Closing stream..."
call -X POST "$BASE/stream/$STREAM_ID/close" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -H "Accept: application/json"
echo
echo "Done."
