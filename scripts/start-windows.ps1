$ErrorActionPreference = "Stop"

$imageName = "pm-mvp"
$containerName = "pm-mvp"
$envArgs = @()

if (Test-Path -LiteralPath ".env") {
  $envArgs = @("--env-file", ".env")
}

docker build -t $imageName .
$existingContainer = docker ps -aq --filter "name=^/$containerName$"
if ($existingContainer) {
  docker rm -f $containerName | Out-Null
}
docker run -d --name $containerName @envArgs -p 8000:8000 $imageName | Out-Null

Write-Host "Server running at http://127.0.0.1:8000"
