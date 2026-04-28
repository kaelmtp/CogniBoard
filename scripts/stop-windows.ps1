$ErrorActionPreference = "Stop"

$existingContainer = docker ps -aq --filter "name=^/pm-mvp$"
if ($existingContainer) {
  docker rm -f pm-mvp | Out-Null
}
Write-Host "Server stopped"
