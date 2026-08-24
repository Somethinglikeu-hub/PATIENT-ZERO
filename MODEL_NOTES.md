# PATIENT ZERO - Model Research Notes

## Hardware Specifications
- **GPU**: NVIDIA GeForce RTX 4060 (8 GB VRAM / 8188 MiB detected)
- **CPU**: AMD Ryzen 5 7500F (6 cores, 12 threads)
- **RAM**: 16 GB (16,065 MB detected)
- **OS**: Windows 11 (Build 26200)
- **NVIDIA Driver**: 596.49
- **CUDA Version**: 13.2
- **PyTorch**: 2.13.0+cu130

## Model Options for 8 GB VRAM

### FLUX.1 Schnell (Apache 2.0 - Commercial OK)
- **Source**: https://huggingface.co/black-forest-labs/FLUX.1-schnell
- **License**: Apache 2.0 ✓
- **Size**: ~23 GB (fp16), ~12 GB (fp8/quantized)
- **VRAM**: ~8-10 GB with fp8 + CPU offloading
- **Quality**: Excellent for concept art, good at illustration
- **Speed**: Fast (4-step distillation)
- **Notes**: Official distilled version, good for quick iterations

### FLUX.1 Dev (Non-Commercial License)
- **Source**: https://huggingface.co/black-forest-labs/FLUX.1-dev
- **License**: FLUX.1 Dev Non-Commercial License ✗
- **Size**: ~23 GB (fp16), ~12 GB (fp8/quantized)
- **VRAM**: Similar to Schnell
- **Quality**: Higher quality than Schnell
- **Notes**: NOT for commercial use - avoid for PATIENT ZERO

### FLUX.1 Krea Dev (Non-Commercial License)
- **Source**: https://huggingface.co/black-forest-labs/FLUX.1-Krea-dev
- **License**: FLUX.1 Dev Non-Commercial License ✗
- **Notes**: NOT for commercial use

### SDXL (Apache 2.0)
- **Source**: https://huggingface.co/stabilityai/stable-diffusion-xl-base-1.0
- **License**: Apache 2.0 ✓ (with some restrictions)
- **Size**: ~6.5 GB (fp16)
- **VRAM**: ~6-8 GB with optimizations
- **Quality**: Good, but older architecture
- **Notes**: May need refiner for best quality

### SDXL Turbo (Non-Commercial)
- **Source**: https://huggingface.co/stabilityai/sdxl-turbo
- **License**: Non-commercial research only ✗

### SD 1.5 / SD 2.1 (CreativeML OpenRAIL)
- **License**: CreativeML OpenRAIL-M (commercial with restrictions) ⚠
- **Size**: ~2-4 GB
- **VRAM**: Very low (~4-6 GB)
- **Quality**: Lower than modern models
- **Notes**: Good for LoRA training, limited concept art quality

### Pony Diffusion V6 (CreativeML OpenRAIL)
- **Source**: https://huggingface.co/purpledog/pony-diffusion-v6
- **License**: CreativeML OpenRAIL ⚠
- **Size**: ~6 GB
- **VRAM**: ~6-8 GB
- **Quality**: Excellent for stylized/illustration
- **Notes**: Strong at anime/illustration style

### Juggernaut XL (CreativeML OpenRAIL)
- **Source**: https://huggingface.co/RunDiffusion/Juggernaut-XL-v9
- **License**: CreativeML OpenRAIL ⚠
- **Size**: ~6 GB
- **VRAM**: ~6-8 GB
- **Quality**: Very good for photorealistic + artistic
- **Notes**: Good general purpose

### DreamShaper XL (CreativeML OpenRAIL)
- **Source**: https://huggingface.co/Lykon/DreamShaper-XL
- **License**: CreativeML OpenRAIL ⚠
- **Quality**: Good for artistic/illustration

## Recommendation for PATIENT ZERO

**Primary Choice: FLUX.1 Schnell (fp8 quantized)**
- Apache 2.0 license - commercial use permitted
- Best quality for concept art/illustration on 8GB VRAM
- Fast 4-step generation
- fp8 quantization fits in 8GB with CPU offloading

**Backup: Juggernaut XL or DreamShaper XL**
- CreativeML OpenRAIL - commercial with attribution
- Proven on 8GB VRAM
- Good illustration quality

**For LoRA Training Later: SDXL or Pony Diffusion V6**
- Smaller base models easier to train
- Good community support

## Download Plan
1. Download FLUX.1 Schnell fp8 from HF
2. Download FLUX VAE (required)
3. Download CLIP-L and T5 text encoders
4. Test with ComfyUI
