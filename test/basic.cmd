@echo off
rem crontab in its own task folder and directory, so that a real crontab is left alone.
setlocal
set "BANIX_CRON_DIR=%TEMP%\cron-test.%RANDOM%%RANDOM%"
set "BANIX_CRON_FOLDER=banix-cron-test%RANDOM%"
call "%TU%\crontab%X%" -l 2>NUL
echo -l none: %errorlevel%
>"%TEMP%\cron-test.tab" (
  echo # banix test
  echo GREETING=hello
  echo */15 * * * * echo every quarter
  echo 30 2 * * 1-5 echo weekdays
  echo 0 6,18 1,15 * * echo twice a month
  echo @daily echo daily
)
call "%TU%\crontab%X%" -T "%TEMP%\cron-test.tab"
echo -T: %errorlevel%
>cron-bad.tab echo 5 4 1 * 1 echo both days
call "%TU%\crontab%X%" -T cron-bad.tab 2>&1
echo -T bad: %errorlevel%
call "%TU%\crontab%X%" "%TEMP%\cron-test.tab"
echo install: %errorlevel%
schtasks /Query /TN "\%BANIX_CRON_FOLDER%\line-3" >NUL 2>&1 && echo ok task line-3
schtasks /Query /TN "\%BANIX_CRON_FOLDER%\line-5-2" >NUL 2>&1 && echo ok task line-5-2
if exist "%BANIX_CRON_DIR%\line-4.cmd" echo ok job file
call "%TU%\crontab%X%" -l | findstr /b /c:"@daily"
call "%TU%\crontab%X%" -r
echo -r: %errorlevel%
schtasks /Query /TN "\%BANIX_CRON_FOLDER%\line-3" >NUL 2>&1 || echo ok task removed
call "%TU%\crontab%X%" -l 2>NUL
echo -l after: %errorlevel%
schtasks /Delete /TN "\%BANIX_CRON_FOLDER%" /F >NUL 2>&1
rd /s /q "%BANIX_CRON_DIR%" >NUL 2>&1
del "%TEMP%\cron-test.tab" cron-bad.tab >NUL 2>&1
