# One-command Google Cloud Run deploy script for ParentSafe Canada
param(
  [string]$ProjectId = $(gcloud config get-value project 2>$null),
  [string]$Region = "northamerica-northeast2",
  [string]$ServiceName = "parentsafe-canada"
)

if (-not $ProjectId -or $ProjectId -eq "(unset)") {
  Write-Error "Set a GCP project first: gcloud auth login; gcloud config set project YOUR_PROJECT_ID"
  exit 1
}

gcloud run deploy $ServiceName `
  --source . `
  --project $ProjectId `
  --region $Region `
  --allow-unauthenticated `
  --port 8080
