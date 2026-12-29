/* node guard.test.ts */
import assert from "node:assert";
import { risky } from "./guard.ts";

const ask = `sudo ls
doas reboot
/usr/bin/sudo -n true
cd /x && sudo make install
FOO=1 sudo x
echo hi | sudo tee /etc/x
bash -c "sudo id"
ssh host 'sudo reboot'
ssh -p 22 host docker restart web
rm -rf build
rm -r x
rm -f -R x
\\rm -fr x
rm x --recursive
ls | xargs -0 rm -rf
find . -name x -exec rm -rf {} \\;
find /home/x -type f -delete
for d in a b; do rm -r $d; done
(cd a; rm -rf b)
rm \\\n -rf x
git push
git -C /a/b push origin main
git -C "/a b" -c x=y push
git commit -m x && git push --force
git clean -fdx
docker restart example-web
/usr/bin/docker compose -f a.yml up -d
/usr/bin/docker exec -it example-db psql
docker-compose down
docker volume rm x
docker system prune -f
pass show example/item
T=$(pass example/item | head -1)
env A=1 timeout 5 pass -c x
if pass show x; then :; fi
sh -lc 'cd x; sudo y'
eval "a; sudo b"
echo "$(sudo cat /x)"
ssh host "cd x && docker compose down"
rg 'a|b' . && rm -rf 'my dir'`.split("\n").reduce<string[]>((a, l) => (l.startsWith(" -rf") ? (a[a.length - 1] += "\n" + l, a) : [...a, l]), []).map((l) => l.replace("\\n -rf", "\\\n -rf"));

const free = `ls -la
rm file.txt
rm -f a.txt b-r.txt
grep -rn sudo /etc
rg 'sudo|doas' .
echo "use sudo here"
echo "step 1; sudo later (rm -r x)"
awk '{ print $1; pass }' f
git status
git pull --rebase
git stash push
git log --grep push
docker ps -a
docker logs -f web --tail 5
/usr/bin/docker inspect example-web
docker run --rm alpine true
docker build -t x .
find . -name '*.ts'
passwd --help
cat password.txt
npm run format
python3 - <<X\ndef f():\n    pass\n\nX
node -e "removeDir()"
mkdir -p a/rm && ls a/rm -r`.split("\n").map((l) => l.replaceAll("\\n", "\n"));

for (const c of ask) assert.ok(risky(c), `should ask: ${c}`);
for (const c of free) assert.ok(!risky(c), `should be free: ${c} (${risky(c)})`);
console.log(`ok: ${ask.length} ask, ${free.length} free`);
