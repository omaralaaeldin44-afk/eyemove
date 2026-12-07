# Synthesizes Arabic speech with the Windows OneCore voice and encodes it as MP3.
# Called by scripts/generate-speech-clips.js; the manifest is UTF-8 JSON: [{ "file": "x.mp3", "text": "..." }].
# Keep this file ASCII-only: Windows PowerShell 5.1 reads scripts without a BOM as ANSI.
param([string]$Manifest, [string]$OutDir)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Media.SpeechSynthesis.SpeechSynthesizer, Windows.Media.SpeechSynthesis, ContentType = WindowsRuntime]
$null = [Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType = WindowsRuntime]
$null = [Windows.Storage.Streams.InMemoryRandomAccessStream, Windows.Storage.Streams, ContentType = WindowsRuntime]
$null = [Windows.Media.Transcoding.MediaTranscoder, Windows.Media.Transcoding, ContentType = WindowsRuntime]
$null = [Windows.Media.MediaProperties.MediaEncodingProfile, Windows.Media.MediaProperties, ContentType = WindowsRuntime]
$ext = [System.WindowsRuntimeSystemExtensions].GetMethods()
$asTaskOp = ($ext | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
$asTaskActP = ($ext | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncActionWithProgress`1' })[0]
function Wait-Op($op, [Type]$t) { $task = $asTaskOp.MakeGenericMethod($t).Invoke($null, @($op)); $task.Wait(-1) | Out-Null; return $task.Result }
function Wait-ActP($op, [Type]$p) { $task = $asTaskActP.MakeGenericMethod($p).Invoke($null, @($op)); $task.Wait(-1) | Out-Null }
function Read-AllBytes($stream) {
  $reader = New-Object Windows.Storage.Streams.DataReader($stream.GetInputStreamAt(0))
  $size = [uint32]$stream.Size
  $null = Wait-Op ($reader.LoadAsync($size)) ([uint32])
  $bytes = New-Object byte[] $size
  $reader.ReadBytes($bytes)
  return ,$bytes
}

$synth = New-Object Windows.Media.SpeechSynthesis.SpeechSynthesizer
$voice = [Windows.Media.SpeechSynthesis.SpeechSynthesizer]::AllVoices | Where-Object { $_.Language -like 'ar*' } | Select-Object -First 1
if (-not $voice) { throw "No Arabic OneCore voice installed" }
$synth.Voice = $voice
Write-Output ("voice: " + $voice.DisplayName + " " + $voice.Language + " " + $voice.Gender)

$profile = [Windows.Media.MediaProperties.MediaEncodingProfile]::CreateMp3([Windows.Media.MediaProperties.AudioEncodingQuality]::Low)
$profile.Audio.ChannelCount = 1
$profile.Audio.SampleRate = 44100
$profile.Audio.Bitrate = 96000
$tc = New-Object Windows.Media.Transcoding.MediaTranscoder

$items = [IO.File]::ReadAllText($Manifest, [Text.Encoding]::UTF8) | ConvertFrom-Json
$n = 0
foreach ($item in $items) {
  $target = Join-Path $OutDir $item.file
  if (Test-Path $target) { continue }
  $speech = Wait-Op ($synth.SynthesizeTextToStreamAsync($item.text)) ([Windows.Media.SpeechSynthesis.SpeechSynthesisStream])
  $out = New-Object Windows.Storage.Streams.InMemoryRandomAccessStream
  $prep = Wait-Op ($tc.PrepareStreamTranscodeAsync($speech, $out, $profile)) ([Windows.Media.Transcoding.PrepareTranscodeResult])
  if (-not $prep.CanTranscode) { throw ("cannot transcode " + $item.file + ": " + $prep.FailureReason) }
  Wait-ActP ($prep.TranscodeAsync()) ([double])
  $bytes = Read-AllBytes $out
  if ($bytes.Length -lt 2000) { throw ("audio too small for " + $item.file) }
  [IO.File]::WriteAllBytes($target, $bytes)
  $speech.Dispose(); $out.Dispose()
  $n++
}
Write-Output ("generated " + $n)
