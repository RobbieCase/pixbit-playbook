#!/bin/zsh
set -euo pipefail
cd "${0:A:h}"
umask 077
export COPYFILE_DISABLE=1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
: "${PLAYBOOK_SSH_HOST:?Set PLAYBOOK_SSH_HOST to the SSH login and host}"
: "${PLAYBOOK_SSH_KEY:?Set PLAYBOOK_SSH_KEY to your private key file path}"
remote=(/usr/bin/ssh -T -o ConnectTimeout=12 -o ForwardAgent=no -o ClearAllForwardings=yes -o IdentitiesOnly=yes -i "$PLAYBOOK_SSH_KEY" -- "$PLAYBOOK_SSH_HOST")
case "${1:-push}" in
 rollback) "${remote[@]}" 'cd -P "$HOME/.local/share/pixbit-playbook/live-upgrade" && bash upgrade.sh rollback'; exit ;;
 push) ;;
 *) exit 2 ;;
esac
if ! [[ "${PIXBIT_DEVICE_ID:-}" =~ '^pixbit-[a-z0-9_-]+$' ]]; then
  echo 'Set PIXBIT_DEVICE_ID to the expected PixBit display ID.' >&2
  exit 1
fi
echo 'PLAYBOOK   /   Oracle update. Re-enables Playbook and restores Focus on its rotation.'
files=(pixels.mjs refresh.test.mjs packet.mjs badges.mjs city.mjs weather.mjs deck.mjs deck.test.mjs config.mjs connect.mjs engine.mjs native.mjs display.mjs logos.mjs render.mjs rotation.mjs score.mjs sports.mjs run.mjs settings.json panel.json test.mjs integration.test.mjs upgrade.sh team-art.json layout.mjs scoreboard.mjs scoreboard.test.mjs deploy.mjs)
if LC_ALL=C grep -Eq 'pbk_[A-Za-z0-9_.~-]{15,}' "${files[@]}";then echo 'Possible credential in source. Stopped.';exit 1;fi
release=$(node -e 'console.log(require("crypto").randomUUID())')
folder=".local/share/pixbit-playbook/releases/$release"
tar --format ustar -cf - "${files[@]}" | "${remote[@]}" "set -eu; umask 077; test -s .local/share/pixbit-playbook/pixbit.env; test \$(df -Pm \"\$HOME\"|awk 'NR==2{print \$4}') -ge 128 || { echo 'Low disk. No changes.';exit 1; }; mkdir $folder; cd $folder; tar -xf -; PLAYBOOK_EXPECTED_DEVICE_ID=$PIXBIT_DEVICE_ID bash upgrade.sh" 2>&1 | tee push.log
