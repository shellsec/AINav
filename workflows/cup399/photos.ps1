param([Parameter(Mandatory=$true)] [String]$Inputs, [string]$FFmpeg="ffmpeg")
$ErrorActionPreference="Stop"
$Root=Resolve-Path -LiteralPath "$PSScriptRoot/../../case399"
$Sources=Get-Content -Raw -Encoding utf8 -LiteralPath $Inputs | ConvertFrom-Json
if ($Sources.Count -ne 6) {throw "Expected six square image paths."}
$Start=[DateTime]::UtcNow
$Items=foreach ($i in 1..6) {
  $Source=Get-Item -LiteralPath $Sources[$i-1]
  $Timer=[Diagnostics.Stopwatch]::StartNew()
  $File=Join-Path $Root ('photos/{0:D2}.jpg' -f $i)
  & $FFmpeg -loglevel error -y -i $Source.FullName -vf "scale=1024:1024:flags=lanczos,setsar=1" -frames:v 1 -q:v 2 -pix_fmt yuvj444p $File | Out-Null
  if ($LASTEXITCODE) {throw "Image conversion failed at index $i"}
  [PSCustomObject]@{id=$i;ms=$Timer.ElapsedMilliseconds;bytes=(Get-Item -LiteralPath $File).Length}
}
$End=[DateTime]::UtcNow
[PSCustomObject]@{start=$Start.ToString('o');end=$End.ToString('o');ms=($End-$Start).TotalMilliseconds;outputs=$Items} | ConvertTo-Json -Depth 4 | Set-Content -Encoding utf8 -LiteralPath "$Root/trace/conversion.json"
