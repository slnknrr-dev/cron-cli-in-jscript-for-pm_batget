@setlocal
@set "JSLIB_OUT=%TEMP%\cron.%RANDOM%%RANDOM%%RANDOM%.out"
@"%SystemRoot%\System32\cscript.exe" //nologo //job:crontab "%~dp0cron.wsf" %*
@set "JSLIB_RC=%ERRORLEVEL%"
@if exist "%JSLIB_OUT%" (@type "%JSLIB_OUT%"&@del "%JSLIB_OUT%" >NUL 2>NUL)
@endlocal&@exit /b %JSLIB_RC%
