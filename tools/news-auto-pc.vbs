' 2026-12-08 (owner "B"): starts tools/news-auto-pc.mjs without a window (Windows Task Scheduler, every 20 min)
Set sh = CreateObject("WScript.Shell")
dir = CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName)
sh.Run "node """ & dir & "\news-auto-pc.mjs""", 0, False
