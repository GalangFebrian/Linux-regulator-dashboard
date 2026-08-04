$transcript = Get-Content 'C:\Users\MID-022\.gemini\antigravity-ide\brain\73144ef4-e68d-440d-8845-6ee8bf108e5a\.system_generated\logs\transcript_full.jsonl' -Raw
$lines = $transcript -split "
"

function ExtractLastFileContent($fileName) {
    for ($i = $lines.Count - 1; $i -ge 0; $i--) {
        $line = $lines[$i]
        if ($line -match ""type":"MODEL"") {
            if ($line -match ""TargetFile":".*?$fileName"") {
                # This is a write_to_file call
                # We need to extract the CodeContent
                # We will just print that we found a write_to_file for it
                return "Found write_to_file at line $i"
            }
        }
    }
    return "Not found"
}

Write-Host "LgdFloorValidationView.tsx: " (ExtractLastFileContent "LgdFloorValidationView.tsx")
Write-Host "HaircutAgunanView.tsx: " (ExtractLastFileContent "HaircutAgunanView.tsx")
Write-Host "JurnalCkpnSyariahView.tsx: " (ExtractLastFileContent "JurnalCkpnSyariahView.tsx")
Write-Host "LgdFloorDashboardView.tsx: " (ExtractLastFileContent "LgdFloorDashboardView.tsx")
