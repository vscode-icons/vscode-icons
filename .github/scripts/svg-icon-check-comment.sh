#!/usr/bin/env bash

read_and_validate_pr_number() {
  if [ ! -f previews/pr_number.txt ]; then
    echo "No PR number found; nothing to do."
    echo "found=false" >>"$GITHUB_OUTPUT"
    return
  fi
  local artifact_pr_number
  artifact_pr_number=$(tr -cd '0-9' <previews/pr_number.txt)
  if [ -z "$artifact_pr_number" ]; then
    echo "PR number empty; nothing to do."
    echo "found=false" >>"$GITHUB_OUTPUT"
    return
  fi

  # Only accept the artifact's PR number if its current head matches
  # the build commit.
  local pr_head_sha
  pr_head_sha=$(
    gh api "repos/${REPO}/pulls/${artifact_pr_number}" \
      --jq '.head.sha' 2>/dev/null || true
  )
  if [ "$pr_head_sha" != "$HEAD_SHA" ]; then
    local warning="::warning::PR #${artifact_pr_number} head"
    warning+=" (${pr_head_sha:-not found}) does not match build commit "
    warning+="${HEAD_SHA}; skipping."
    echo "$warning"
    echo "found=false" >>"$GITHUB_OUTPUT"
    return
  fi

  echo "pr_number=$artifact_pr_number" >>"$GITHUB_OUTPUT"
  echo "found=true" >>"$GITHUB_OUTPUT"
}

prepare_commit() {
  local pr_dir=$1
  local dest_dir=$2
  local staging_dir=$3
  local -n published_files=$4

  git fetch -q --depth=1 origin "$WIKI_BRANCH"
  git checkout -q -B "$WIKI_BRANCH" FETCH_HEAD
  git clean -q -fdx

  rm -rf "$pr_dir"
  if [ ${#published_files[@]} -gt 0 ]; then
    mkdir -p "$dest_dir"
    cp "$staging_dir"/*.png "$dest_dir/"
  fi

  git add -A
  if git diff --cached --quiet; then
    return 1
  fi
  local commit_message="chore(previews): update previews for PR #${PR_NUMBER}"
  commit_message+=" (run ${RUN_ID})"
  git commit -q -m "$commit_message"
}

is_pr_head_current() {
  local pr_head_sha
  pr_head_sha=$(gh api "repos/${REPO}/pulls/${PR_NUMBER}" --jq '.head.sha') || return 2
  if [ "$pr_head_sha" != "$HEAD_SHA" ]; then
    printf '::warning::PR #%s head moved to %s; skipping outdated comments.\n' \
      "$PR_NUMBER" "$pr_head_sha"
    return 1
  fi
}

load_preview_comments() {
  local -n existing_comments=$1
  local -n duplicate_comments=$2

  local id index
  while IFS=$'\t' read -r id index; do
    [ -z "$id" ] && continue
    if [ -z "${existing_comments[$index]:-}" ]; then
      existing_comments["$index"]=$id
    else
      duplicate_comments+=("$id")
    fi
  done < <(gh api --paginate "repos/${REPO}/issues/${PR_NUMBER}/comments" --jq '
    .[]
    | select(.user.login == "github-actions[bot]")
    | {id: .id, marker: (.body | capture("<!-- svg-preview-comment(:(?<n>[0-9]+))? -->"))}
    | "\(.id)\t\(.marker.n // "1")"')
}

publish_previews() {
  # Replace each PR's previews on every run; run IDs avoid serving
  # stale cached URLs.
  local pr_dir="previews/pr-${PR_NUMBER}"
  local dest_dir="${pr_dir}/${RUN_ID}"
  local staging_dir="$RUNNER_TEMP/previews-staging"
  local work_dir="$RUNNER_TEMP/wiki"
  local remote_url='https://x-access-token:'
  remote_url+="${GH_TOKEN}@github.com/${REPO}.wiki.git"

  mkdir -p "$staging_dir"

  while IFS=$'\t' read -r base_name size png_name; do
    [ -z "$png_name" ] && continue
    # Sanitize fork-controlled values before using them in shell/markdown.
    local safe_name safe_size safe_png png_file
    safe_name=$(printf '%s' "$base_name" | tr -cd 'A-Za-z0-9._-')
    safe_size=$(printf '%s' "$size" | tr -cd '0-9')
    safe_png=$(printf '%s' "$png_name" | tr -cd 'A-Za-z0-9._-')
    png_file="previews/${safe_png}"

    if [ -z "$safe_png" ] || [ ! -f "$png_file" ]; then
      echo "Skipping missing preview: $png_file"
      continue
    fi

    # The artifact comes from untrusted code: only publish real PNG files.
    if [ "$(file --brief --mime-type "$png_file")" != 'image/png' ]; then
      echo "::warning::Skipping ${safe_png}: not a PNG file."
      local entry
      printf -v entry '#### %s (%s bytes)\n' "$safe_name" "$safe_size"
      entry+='⚠️ _Preview skipped: generated file is not a valid PNG._'
      entry+=$'\n\n'
      entries+=("$entry")
      continue
    fi

    cp "$png_file" "$staging_dir/${safe_png}"
    published+=("${safe_name}"$'\t'"${safe_size}"$'\t'"${safe_png}")
  done <previews/manifest.tsv

  git init -q "$work_dir"
  cd "$work_dir" || return
  git config user.name 'github-actions[bot]'
  git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
  git remote add origin "$remote_url"

  # Retries cover manual wiki edits; workflow concurrency serializes
  # normal pushes.
  local pushed=false
  local attempt
  for attempt in {1..5}; do
    # Returns 1 when there is nothing to commit.
    if ! prepare_commit "$pr_dir" "$dest_dir" "$staging_dir" published; then
      echo "No preview changes to publish."
      pushed=true
      break
    fi
    if git push -q origin "HEAD:${WIKI_BRANCH}"; then
      pushed=true
      break
    fi
    echo "Push attempt ${attempt} failed; retrying..."
    sleep $((attempt * 2))
  done
  cd - >/dev/null || return

  if [ "$pushed" != 'true' ]; then
    echo "::error::Could not push previews to the wiki."
    notices+=$'> [!WARNING]\n'
    notices+=$'> Preview images could not be published to the wiki.\n\n'
    published=()
  fi

  local base_url="https://raw.githubusercontent.com/wiki/${REPO}/${dest_dir}"
  echo "Published ${#published[@]} previews to ${base_url}"
}

build_comments() {
  local base_url="https://raw.githubusercontent.com/wiki/${REPO}/previews/pr-${PR_NUMBER}/${RUN_ID}"
  local item safe_name safe_size safe_png entry
  for item in "${published[@]}"; do
    IFS=$'\t' read -r safe_name safe_size safe_png <<<"$item"
    printf -v entry '#### %s (%s bytes)\n![Preview](%s/%s)\n\n' \
      "$safe_name" "$safe_size" "$base_url" "$safe_png"
    entries+=("$entry")
  done

  # Keep comments below GitHub's 65536-character limit without splitting
  # entries.
  export LC_ALL=C
  local max_bytes=60000
  local -a chunks=()
  local current="$notices"
  for entry in "${entries[@]}"; do
    if [ -n "$current" ] &&
      [ $((${#current} + ${#entry})) -gt "$max_bytes" ]; then
      chunks+=("$current")
      current=''
    fi
    current+="$entry"
  done
  chunks+=("$current")

  local comments_dir="$RUNNER_TEMP/preview-comments"
  mkdir -p "$comments_dir"
  local total=${#chunks[@]}
  local i n title
  for i in "${!chunks[@]}"; do
    n=$((i + 1))
    title='## Icons Background Test'
    if [ "$total" -gt 1 ]; then
      title+=" (${n}/${total})"
    fi
    printf '%s\n\n%s<!-- svg-preview-comment:%d -->\n' \
      "$title" "${chunks[$i]}" "$n" \
      >"$comments_dir/$(printf '%04d' "$n").md"
  done
  echo "Prepared ${total} comment(s)."
  echo "comments_dir=$comments_dir" >>"$GITHUB_OUTPUT"
}

publish_previews_and_build_comments() {
  # Bash dynamically scopes these variables to the two helper functions.
  local -a entries=() published=()
  local notices=''
  publish_previews
  build_comments
}

create_update_comments() {
  local -n matched_comments=$1
  shift
  local id payload comment_file

  local total=$# n=0
  for comment_file in "$@"; do
    n=$((n + 1))
    payload=$(jq -Rs '{body: .}' "$comment_file")
    id="${matched_comments[$n]:-}"
    if [ -n "$id" ]; then
      gh api -X PATCH "repos/${REPO}/issues/comments/${id}" --input - \
        <<<"$payload" >/dev/null
      echo "Updated comment ${n}/${total} (${id})."
      unset "matched_comments[$n]"
    else
      gh api -X POST "repos/${REPO}/issues/${PR_NUMBER}/comments" --input - \
        <<<"$payload" >/dev/null
      echo "Created comment ${n}/${total}."
      sleep 1
    fi
  done
}

delete_comments() {
  local id

  for id in "$@"; do
    gh api -X DELETE "repos/${REPO}/issues/comments/${id}" >/dev/null
    echo "Deleted stale comment ${id}."
  done
}

sync_preview_comments() {
  # Never overwrite comments if a newer push arrived while this run was waiting.
  is_pr_head_current || { [ "$?" -eq 1 ] && return 0; return 1; }

  # Existing preview comments by index. Legacy comments count as index 1.
  local -A existing=()
  local -a duplicates=() files=()
  load_preview_comments existing duplicates
  mapfile -t files < <(find comments -name '*.md' | sort)

  create_update_comments existing "${files[@]}"
  delete_comments "${existing[@]}" "${duplicates[@]}"
}
