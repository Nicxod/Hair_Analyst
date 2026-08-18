# Local HairAnalyst AI

Engine lokal untuk analisis rambut dan try-on tanpa Gemini/OpenAI API.

## Model yang sudah dilatih

- `StableDiffusionInpaintPipeline`: renderer hairstyle lokal.
- `TinyHairUNet`: segmenter rambut yang dilatih dari 1.000 gambar Figaro.
- Checkpoint: `local_ai/models/hair_segmenter.pt`.
- `MediaPipe Face Mesh`: landmark wajah lokal untuk proporsi wajah dan jawline.
- `ranker.py`: ranking model hairstyle lokal berbasis proporsi wajah, panjang mask, tekstur, gender, dan deskripsi pengguna.
- `TinyHairTextureNet`: eksperimen classifier tekstur dari Figaro; API hanya mengaktifkannya jika validasi minimal 55%.

Training ulang segmenter:

```powershell
\.venv-local-ai\Scripts\python.exe -m local_ai.training.train_hair_segmenter --epochs 6 --batch-size 4
```

Metrik disimpan di `local_ai/models/hair_segmenter.metrics.json`.

Classifier tekstur disimpan di `local_ai/models/hair_attributes.pt` dan metriknya di
`local_ai/models/hair_attributes.metrics.json`. Checkpoint yang sekarang tersedia
memiliki validasi 16%, sehingga sengaja tidak dipakai oleh API agar hasil user tidak
menjadi prediksi acak. API memakai statistik tekstur lokal sebagai fallback yang aman.

Konfigurasi aman untuk RTX 4060 8 GB:

- Stable Diffusion Inpainting
- Resolusi 512x512
- Batch size 1
- FP16 dan CPU offload
- Model diunduh satu kali ke Hugging Face cache

Model default: `stable-diffusion-v1-5/stable-diffusion-inpainting`.

Catatan laptop CPU: satu try-on memerlukan sekitar 1–2 menit pada resolusi 384px.
Analisis metadata/ranking jauh lebih cepat; semua proses tetap berjalan di localhost.

## Setup Windows PowerShell

```powershell
python -m venv .venv-local-ai
.\.venv-local-ai\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r local_ai\requirements.txt
```

Model akan diunduh saat request try-on pertama. Perkiraan kebutuhan disk beberapa GB.

## Jalankan service

```powershell
\.venv-local-ai\Scripts\python.exe -m local_ai.server
```

Frontend harus memakai:

```env
VITE_TRY_ON_API_URL=http://127.0.0.1:8000
```

## Catatan training

Segmenter dipakai untuk membantu membuat mask rambut. Renderer generatif tetap memakai model pretrained lokal karena melatih generator hairstyle dari nol membutuhkan GPU besar dan pasangan data wajah-rambut berlisensi. Jangan mengumpulkan foto wajah orang dari internet tanpa izin.
