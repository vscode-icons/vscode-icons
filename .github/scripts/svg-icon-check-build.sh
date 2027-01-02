#!/usr/bin/env bash

find_modified_svgs() {
  local base_ref=$1
  git fetch origin "$base_ref"
  local files
  files=$(
    git diff --name-only --diff-filter=ACMRT \
      "origin/${base_ref}...HEAD" -- 'icons/*.svg' || true
  )
  if [ -z "$files" ]; then
    echo "SVG_CHANGED=false" >>"$GITHUB_OUTPUT"
    return
  fi

  echo "Changed SVGs:"
  echo "$files"
  echo "SVG_CHANGED=true" >>"$GITHUB_OUTPUT"
  printf '%s\n' "$files" >changed_files.txt
}

download_cli_tool() {
  local version=$1
  local url='https://github.com/robertohuertasm/svg-icon-check'
  url+="/releases/download/${version}/svg-icon-check"
  curl -fsSL "$url" -o svg-icon-check
  chmod +x svg-icon-check
}

generate_previews() {
  local changed_files=$1
  ./svg-icon-check "$changed_files" -o previews \
    -n '{name}-preview' -m -s --white-last \
    -b 30,30,30 -b 40,42,54 -b 46,52,64 -b 47,54,59 -b 39,40,34 \
    -b 60,63,65 -b 88,110,117 -b 89,91,79 -b 120,120,120 \
    -b 253,246,227 -b 236,239,244 -b 242,242,242 -b 250,250,250
}

save_pr_number() {
  local pr_number=$1
  echo "$pr_number" >previews/pr_number.txt
}
