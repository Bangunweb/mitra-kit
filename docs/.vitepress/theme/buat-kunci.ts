import forge from 'node-forge';

const kePem = (b: ArrayBuffer) => {
  let s = '';
  for (const x of new Uint8Array(b)) s += String.fromCharCode(x);
  return s;
};

/**
 * Kunci tanda tangan Android (PKCS#12, RSA 3072, 30 tahun) sebagai satu teks untuk secret KUNCI_ANDROID.
 * Seluruhnya dibuat di perangkat ini; tidak ada yang dikirim ke server.
 */
export async function buatKunci(nama: string): Promise<string> {
  const pasangan = await crypto.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 3072, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['sign', 'verify'],
  );
  const der = kePem(await crypto.subtle.exportKey('pkcs8', pasangan.privateKey));
  const privat = forge.pki.privateKeyFromAsn1(forge.asn1.fromDer(der)) as forge.pki.rsa.PrivateKey;
  const c = forge.pki.createCertificate();
  c.publicKey = forge.pki.setRsaPublicKey(privat.n, privat.e);
  const acak = (n: number) => crypto.getRandomValues(new Uint8Array(n));
  c.serialNumber = `01${Array.from(acak(8), (x) => x.toString(16).padStart(2, '0')).join('')}`;
  c.validity.notBefore = new Date();
  c.validity.notAfter = new Date(Date.now() + 30 * 365.25 * 86400e3);
  const s = [{ name: 'commonName', value: nama }];
  c.setSubject(s);
  c.setIssuer(s);
  c.sign(privat, forge.md.sha256.create());
  const sandi = Array.from(acak(24), (x) => x.toString(16).padStart(2, '0')).join('');
  const p12 = forge.pkcs12.toPkcs12Asn1(privat, [c], sandi, { algorithm: 'aes256', friendlyName: 'toko' });
  return btoa(JSON.stringify({ p12: btoa(forge.asn1.toDer(p12).getBytes()), sandi, alias: 'toko' }));
}
