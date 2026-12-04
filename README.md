# cron

crontab for Windows: cron jobs as tasks of the Task Scheduler, written in JScript.

| field | value |
|---|---|
| kind | cli |
| version | 0.2.1 |
| category | system |
| bin | `crontab` |
| src | `cron.js` `cron.wsf` |
| depends | `jslib` |
| license | MIT |

```bat
crontab -l
crontab -e
crontab mytab.txt
crontab -T mytab.txt
crontab -r
```

```
# m  h  dom mon dow  command
BACKUP=D:\backup
*/15 *  *   *   *    curl -s https://example.com/ping
30   2  *   *   1-5  robocopy C:\work %BACKUP% /MIR
0    6  1,15 *  *    cleanmgr /sagerun:1
@reboot              echo started >> %TEMP%\boot.log
```

`crontab` is in `src/cron.js`, on [jslib][]; batget installs the sources together with jslib; CI also packs it into one `.bat` file with [batpak][] for use without banix.

A package of [banix](https://github.com/slnknrr-dev/banix-system-in-batchfile-for-sysadmin), a Unix-like userland for Windows written in batch.

## How it runs

- Every job becomes a task of the Task Scheduler in the folder `\banix-cron\`, named `line-N` after its line (`line-N-K` when one line needs several tasks).
- The command goes into `%APPDATA%\banix\cron\line-N.cmd` and runs through `cmd.exe`, as you, without a window, while you are logged on. `NAME=value` lines before it set variables; the job starts in `%USERPROFILE%`.
- Each run appends the time, the line and the output of the command to `%APPDATA%\banix\cron\cron.log`.
- The crontab itself is kept in `%APPDATA%\banix\cron\crontab`.

## Schedules

| crontab | Task Scheduler |
|---|---|
| `*/N * * * *`, `* * * * *` | every N minutes |
| `M */N * * *`, `M * * * *` | every N hours at minute M |
| `M H * * *` | daily |
| `M H * * DOW` | weekly on those days |
| `M H DOM * *`, `M H DOM MON *` | monthly on those days, in those months |
| `@hourly @daily @midnight @weekly @monthly @yearly @annually` | as above |
| `@reboot` | at logon |

Fields allow `*`, `*/N`, lists, ranges, steps in ranges and the names `MON`..`SUN`, `JAN`..`DEC`. Lists of hours and minutes make one task for each time.

## Limitations

- A day of the month together with a day of the week, and steps in minutes or hours together with day fields, cannot be scheduled; `crontab` refuses the file and says which line.
- Output is logged, not mailed. Jobs run only while you are logged on.
- `-u` is not there: each user has their own crontab.

## Install

```bat
batget install cron
```

Without banix, download `crontab.bat` from the [latest release](https://github.com/slnknrr-dev/cron-cli-in-jscript-for-pm_batget/releases/latest) and put it on `PATH`.

## Status

Works. The test in `test/` runs in CI against the source and against the pack; it uses its own task folder.

## License

MIT, see [LICENSE.md](LICENSE.md). По-русски: [README_RU.md](README_RU.md).

[jslib]: https://github.com/slnknrr-dev/jslib-lib-in-jscript-for-pm_batget
[batpak]: https://github.com/slnknrr-dev/batpak-cli-in-batchfile-for-pm_batget
