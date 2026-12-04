# cron

crontab для Windows: задания cron как задачи Планировщика заданий, на JScript.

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

`crontab` — в `src/cron.js`, на [jslib][]; batget ставит исходники вместе с jslib; CI ещё упаковывает его в один `.bat` с помощью [batpak][] для работы без banix.

Пакет [banix](https://github.com/slnknrr-dev/banix-system-in-batchfile-for-sysadmin) — Unix-подобного окружения для Windows на batch.

## Как это работает

- Каждое задание становится задачей Планировщика в папке `\banix-cron\` с именем `line-N` по номеру строки (`line-N-K`, если строке нужно несколько задач).
- Команда записывается в `%APPDATA%\banix\cron\line-N.cmd` и выполняется через `cmd.exe` от вашего имени, без окна, пока вы вошли в систему. Строки `ИМЯ=значение` перед ней задают переменные; задание начинается в `%USERPROFILE%`.
- Каждый запуск дописывает время, строку и вывод команды в `%APPDATA%\banix\cron\cron.log`.
- Сам crontab хранится в `%APPDATA%\banix\cron\crontab`.

## Расписания

| crontab | Планировщик |
|---|---|
| `*/N * * * *`, `* * * * *` | каждые N минут |
| `M */N * * *`, `M * * * *` | каждые N часов в минуту M |
| `M H * * *` | ежедневно |
| `M H * * DOW` | еженедельно в эти дни |
| `M H DOM * *`, `M H DOM MON *` | ежемесячно в эти дни, в эти месяцы |
| `@hourly @daily @midnight @weekly @monthly @yearly @annually` | как выше |
| `@reboot` | при входе в систему |

Поля понимают `*`, `*/N`, списки, диапазоны, шаги в диапазонах и имена `MON`..`SUN`, `JAN`..`DEC`. Списки часов и минут дают по задаче на каждое время.

## Ограничения

- День месяца вместе с днём недели и шаги в минутах или часах вместе с полями дней запланировать нельзя; `crontab` отклоняет файл и называет строку.
- Вывод пишется в журнал, а не по почте. Задания выполняются, только пока вы вошли в систему.
- `-u` нет: у каждого пользователя свой crontab.

## Установка

```bat
batget install cron
```

Без banix скачайте `crontab.bat` из [последнего релиза](https://github.com/slnknrr-dev/cron-cli-in-jscript-for-pm_batget/releases/latest) и положите в `PATH`.

## Состояние

Работает. Тест из `test/` гоняется в CI на исходнике и на паке; он использует свою папку задач.

## Лицензия

MIT, см. [LICENSE.md](LICENSE.md). English: [README.md](README.md).

[jslib]: https://github.com/slnknrr-dev/jslib-lib-in-jscript-for-pm_batget
[batpak]: https://github.com/slnknrr-dev/batpak-cli-in-batchfile-for-pm_batget
