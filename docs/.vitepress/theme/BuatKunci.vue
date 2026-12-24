<script setup lang="ts">
import { ref } from 'vue';
import { buatKunci } from './buat-kunci';

const nama = ref('');
const hasil = ref('');
const galat = ref('');
const sibuk = ref(false);
const tersalin = ref(false);
const tersimpan = ref(false);

async function buat() {
  galat.value = '';
  sibuk.value = true;
  try {
    hasil.value = await buatKunci(nama.value.trim());
  } catch (e) {
    galat.value = `Kunci tidak bisa dibuat di browser ini. Coba Chrome terbaru. (${(e as Error).message})`;
  } finally {
    sibuk.value = false;
  }
}

async function salin() {
  galat.value = '';
  try {
    await navigator.clipboard.writeText(hasil.value);
    tersalin.value = true;
    setTimeout(() => (tersalin.value = false), 2500);
  } catch {
    galat.value = 'Tidak bisa menyalin otomatis. Tekan lama kotak teksnya, pilih semua, lalu salin.';
  }
}

function simpan() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([hasil.value], { type: 'text/plain' }));
  a.download = 'KUNCI_ANDROID.txt';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  tersimpan.value = true;
}
</script>

<template>
  <div class="kunci">
    <form v-if="!hasil" @submit.prevent="buat">
      <label for="kunci-nama">Nama toko atau aplikasi</label>
      <input id="kunci-nama" v-model="nama" required maxlength="40" pattern="[A-Za-z0-9 .\-]+" placeholder="Toko Saya" autocomplete="off" />
      <button type="submit" :disabled="sibuk">{{ sibuk ? 'Membuat kunci…' : 'Buat kunci' }}</button>
    </form>
    <div v-else>
      <label for="kunci-hasil">Isi secret <code>KUNCI_ANDROID</code></label>
      <textarea id="kunci-hasil" readonly rows="5" :value="hasil" @focus="($event.target as HTMLTextAreaElement).select()" />
      <div class="tombol">
        <button type="button" @click="simpan">{{ tersimpan ? 'Berkas diunduh' : 'Simpan berkas' }}</button>
        <button type="button" class="kedua" @click="salin">{{ tersalin ? 'Tersalin' : 'Salin teks' }}</button>
      </div>
      <p>Simpan berkasnya dulu sebelum menutup halaman ini. Kunci yang sama tidak bisa dibuat ulang.</p>
    </div>
    <p v-if="galat" role="alert" class="galat">{{ galat }}</p>
  </div>
</template>

<style scoped>
.kunci { margin: 24px 0; padding: 20px; border: 1px solid var(--vp-c-divider); border-radius: 12px; background: var(--vp-c-bg-soft); }
label { display: block; margin-bottom: 6px; font-weight: 600; }
input, textarea { width: 100%; padding: 10px 12px; border: 1px solid var(--vp-c-border); border-radius: 8px; background: var(--vp-c-bg); font-size: 16px; }
textarea { font-family: var(--vp-font-family-mono); font-size: 13px; word-break: break-all; resize: vertical; }
input:focus-visible, textarea:focus-visible, button:focus-visible { outline: 2px solid var(--vp-c-brand-1); outline-offset: 2px; }
button { min-height: 44px; margin-top: 12px; padding: 0 18px; border: 1px solid var(--vp-c-brand-3); border-radius: 8px; background: var(--vp-c-brand-3); color: #fff; font-weight: 600; }
button:disabled { opacity: 0.6; }
.kedua { background: transparent; color: var(--vp-c-brand-1); }
.tombol { display: flex; flex-wrap: wrap; gap: 0 10px; }
.kunci p { margin: 12px 0 0; font-size: 14px; }
.galat { color: var(--vp-c-danger-1); }
</style>
