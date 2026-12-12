# Copies media and projects from this PC to Google Drive (My Drive/Editing).
# Copy only: nothing is deleted on the PC or on Drive. Safe to run again: it skips files already there.
#   powershell -ExecutionPolicy Bypass -File D:\Editing\cloud\upload-to-drive.ps1              (media only)
#   powershell -ExecutionPolicy Bypass -File D:\Editing\cloud\upload-to-drive.ps1 -Projects    (projects too)
param([switch]$Projects)
$ErrorActionPreference = 'Continue'

# Keep Windows from sleeping while this runs (the screen may still turn off).
# Lasts only as long as this window: closing it, or the upload finishing, lets the PC sleep again.
Add-Type -Namespace Win32 -Name Power -MemberDefinition '[DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint esFlags);'
[void][Win32.Power]::SetThreadExecutionState([uint32]'0x80000001')  # ES_CONTINUOUS | ES_SYSTEM_REQUIRED
$rc = (Get-Command rclone -ErrorAction SilentlyContinue).Source
if (-not $rc) { $rc = (Get-ChildItem "$env:LOCALAPPDATA\Microsoft\WinGet\Packages" -Recurse -Filter rclone.exe | Select-Object -First 1).FullName }
$log = 'D:\Editing\cloud\upload-to-drive.log'
$common = @('--transfers', '4', '--checkers', '8', '--drive-chunk-size', '128M', '--stats', '1m', '--stats-one-line', '--log-file', $log, '--log-level', 'INFO', '--exclude', 'node_modules/**', '--exclude', '*.bak*')

$jobs = @(
  @('D:\Editing\assets',   'gdrive:Editing/media/assets'),
  @('D:\Editing\models',   'gdrive:Editing/media/models'),
  @('D:\Editing\styles',   'gdrive:Editing/media/styles'),
  @('D:\Editing\public',   'gdrive:Editing/media/public')
)
if ($Projects) { $jobs += ,@('D:\Editing\projects', 'gdrive:Editing/projects') }
$failed = 0
foreach ($j in $jobs) {
  "== $(Get-Date -Format s) copying $($j[0]) -> $($j[1])" | Add-Content $log
  & $rc copy $j[0] $j[1] @common
  if ($LASTEXITCODE -ne 0) { $failed++; "!! failed: $($j[0])" | Add-Content $log }
}
"== $(Get-Date -Format s) finished, failed jobs: $failed" | Add-Content $log
exit $failed
