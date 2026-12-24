---
title: Pembuat kunci Android
description: Buat kunci tanda tangan APK langsung di browser, cukup sekali untuk selamanya.
---

<script setup>
import BuatKunci from '../.vitepress/theme/BuatKunci.vue'
</script>

# Pembuat kunci Android

Android hanya mau memperbarui aplikasi yang ditandatangani kunci yang sama. Buat kuncinya **sekali saja** di sini, dari HP
atau komputer. Kuncinya dibuat di perangkat Anda dan tidak dikirim ke mana pun.

<BuatKunci />

## Pasang di GitHub

1. Buka repo aplikasi Anda, lalu **Settings → Secrets and variables → Actions → New repository secret**.
2. **Name**: `KUNCI_ANDROID`. **Secret**: tempel seluruh teks di atas. Tekan **Add secret**.

::: danger Simpan berkas `KUNCI_ANDROID.txt`
Taruh di tempat aman yang hanya bisa Anda buka, misalnya Google Drive pribadi. Kalau hilang, pelanggan yang sudah memasang
aplikasi tidak bisa memperbaruinya. Siapa pun yang memegang berkas ini bisa membuat aplikasi atas nama Anda, jadi jangan
dikirim ke grup atau diunggah ke repo.
:::
