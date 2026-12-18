/** Validator kontrak dari openapi.yaml (JSON Schema 2020-12 lewat Ajv). */
import { readFileSync } from 'node:fs';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { parse } from 'yaml';

type Obj = Record<string, any>;

export const spec: Obj = parse(readFileSync(new URL('../../../openapi.yaml', import.meta.url), 'utf8'));

const ajv = new (Ajv2020 as any)({ strict: false, allErrors: true, validateFormats: true });
(addFormats as any)(ajv);
ajv.addSchema({ $id: 'openapi', components: spec.components }, 'openapi');

const cache = new Map<string, any>();
function validator(ref: string) {
  let v = cache.get(ref);
  if (!v) {
    v = ajv.compile({ $ref: `openapi${ref}` });
    cache.set(ref, v);
  }
  return v;
}

/** Ubah `$ref` lokal menjadi rujukan ke skema 'openapi'. */
function ubahRef(s: any): any {
  if (Array.isArray(s)) return s.map(ubahRef);
  if (s && typeof s === 'object') {
    const o: Obj = {};
    for (const [k, v] of Object.entries(s)) o[k] = k === '$ref' && typeof v === 'string' ? `openapi${v}` : ubahRef(v);
    return o;
  }
  return s;
}

function cekSkema(schema: any, data: unknown, label: string): string[] {
  if (!schema) return [];
  if (schema.$ref) {
    const v = validator(schema.$ref);
    return v(data) ? [] : [`${label}: ${ajv.errorsText(v.errors)}`];
  }
  const kunci = JSON.stringify(schema);
  let v = cache.get(kunci);
  if (!v) {
    v = ajv.compile(ubahRef(schema));
    cache.set(kunci, v);
  }
  return v(data) ? [] : [`${label}: ${ajv.errorsText(v.errors)}`];
}

function resolve(x: any): any {
  if (x?.$ref) {
    const parts = x.$ref.replace(/^#\//, '').split('/');
    let o: any = spec;
    for (const p of parts) o = o[p];
    return o;
  }
  return x;
}

/** Cari operasi openapi untuk path nyata (mis. /me/orders/12 → /me/orders/{id}). */
export function cariOperasi(method: string, path: string): { template: string; op: Obj } | null {
  for (const [template, item] of Object.entries<Obj>(spec.paths)) {
    const re = new RegExp(`^${template.replace(/\{[^}]+\}/g, '[^/]+').replace(/\./g, '\\.')}$`);
    if (re.test(path) && item[method.toLowerCase()]) return { template, op: item[method.toLowerCase()] };
  }
  return null;
}

/** Periksa satu pasangan request/jawaban; kembalikan daftar pelanggaran (kosong = sesuai kontrak). */
export function periksa(method: string, path: string, reqBody: unknown, status: number, resBody: unknown): string[] {
  const o = cariOperasi(method, path);
  if (!o) return [`${method} ${path}: tidak ada di openapi.yaml`];
  const salah: string[] = [];
  const rb = o.op.requestBody;
  if (rb) {
    const sk = rb.content?.['application/json']?.schema;
    if (reqBody === undefined) {
      if (rb.required) salah.push(`${method} ${o.template}: body wajib`);
    } else if (status !== 422) {
      // 422 = isian sengaja tidak sah (menguji validasi server); selain itu request wajib sesuai skema.
      salah.push(...cekSkema(sk, reqBody, `${method} ${o.template} request`));
    }
  } else if (reqBody !== undefined && method !== 'GET') {
    salah.push(`${method} ${o.template}: kirim body padahal kontrak tanpa body`);
  }
  const res = resolve(o.op.responses?.[String(status)]);
  if (!res) {
    salah.push(`${method} ${o.template}: status ${status} tidak ada di kontrak`);
    return salah;
  }
  const sk = res.content?.['application/json']?.schema;
  if (sk) salah.push(...cekSkema(sk, resBody, `${method} ${o.template} ${status}`));
  else if (resBody !== undefined && resBody !== null)
    salah.push(`${method} ${o.template} ${status}: kontrak tanpa body`);
  return salah;
}

/** Validasi data terhadap komponen skema, mis. skema('Store', data). */
export function skema(nama: string, data: unknown): string[] {
  return cekSkema({ $ref: `#/components/schemas/${nama}` }, data, nama);
}
