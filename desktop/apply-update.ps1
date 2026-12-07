$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$jobFile=$env:SLAYER_UPDATE_JOB
$jobRoot=$null;$stage=$null;$backup=$null;$install=$null;$oldMoved=$false;$newMoved=$false;$failedCopy=$null;$stageCreated=$false;$rolledBack=$false;$installMutex=$null;$mutexHeld=$false;$cancelled=$false;$archiveInvalid=$false;$confirmed=$null
function NormalPath([string]$value){return [IO.Path]::GetFullPath($value).TrimEnd([IO.Path]::DirectorySeparatorChar)}
function AssertNoLinks([string]$value){
 $current=NormalPath $value
 while($current){
  if(Test-Path -LiteralPath $current){if((Get-Item -LiteralPath $current -Force).Attributes -band [IO.FileAttributes]::ReparsePoint){throw 'Linked update/install paths are not supported.'}}
  $parent=[IO.Path]::GetDirectoryName($current);if($parent -eq $current){break};$current=$parent
 }
}
function Below([string]$root,[string]$value){return (NormalPath $value).StartsWith((NormalPath $root)+'\',[StringComparison]::OrdinalIgnoreCase)}
function FileHash([string]$file){
 $stream=[IO.File]::OpenRead($file);$sha=[Security.Cryptography.SHA256]::Create()
 try{return [BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-','').ToLowerInvariant()}finally{$stream.Dispose();$sha.Dispose()}
}
function SafeRelative([string]$value){
 if(-not $value -or $value.Contains('\') -or $value.StartsWith('/') -or $value -match '[\x00-\x1f<>:"|?*]'){throw 'Unsafe archive path.'}
 foreach($part in $value.Split('/')){if(-not $part -or $part -in @('.','..') -or $part.EndsWith('.') -or $part.EndsWith(' ') -or $part -match '^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(\.|$)'){throw 'Unsafe archive filename.'}}
 return $value
}
function RunningInstall{
 if(-not $install){return $false}
 return [bool](Get-Process -Name 'Slayer Target Planner' -ErrorAction SilentlyContinue | Where-Object {$_.Path -and (Below $install $_.Path)})
}
function WriteJobJson([string]$name,$value){
 $file=Join-Path $jobRoot $name;$temporary=$file+'.'+$PID+'.tmp';AssertNoLinks $file;AssertNoLinks $temporary
 [IO.File]::WriteAllText($temporary,($value | ConvertTo-Json),[Text.UTF8Encoding]::new($false))
 if(Test-Path -LiteralPath $file){[IO.File]::Replace($temporary,$file,[NullString]::Value)}else{[IO.File]::Move($temporary,$file)}
}
function SaveResult([string]$status,[string]$message){
 if($jobRoot){WriteJobJson 'result.json' @{status=$status;message=$message;version=$config.version;backup=$backup;redownload=$archiveInvalid;startup=$confirmed}}
}
function UpdateProgress([string]$phase,[int]$percent){
 $key=$phase+'/'+$percent
 if($script:lastProgress -eq $key){return};$script:lastProgress=$key
 WriteJobJson 'progress.json' @{schema=1;id=$config.id;version=$config.version;phase=$phase;percent=$percent}
}
function AssertNotCancelled{
 $flag=Join-Path $jobRoot 'cancel.json';AssertNoLinks $flag
 if(Test-Path -LiteralPath $flag){throw [OperationCanceledException]::new('This update attempt was cancelled before installation. Check for updates to retry.')}
}
try{
 if(-not $jobFile -or [IO.Path]::GetFileName($jobFile) -ne 'job.json'){throw 'Missing update job.'}
 $jobRoot=NormalPath ([IO.Path]::GetDirectoryName($jobFile));AssertNoLinks $jobRoot
 $config=Get-Content -LiteralPath $jobFile -Raw -Encoding UTF8 | ConvertFrom-Json
 if($config.schema -ne 1 -or $config.id -notmatch '^[a-f0-9]{32}$' -or [IO.Path]::GetFileName($jobRoot) -ne $config.id -or $config.version -notmatch '^(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})$' -or $config.sha256 -notmatch '^[a-f0-9]{64}$' -or $config.size -le 0 -or $config.size -gt 536870912 -or $config.parentPid -le 0 -or $config.restart -isnot [bool]){throw 'Invalid update job.'}
 if($null -ne $config.prepareBeforeQuit -and $config.prepareBeforeQuit -isnot [bool]){throw 'Invalid preparation preference.'}
 $data=NormalPath $config.userData;$install=NormalPath $config.installDir;AssertNoLinks $data;AssertNoLinks $install
 if((NormalPath (Join-Path $data ('updates\'+$config.id))) -ne $jobRoot){throw 'Update job is outside application update storage.'}
 $forbidden=@([IO.Path]::GetPathRoot($install).TrimEnd('\'),$env:USERPROFILE,$env:SystemRoot,$env:ProgramFiles,${env:ProgramFiles(x86)},$env:ProgramData,[Environment]::GetFolderPath('DesktopDirectory'),[Environment]::GetFolderPath('MyDocuments'))
 if($forbidden -contains $install -or $install -eq $data -or (Below $data $install) -or (Below $install $data)){throw 'The installation must be a separate application folder.'}
 if(-not(Test-Path -LiteralPath (Join-Path $install 'Slayer Target Planner.exe') -PathType Leaf) -or -not(Test-Path -LiteralPath (Join-Path $install 'resources\app.asar') -PathType Leaf)){throw 'The original portable installation is missing.'}
 # Separate attempt IDs must still never swap the same installation concurrently.
 # An abandoned mutex is recoverable; stale folders are retained for inspection.
 $lockHash=[Security.Cryptography.SHA256]::Create()
 try{$lockName='Local\SlayerTargetPlanner-Update-'+[BitConverter]::ToString($lockHash.ComputeHash([Text.Encoding]::UTF8.GetBytes($install.ToLowerInvariant()))).Replace('-','')}finally{$lockHash.Dispose()}
 $installMutex=[Threading.Mutex]::new($false,$lockName)
 try{$mutexHeld=$installMutex.WaitOne(0)}catch [Threading.AbandonedMutexException]{$mutexHeld=$true}
 if(-not $mutexHeld){throw 'An update installer is already running for this application folder. Close the app to let it finish, then check for updates again if needed.'}
 AssertNotCancelled
 $parent=[IO.Path]::GetDirectoryName($install)
 $stageRelative='resources\.stp-update-'+$config.id
 $stage=NormalPath (Join-Path $install $stageRelative)
 # Same-volume renames retain the complete-folder rollback boundary. On the
 # normal Desktop/AppData volume, recovery files never need a Desktop sibling.
 $recoveryRoot=if([IO.Path]::GetPathRoot($install) -eq [IO.Path]::GetPathRoot($jobRoot)){$jobRoot}else{$parent}
 $backup=NormalPath (Join-Path $recoveryRoot $(if($recoveryRoot -eq $jobRoot){'previous'}else{'.stp-previous-'+$config.id}))
 $failedCopy=NormalPath (Join-Path $recoveryRoot $(if($recoveryRoot -eq $jobRoot){'failed'}else{'.stp-failed-'+$config.id}))
 if(-not(Below $install $stage) -or [IO.Path]::GetDirectoryName($backup) -ne $recoveryRoot -or [IO.Path]::GetDirectoryName($failedCopy) -ne $recoveryRoot){throw 'Unsafe update workspace.'}
 $legacy=@('.stp-update-','.stp-previous-','.stp-failed-') | ForEach-Object {Join-Path $parent ($_+$config.id)}
 foreach($target in @($stage,$backup,$failedCopy)+$legacy){if($target -eq $install -or (Test-Path -LiteralPath $target)){throw 'A previous update attempt occupies its staging or backup folder. Check for updates to retry with a fresh attempt; existing recovery folders were kept.'};AssertNoLinks $target}
 $archivePath=Join-Path $jobRoot 'package.zip';AssertNoLinks $archivePath
 if((Get-Item -LiteralPath $archivePath).Length -ne $config.size -or (FileHash $archivePath) -ne $config.sha256){$archiveInvalid=$true;throw 'The staged ZIP failed SHA-256 or size verification.'}
 AssertNotCancelled
 # Confirm that the bundled helper actually executed before the app closes.
 # Write atomically so the launcher cannot read a partially written acknowledgement.
 $ready=Join-Path $jobRoot 'helper-ready.json';$readyTemporary=$ready+'.tmp'
 AssertNoLinks $ready;AssertNoLinks $readyTemporary
 if((Test-Path -LiteralPath $ready) -or (Test-Path -LiteralPath $readyTemporary)){throw 'Updater startup acknowledgement already exists.'}
 @{schema=1;id=$config.id;version=$config.version;parentPid=$config.parentPid;pid=$PID} | ConvertTo-Json | Set-Content -LiteralPath $readyTemporary -Encoding UTF8
 [IO.File]::Move($readyTemporary,$ready)
 UpdateProgress 'extracting' 0
 $archive=[IO.Compression.ZipFile]::OpenRead($archivePath)
 try{
  if($archive.Entries.Count -gt 10000){throw 'The update archive has too many entries.'}
  $expectedRoot='Slayer Target Planner '+$config.version+' - Windows';$seen=[Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase);$files=@();[long]$expanded=0
  foreach($entry in $archive.Entries){
   $name=$entry.FullName.TrimEnd('/');[void](SafeRelative $name)
   if(-not $seen.Add($name)){throw 'Duplicate archive path.'}
   if($name -ne $expectedRoot -and -not $name.StartsWith($expectedRoot+'/',[StringComparison]::Ordinal)){throw 'The update has an unexpected package folder.'}
   if((($entry.ExternalAttributes -shr 16) -band 61440) -eq 40960 -or ($entry.ExternalAttributes -band 1024)){throw 'Links are not allowed in an update.'}
   if(-not $entry.Name){continue}
   if($name -eq $expectedRoot){throw 'The package root must be a directory.'}
   $relative=$name.Substring($expectedRoot.Length+1);$expanded+=$entry.Length
   if($expanded -gt 2147483648 -or $entry.Length -gt 536870912){throw 'The expanded update is too large.'}
   $target=NormalPath (Join-Path $stage $relative.Replace('/','\'));if(-not(Below $stage $target)){throw 'Archive path escaped staging.'}
   $files+=@{entry=$entry;relative=$relative;target=$target}
  }
  [void](New-Item -ItemType Directory -Path $stage);$stageCreated=$true
  [long]$extracted=0
  foreach($file in $files){
   AssertNotCancelled
   [void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($file.target))
   $inputStream=$file.entry.Open();$outputStream=[IO.File]::Open($file.target,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write)
   try{
    $buffer=New-Object byte[] 65536;[long]$written=0
    while(($read=$inputStream.Read($buffer,0,$buffer.Length)) -gt 0){$written+=$read;if($written -gt $file.entry.Length){throw 'Expanded file exceeds its declared size.'};$outputStream.Write($buffer,0,$read)}
    if($written -ne $file.entry.Length){throw 'Expanded file is truncated.'}
   }finally{$inputStream.Dispose();$outputStream.Dispose()}
   $extracted+=$written;UpdateProgress 'extracting' ([int][Math]::Floor(70*$extracted/[Math]::Max(1,$expanded)))
  }
 }finally{$archive.Dispose()}
 $manifest=Get-Content -LiteralPath (Join-Path $stage 'resources\update-manifest.json') -Raw -Encoding UTF8 | ConvertFrom-Json
 if($manifest.schema -ne 1 -or $manifest.version -cne $config.version -or $manifest.platform -cne 'win32' -or $manifest.arch -cne 'x64' -or $manifest.repository -cne 'Lolager23/slayer-target-planner'){throw 'The downloaded package has the wrong version or platform.'}
 foreach($required in @('Slayer Target Planner.exe','resources\app.asar','resources\update-manifest.json')){if(-not(Test-Path -LiteralPath (Join-Path $stage $required) -PathType Leaf)){throw 'The downloaded application is incomplete.'}}
 $hashes=@{};$hashLines=@(Get-Content -LiteralPath (Join-Path $stage 'resources\SHA256SUMS.txt') -Encoding UTF8);UpdateProgress 'verifying' 70
 foreach($line in $hashLines){
  AssertNotCancelled
  if($line -notmatch '^([a-f0-9]{64})  (.+)$'){throw 'Invalid application checksum manifest.'}
  $sha=$Matches[1];$relative=SafeRelative $Matches[2];if($hashes.ContainsKey($relative)){throw 'Duplicate application checksum.'}
  $target=NormalPath (Join-Path $stage $relative.Replace('/','\'));if(-not(Below $stage $target) -or -not(Test-Path -LiteralPath $target -PathType Leaf) -or (FileHash $target) -ne $sha){throw 'An application file failed checksum verification.'};$hashes[$relative]=$sha
  UpdateProgress 'verifying' (70+[int][Math]::Floor(29*$hashes.Count/[Math]::Max(1,$hashLines.Count)))
 }
 foreach($file in $files){if($file.relative -ne 'resources/SHA256SUMS.txt' -and -not $hashes.ContainsKey($file.relative)){throw 'An application file is missing from the checksum manifest.'}}
 AssertNotCancelled
 UpdateProgress 'prepared' 100
 WriteJobJson 'prepared.json' @{schema=1;id=$config.id;version=$config.version;parentPid=$config.parentPid;pid=$PID}
 $deadline=[DateTime]::UtcNow.AddSeconds(120)
 while((Get-Process -Id $config.parentPid -ErrorAction SilentlyContinue) -or (RunningInstall)){
  AssertNotCancelled
  if([DateTime]::UtcNow -gt $deadline){throw 'The app is still running. The update was not installed.'};Start-Sleep -Milliseconds 250
 }
 AssertNotCancelled
 AssertNoLinks $install;AssertNoLinks $stage;AssertNoLinks $backup
 Move-Item -LiteralPath $install -Destination $backup;$oldMoved=$true
 # Staging travelled inside the old app. Promote only that verified child;
 # the old runtime remains complete in its recovery directory.
 $stage=NormalPath (Join-Path $backup $stageRelative);AssertNoLinks $stage
 if(-not(Below $backup $stage)){throw 'Staging escaped its recovery directory.'}
 Move-Item -LiteralPath $stage -Destination $install;$newMoved=$true
 # Keep sharing files out of the launcher's top-level runtime files.
 $shareName='Slayer Target Planner '+$config.version+' - Windows.zip'
 $shareRoot=Join-Path $install 'share'
 [void][IO.Directory]::CreateDirectory($shareRoot)
 $shareZip=NormalPath (Join-Path $shareRoot $shareName)
 if(-not(Below $install $shareZip) -or (Test-Path -LiteralPath $shareZip)){throw 'Unexpected sharing ZIP destination.'}
 [IO.File]::Copy($archivePath,$shareZip,$false)
 [IO.File]::WriteAllText(($shareZip+'.sha256.txt'),($config.sha256+'  '+$shareName+[Environment]::NewLine))
 if($config.restart){
  # The installer is hidden; the interactive planner must reopen normally.
  $launched=Start-Process -FilePath (Join-Path $install 'Slayer Target Planner.exe') -ArgumentList ('--slayer-updated='+$config.id) -WorkingDirectory $install -WindowStyle Normal -PassThru
  $health=Join-Path $jobRoot 'healthy.json';$deadline=[DateTime]::UtcNow.AddSeconds(45);$exitedDeadline=$null
  while(-not(Test-Path -LiteralPath $health)){
   # A second instance can exit after forwarding the update token to the window
   # that won the single-instance lock. Give that instance time to acknowledge.
   if($launched.HasExited){if(-not $exitedDeadline){$exitedDeadline=[DateTime]::UtcNow.AddSeconds(3)}elseif([DateTime]::UtcNow -gt $exitedDeadline){throw 'The updated application exited before startup completed, or another application copy prevented its restart.'}}
   if([DateTime]::UtcNow -gt $deadline){throw 'The updated application did not confirm startup; its previous copy was retained.'};Start-Sleep -Milliseconds 250;$launched.Refresh()
  }
  $confirmed=Get-Content -LiteralPath $health -Raw -Encoding UTF8 | ConvertFrom-Json
  if($confirmed.version -cne $config.version){throw 'Updated application startup confirmation has the wrong version.'}
 }
 # Keep the previous complete copy, including any user-added files, outside the
 # Desktop when the storage volume permits the move. Never delete that copy.
 $savedBackup=Join-Path $jobRoot 'previous'
 try{if($backup -ne $savedBackup){if(-not(Below $jobRoot $savedBackup) -or (Test-Path -LiteralPath $savedBackup)){throw 'Backup storage is not empty.'};AssertNoLinks $savedBackup;Move-Item -LiteralPath $backup -Destination $savedBackup;$backup=$savedBackup}}catch{}
 SaveResult 'installed' 'Update installed. The previous application copy is retained for recovery.'
 # Cache cleanup is optional; a locked download must not undo a valid install.
 try{if((NormalPath $archivePath) -eq (NormalPath (Join-Path $jobRoot 'package.zip')) -and (Below $jobRoot $archivePath)){Remove-Item -LiteralPath $archivePath -Force}}catch{}
}catch{
 $reason=$_.Exception.Message
 $cancelled=$_.Exception -is [OperationCanceledException]
 if($oldMoved -and (Test-Path -LiteralPath $backup) -and -not(RunningInstall)){
  try{
   AssertNoLinks $install;AssertNoLinks $backup
   if($newMoved -and (Test-Path -LiteralPath $install)){if([IO.Path]::GetDirectoryName($failedCopy) -ne $recoveryRoot -or (Test-Path -LiteralPath $failedCopy)){throw 'Unsafe rollback destination.'};Move-Item -LiteralPath $install -Destination $failedCopy}
   if(-not(Test-Path -LiteralPath $install)){Move-Item -LiteralPath $backup -Destination $install;$rolledBack=$true;$backup=$null;if(-not $newMoved){$stage=NormalPath (Join-Path $install $stageRelative)}}
  }catch{$reason+=' Rollback needs manual review; both copies were retained.'}
 }
 SaveResult 'failed' $reason
 if($stageCreated -and -not $newMoved -and (Test-Path -LiteralPath $stage)){
  try{if($stage -ne (NormalPath (Join-Path $install $stageRelative)) -or -not(Below $install $stage)){throw 'Unsafe staging cleanup.'};AssertNoLinks $stage;if(Get-ChildItem -LiteralPath $stage -Recurse -Force | Where-Object {$_.Attributes -band [IO.FileAttributes]::ReparsePoint}){throw 'Linked staging contents.'};Remove-Item -LiteralPath $stage -Recurse -Force}catch{}
 }
 if(-not $cancelled -and $config.restart -and -not(RunningInstall) -and ($rolledBack -or -not $oldMoved -and (Test-Path -LiteralPath (Join-Path $install 'Slayer Target Planner.exe')))){try{Start-Process -FilePath (Join-Path $install 'Slayer Target Planner.exe') -WorkingDirectory $install -WindowStyle Normal}catch{}}
 exit 1
}finally{
 if($installMutex){
  if($mutexHeld){$installMutex.ReleaseMutex()};$installMutex.Dispose()
  # A later, unrelated process may reuse this PID. Mark retirement only after
  # folder work, rollback and mutex ownership have ended.
  try{WriteJobJson 'helper-finished.json' @{schema=1;id=$config.id;pid=$PID}}catch{}
 }
}
