' 2026-12-08 (owner: automatic reels): starts tools/daily-reel.mjs without a window (Windows Task Scheduler, daily 07:45)
Set sh = CreateObject("WScript.Shell")
dir = CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName)
sh.CurrentDirectory = CreateObject("Scripting.FileSystemObject").GetParentFolderName(dir)
sh.Run "node """ & dir & "\daily-reel.mjs""", 0, False
