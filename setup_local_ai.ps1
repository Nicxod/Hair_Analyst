$ErrorActionPreference = 'Stop'

if (-not (Test-Path '.venv-local-ai\Scripts\python.exe')) {
  python -m venv .venv-local-ai
}

& .venv-local-ai\Scripts\python.exe -m pip install --upgrade pip
$torchIndex = if ($env:LOCAL_AI_USE_CUDA -eq '1') {
  'https://download.pytorch.org/whl/cu128'
} else {
  'https://download.pytorch.org/whl/cpu'
}
Write-Host "Installing PyTorch from $torchIndex" -ForegroundColor Cyan
& .venv-local-ai\Scripts\python.exe -m pip install torch==2.7.1 torchvision==0.22.1 --index-url $torchIndex
& .venv-local-ai\Scripts\python.exe -m pip install -r local_ai\requirements.txt

Write-Host 'Local AI siap. Jalankan:' -ForegroundColor Green
Write-Host '.\.venv-local-ai\Scripts\python.exe -m local_ai.server'
