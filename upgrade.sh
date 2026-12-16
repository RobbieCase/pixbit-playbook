#!/usr/bin/env bash
set -euo pipefail
umask 077
root="$HOME/.local/share/pixbit-playbook"
name=pixbit-playbook.service
unit="$HOME/.config/systemd/user/$name"
release=${PWD##*/}
[[ "$PWD" == "$root/releases/$release" && "$release" =~ ^[0-9a-f-]{36}$ ]]
grep -qx '# Managed by PixBit Playbook' "$unit"
exec 9>"$root/live-upgrade.lock"
flock -n 9 || { echo 'Another update is running.'; exit 1; }
old=$(sed -n 's|^WorkingDirectory=%h/.local/share/pixbit-playbook/releases/||p' "$unit")
[[ "$old" =~ ^[0-9a-f-]{36}$ && -x "$root/releases/$old/node-bin" ]]
if systemctl --user is-active --quiet playbook-feed-trial.service || [[ -f "$HOME/.local/share/playbook-feed-trial/latest/active.json" ]];then
 echo 'Feed trial still open. No service changes.';exit 1
fi
run_check(){
 ( set -a; . "$root/pixbit.env"; set +a; export PLAYBOOK_RUNTIME=oracle PLAYBOOK_CLOUD=1
 ./node-bin --max-old-space-size=112 deploy.mjs "$1" )
}
restore(){
 trap - ERR INT TERM HUP
 set +e
 echo 'Rolling back only Playbook.'
 systemctl --user stop "$name"
 install -m 600 previous.service "$unit" || exit 1
 systemctl --user daemon-reload
 if [[ -s prior-scenes.json ]]; then
  run_check restore || { echo 'Could not verify scene restoration. Use Rollback.command to retry.'; exit 1; }
 fi
 if [[ -e was-running ]];then systemctl --user start "$name" || exit 1;fi
 if [[ ! -e was-enabled ]];then systemctl --user disable "$name";fi
 echo 'Previous Playbook setup restored.'
}
if [[ "${1:-}" == rollback ]];then
 [[ -f previous.service && -s prior-scenes.json ]]
 if [[ "$old" != "$release" ]] && ! cmp -s previous.service "$unit";then echo 'A different version is running. No changes.';exit 1;fi
 restore
 exit 0
fi
memory=$(awk '/^MemAvailable:/{print int($2/1024)}' /proc/meminfo)
disk=$(df -Pm "$HOME"|awk 'NR==2{print $4}')
echo "Available memory $memory MiB. Free disk $disk MiB."
if ((memory<220||disk<128));then echo 'Insufficient resources. Nothing removed or restarted.';exit 1;fi
ln -s "$(readlink -f "$root/releases/$old/node-bin")" node-bin
./node-bin --test --test-concurrency=1 test.mjs integration.test.mjs deck.test.mjs scoreboard.test.mjs refresh.test.mjs >test.log || { cat test.log;exit 1; }
echo 'Offline tests passed. Checking feeds, panel and current loop.'
run_check probe
cp "$unit" previous.service
systemctl --user is-active --quiet "$name" && touch was-running
systemctl --user is-enabled --quiet "$name" && touch was-enabled
sed -e "s/$old/$release/g" -e '/^Environment=PLAYBOOK_DECK=/d' "$unit" | awk '{print} /^\[Service\]$/{print "Environment=PLAYBOOK_DECK=1"}' > unit.tmp
grep -q "PLAYBOOK_BUILD=$release" unit.tmp
grep -q "ExecStart=.*$release/node-bin" unit.tmp
ln -sfnT "$PWD" "$root/live-upgrade"
trap 'restore; exit 1' ERR INT TERM HUP
systemctl --user stop "$name"
run_check prepare || { restore; exit 1; }
install -m 600 unit.tmp "$unit"
systemctl --user daemon-reload
systemctl --user enable "$name"
systemctl --user start "$name"
echo 'Watching the panel for a full rotation. Keep this window open.'
run_check verify || { restore; exit 1; }
systemctl --user is-active --quiet "$name"
trap - ERR INT TERM HUP
echo 'LIVE. Oracle is running Playbook independently. You can close the Mac.'
