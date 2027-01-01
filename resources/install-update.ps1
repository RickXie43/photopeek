param(
  [Parameter(Mandatory, ParameterSetName='Prepare')][switch]$Prepare,
  [Parameter(Mandatory, ParameterSetName='Prepare')][string]$Version,
  [Parameter(Mandatory, ParameterSetName='Install')][int]$ParentId
)
$ErrorActionPreference = 'Stop'
$programs = Join-Path $env:LOCALAPPDATA 'Programs'
if ((Split-Path $PSScriptRoot -Parent) -ne $programs -or (Split-Path $PSScriptRoot -Leaf) -notlike '.photopeek-update-*') {
  throw 'Invalid update directory'
}
$install = Join-Path $programs 'photopeek'
$exe = Join-Path $install 'photopeek.exe'
$staged = Join-Path $PSScriptRoot 'new'
$backup = Join-Path $PSScriptRoot 'backup'
$archive = Join-Path $PSScriptRoot 'update.zip'

if ($Prepare) {
  Expand-Archive -LiteralPath $archive -DestinationPath $staged
  $newExe = Join-Path $staged 'photopeek.exe'
  $product = (Get-Item -LiteralPath $newExe).VersionInfo.ProductVersion
  if ($product -notin @($Version, "$Version.0") -or !(Test-Path -LiteralPath (Join-Path $staged 'resources\app.asar'))) {
    throw 'Unexpected PhotoPeek build'
  }
  Remove-Item -LiteralPath $archive
  exit 0
}

try {
  $parent = Get-Process -Id $ParentId -ErrorAction SilentlyContinue
  if ($parent -and !$parent.WaitForExit(90000)) { throw 'PhotoPeek is still running' }
  # Preserve all unrelated files, including any portable library in this folder.
  $files = Get-ChildItem -LiteralPath $staged -Recurse -File -Force
  if (!$files -or !(Test-Path -LiteralPath $exe)) { throw 'Missing application files' }
  foreach ($file in $files) {
    $relative = $file.FullName.Substring($staged.Length + 1)
    $old = Join-Path $install $relative
    if (Test-Path -LiteralPath $old -PathType Leaf) {
      $copy = Join-Path $backup $relative
      New-Item -ItemType Directory -Path (Split-Path $copy -Parent) -Force | Out-Null
      Copy-Item -LiteralPath $old -Destination $copy
    }
  }
  try {
    Get-ChildItem -LiteralPath $staged -Force | Copy-Item -Destination $install -Recurse -Force
    Start-Process -FilePath $exe -WorkingDirectory $install
  } catch {
    Get-ChildItem -LiteralPath $backup -Force | Copy-Item -Destination $install -Recurse -Force
    Start-Process -FilePath $exe -WorkingDirectory $install
    throw
  }
} catch {
  Add-Type -AssemblyName System.Windows.Forms
  [System.Windows.Forms.MessageBox]::Show("Update failed. Please retry or download from GitHub.`n$_", 'PhotoPeek') | Out-Null
  exit 1
}
# Only remove the two private subdirectories created by this updater.
foreach ($item in @($staged, $backup)) {
  $resolved = (Resolve-Path -LiteralPath $item).Path
  if ((Split-Path $resolved -Parent) -eq $PSScriptRoot) {
    Remove-Item -LiteralPath $resolved -Recurse -Force
  }
}
Remove-Item -LiteralPath $PSCommandPath -Force
Remove-Item -LiteralPath $PSScriptRoot -ErrorAction SilentlyContinue
