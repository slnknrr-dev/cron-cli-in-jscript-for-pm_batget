// cron: crontab for Windows, in JScript, on jslib. Each line of the crontab becomes a task of the Task Scheduler.
var PKG = "cron", VERSION = "0.2.0";

function cronDir() { var d = env("BANIX_CRON_DIR") || (env("APPDATA") + "\\banix\\cron"); return d; }
function folder() { return env("BANIX_CRON_FOLDER") || "banix-cron"; }
function mkdirs(p) { if (!fso.FolderExists(p)) { mkdirs(fso.GetParentFolderName(p)); fso.CreateFolder(p); } }
var DOWS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
var MONS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

// one cron field -> sorted list of values, or null for '*'; step of '*/n' in .step
function field(s, lo, hi, names) {
  if (s == "*") return { all: true, step: 1 };
  var m = /^\*\/([0-9]+)$/.exec(s);
  if (m) return { all: true, step: +m[1] };
  var vals = {}, parts = s.split(","), i;
  for (i = 0; i < parts.length; i++) {
    var p = parts[i].toUpperCase(), step = 1, rm = /^(.*)\/([0-9]+)$/.exec(p);
    if (rm) { p = rm[1]; step = +rm[2]; }
    var a, b;
    function v(x) { if (/^[0-9]+$/.test(x)) return +x; if (names) { for (var k = 0; k < names.length; k++) if (names[k] == x) return k + (lo == 1 ? 1 : 0); } return NaN; }
    if (p == "*") { a = lo; b = hi; } else if (p.indexOf("-") > 0) { a = v(p.split("-")[0]); b = v(p.split("-")[1]); } else { a = v(p); b = rm ? hi : a; }
    if (isNaN(a) || isNaN(b) || a < lo || b > hi + (names == DOWS ? 1 : 0) || a > b) return null;
    for (var x = a; x <= b; x += step) vals[names == DOWS && x == 7 ? 0 : x] = 1;
  }
  var list = []; for (var k2 in vals) list.push(+k2); list.sort(function (x, y) { return x - y; });
  return { list: list };
}
// a crontab line -> list of schtasks schedules, or an error string
function schedules(spec) {
  var at = { "@reboot": ["ONLOGON"], "@yearly": ["0 0 1 1 *"], "@annually": ["0 0 1 1 *"], "@monthly": ["0 0 1 * *"], "@weekly": ["0 0 * * 0"], "@daily": ["0 0 * * *"], "@midnight": ["0 0 * * *"], "@hourly": ["0 * * * *"] };
  if (at[spec]) { if (at[spec][0] == "ONLOGON") return [["/SC", "ONLOGON"]]; spec = at[spec][0]; }
  var f = spec.split(/\s+/);
  if (f.length != 5) return "bad time specification";
  var mi = field(f[0], 0, 59), h = field(f[1], 0, 23), dom = field(f[2], 1, 31), mon = field(f[3], 1, 12, MONS), dow = field(f[4], 0, 6, DOWS);
  if (!mi || !h || !dom || !mon || !dow) return "bad time specification";
  var r = [];
  function hm(H, M) { return pad0(H, 2) + ":" + pad0(M, 2); }
  var restricted = !dom.all || !mon.all || !dow.all;
  // every N minutes, all day
  if (mi.all && h.all && !restricted) return [["/SC", "MINUTE", "/MO", "" + mi.step]];
  if (mi.all) return "a step in minutes works only with * in the other fields";
  // every N hours at minute M
  if (h.all && !restricted) { for (var i = 0; i < mi.list.length; i++) r.push(["/SC", "HOURLY", "/MO", "" + h.step, "/ST", hm(0, mi.list[i])]); return r; }
  if (h.all) return "a step in hours works only with * in the day fields";
  var times = [];
  for (var a = 0; a < h.list.length; a++) for (var b = 0; b < mi.list.length; b++) times.push(hm(h.list[a], mi.list[b]));
  if (times.length > 24) return "too many times in one line (more than 24)";
  for (var t = 0; t < times.length; t++) {
    if (!restricted) r.push(["/SC", "DAILY", "/ST", times[t]]);
    else if (dom.all && mon.all) { var d = []; for (var k = 0; k < dow.list.length; k++) d.push(DOWS[dow.list[k]]); r.push(["/SC", "WEEKLY", "/D", d.join(","), "/ST", times[t]]); }
    else if (dow.all) {
      var days = dom.all ? ["*"] : dom.list, mons = [];
      if (!mon.all) for (var k2 = 0; k2 < mon.list.length; k2++) mons.push(MONS[mon.list[k2] - 1]);
      for (var dd = 0; dd < days.length; dd++) r.push(["/SC", "MONTHLY", "/D", "" + days[dd]].concat(mons.length ? ["/M", mons.join(",")] : []).concat(["/ST", times[t]]));
    }
    else return "day of month and day of week together cannot be scheduled";
  }
  if (r.length > 62) return "too many tasks for one line (more than 62)";
  return r;
}
function parseTab(text) {
  var lines = text.replace(/\r/g, "").split("\n"), envs = [], jobs = [], errs = [], i;
  for (i = 0; i < lines.length; i++) {
    var l = trim(lines[i]), m;
    if (l == "" || l.charAt(0) == "#") continue;
    if ((m = /^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(l))) { envs.push([m[1], m[2].replace(/^(["'])(.*)\1$/, "$2")]); continue; }
    var spec, cmd;
    if ((m = /^(@[a-z]+)\s+(.*)$/.exec(l))) { spec = m[1]; cmd = m[2]; }
    else if ((m = /^(\S+\s+\S+\s+\S+\s+\S+\s+\S+)\s+(.*)$/.exec(l))) { spec = m[1]; cmd = m[2]; }
    else { errs.push((i + 1) + ": bad line"); continue; }
    var s = schedules(spec);
    if (typeof s == "string") { errs.push((i + 1) + ": " + s); continue; }
    jobs.push({ line: i + 1, spec: spec, cmd: cmd.replace(/%/g, "%"), sched: s, envs: envs.slice(0) });
  }
  return { jobs: jobs, errs: errs };
}
function schtasks(argv) {
  var parts = ["\"%SystemRoot%\\System32\\schtasks.exe\""];
  for (var i = 0; i < argv.length; i++) parts.push(/[\s"&|<>^]/.test(argv[i]) || argv[i] == "" ? "\"" + argv[i].replace(/"/g, "\\\"") + "\"" : argv[i]);
  return capture(parts.join(" "));
}
function existingTasks() {
  var r = schtasks(["/Query", "/FO", "CSV", "/NH"]), names = {}, lines = r.out.split(/\r?\n/), pre = "\\" + folder() + "\\";
  for (var i = 0; i < lines.length; i++) { var m = /^"([^"]*)"/.exec(lines[i]); if (m && m[1].toLowerCase().indexOf(pre.toLowerCase()) == 0) names[m[1]] = 1; }
  var list = []; for (var k in names) list.push(k);
  return list;
}
function removeTasks() {
  var t = existingTasks(), bad = 0;
  for (var i = 0; i < t.length; i++) if (schtasks(["/Delete", "/TN", t[i], "/F"]).code) bad++;
  var d = cronDir(), e;
  if (fso.FolderExists(d)) for (e = new Enumerator(fso.GetFolder(d).Files); !e.atEnd(); e.moveNext()) if (/^line-[0-9]+(-[0-9]+)?\.cmd$/i.test(e.item().Name)) e.item().Delete(true);
  return bad;
}
function install(text) {
  var p = parseTab(text);
  if (p.errs.length) { for (var i = 0; i < p.errs.length; i++) say("\"-\":" + p.errs[i]); say("errors in crontab file, can't install."); return 1; }
  var d = cronDir(); mkdirs(d);
  removeTasks();
  var runner = d + "\\run.vbs";
  var rv = fso.CreateTextFile(runner, true);
  rv.WriteLine("' Runs a banix cron job without a window. Written by crontab.");
  rv.WriteLine("CreateObject(\"WScript.Shell\").Run \"%ComSpec% /d /c \"\"\" & WScript.Arguments(0) & \"\"\"\", 0, False");
  rv.Close();
  var log = d + "\\cron.log", status = 0;
  for (var j = 0; j < p.jobs.length; j++) {
    var jb = p.jobs[j], cmdf = d + "\\line-" + jb.line + ".cmd";
    var body = "@rem " + jb.spec + " " + jb.cmd + "\r\n@cd /d \"%USERPROFILE%\"\r\n";
    for (var k = 0; k < jb.envs.length; k++) body += "@set \"" + jb.envs[k][0] + "=" + jb.envs[k][1] + "\"\r\n";
    body += "@>>\"" + log + "\" echo %DATE% %TIME% line " + jb.line + ": " + jb.cmd.replace(/%/g, "%%").replace(/[&|<>^]/g, "^$&") + "\r\n";
    body += "@(" + jb.cmd + ") >>\"" + log + "\" 2>&1\r\n";
    writeBytes(cmdf, argBytes(body), false);
    for (var s = 0; s < jb.sched.length; s++) {
      var tn = "\\" + folder() + "\\line-" + jb.line + (jb.sched.length > 1 ? "-" + (s + 1) : "");
      var a = ["/Create", "/F", "/TN", tn, "/TR", "wscript.exe //B //Nologo \"" + runner + "\" \"" + cmdf + "\""].concat(jb.sched[s]);
      var r = schtasks(a);
      if (r.code) { say("crontab: line " + jb.line + ": " + trim(r.err || r.out).split(/\r?\n/)[0]); status = 1; }
    }
  }
  writeBytes(d + "\\crontab", text, false);
  return status;
}
function crontab(args) {
  var g = getopt(args, { short: "lerTiu:", long: { "help": ["help", 0], "version": ["version", 0] } });
  var mode = null, i;
  for (i = 0; i < g.o.length; i++) {
    var k = g.o[i][0];
    if (k == "l" || k == "e" || k == "r" || k == "T") mode = k;
    else if (k == "u") usageError("only your own crontab can be changed");
    else if (k == "help") printHelp([
      "Usage: crontab [FILE | -]   install FILE (or standard input) as your crontab",
      "       crontab -l           list your crontab",
      "       crontab -e           edit it with %VISUAL%, %EDITOR% or notepad",
      "       crontab -r           remove it",
      "       crontab -T FILE      check FILE without installing it",
      "",
      "Every job becomes a task of the Task Scheduler in the folder \\banix-cron\\, which runs",
      "the command through cmd.exe without a window, as you, while you are logged on;",
      "its output goes to %APPDATA%\\banix\\cron\\cron.log. NAME=value lines set variables.",
      "@reboot runs at logon. Fields allow *, */N, lists, ranges and names; a day of the",
      "month together with a day of the week, and steps in minutes or hours combined with",
      "other fields, cannot be scheduled and are refused."]);
    else if (k == "version") printVersion();
  }
  var d = cronDir(), tab = d + "\\crontab", user = env("USERNAME");
  if (mode == "l") {
    if (!fso.FileExists(tab)) { say("no crontab for " + user); return 1; }
    out(readBytes(tab)); return 0;
  }
  if (mode == "r") {
    if (!fso.FileExists(tab) && !existingTasks().length) { say("no crontab for " + user); return 1; }
    removeTasks(); if (fso.FileExists(tab)) fso.DeleteFile(tab, true); return 0;
  }
  if (mode == "T") {
    var tt = readInput(g.rest.length ? g.rest[0] : "-"); if (tt == null) return 1;
    var pt = parseTab(tt);
    for (i = 0; i < pt.errs.length; i++) say("\"" + (g.rest[0] || "-") + "\":" + pt.errs[i]);
    if (pt.errs.length) return 1;
    for (i = 0; i < pt.jobs.length; i++) for (var s = 0; s < pt.jobs[i].sched.length; s++) out("line " + pt.jobs[i].line + ": " + pt.jobs[i].sched[s].join(" ") + "\r\n");
    return 0;
  }
  if (mode == "e") {
    mkdirs(d);
    var tmp = tempPath(".crontab"), before = fso.FileExists(tab) ? readBytes(tab) : "# m h dom mon dow command\r\n";
    writeBytes(tmp, before, false);
    var ed = env("VISUAL") || env("EDITOR") || "notepad.exe";
    while (true) {
      sh.Run("\"" + ed + "\" \"" + tmp + "\"", 1, true);
      var after = readBytes(tmp);
      if (after == before && fso.FileExists(tab)) { say("crontab: no changes made to crontab"); fso.DeleteFile(tmp, true); return 0; }
      var pe = parseTab(after);
      if (!pe.errs.length) { say("crontab: installing new crontab"); var rc = install(after); fso.DeleteFile(tmp, true); return rc; }
      for (i = 0; i < pe.errs.length; i++) say("\"" + tmp + "\":" + pe.errs[i]);
      say("errors in crontab file, edit again? (y/n)");
      var ans = WScript.StdIn.ReadLine();
      if (!/^y/i.test(ans)) { say("crontab: edits left in " + tmp); return 1; }
    }
  }
  var text = readInput(g.rest.length ? g.rest[0] : "-");
  if (text == null) return 1;
  return install(text);
}

function main(cmd) { jsMain(cmd, { crontab: crontab }); }
