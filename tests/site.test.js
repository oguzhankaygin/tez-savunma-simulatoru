import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const root = new URL('../docs/', import.meta.url);
const worker = readFileSync(new URL('sw.js', root), 'utf8');

test('önbellek listesindeki her dosya ve sayfanın yerel bağımlılıkları mevcut', async () => {
  let sites;
  let cacheName;
  const callbacks = {};
  runInNewContext(worker, {
    self: { addEventListener: (name, callback) => { callbacks[name] = callback; } },
    caches: { open: async name => {
      cacheName = name;
      return { addAll: files => { sites = [...files]; } };
    } }
  });
  let ready;
  callbacks.install({ waitUntil: promise => { ready = promise; } });
  await ready;
  assert.equal(cacheName, 'tez-savunma-simulatoru-v10');
  assert.ok(!sites.some(path => path.includes("/vendor/")));
  for (const path of sites) assert.ok(existsSync(new URL(path, root)), path);
  for (const path of sites.filter(path => /(?:\.js|\.html)$/.test(path))) {
    const file = new URL(path, root);
    const text = readFileSync(file, 'utf8');
    for (const [, link] of text.matchAll(/(?:from |src=|href=)['"](\.\/[^'"]+)['"]/g)) {
      const dependency = new URL(link, file);
      assert.ok(sites.some(entry => new URL(entry, root).href === dependency.href), dependency.href);
    }
  }
});

test('service worker ağ önceliği, offline ignoreSearch ve eski önbellek temizliği', async () => {
  const callbacks = {};
  const calls = [];
  const response = { ok: true, status: 200, headers: new Headers(), clone: () => 'kopya' };
  const cache = {
    put: async (request, result) => { calls.push(['put', request.url, result]); },
    match: async (request, options) => { calls.push(['match', request.url, options.ignoreSearch]); return 'önbellek'; }
  };
  let online = true;
  runInNewContext(worker, {
    URL, Response,
    self: {
      addEventListener: (name, callback) => { callbacks[name] = callback; },
      location: { origin: 'https://ornek.test' },
      clients: { claim: () => calls.push(['claim']) }
    },
    caches: {
      open: async () => cache,
      keys: async () => ['tez-savunma-simulatoru-v0', 'tez-savunma-simulatoru-v3', 'tez-savunma-simulatoru-v6', 'tez-savunma-simulatoru-v10', 'baska'],
      delete: async name => { calls.push(['delete', name]); }
    },
    fetch: async request => {
      calls.push(['network', request.url]);
      if (!online) throw new Error('çevrimdışı');
      return response;
    }
  });
  const url = 'https://ornek.test/arac/?a=1';
  const request = (method, address) => {
    let result;
    callbacks.fetch({ request: { method, url: address }, respondWith: promise => { result = promise; } });
    return result;
  };
  assert.equal(request('POST', url), undefined);
  assert.equal(request('GET', 'https://baska.test/'), undefined);
  assert.equal(await request('GET', url), response);
  const vendor = 'https://ornek.test/arac/lib/vendor/pdf.min.mjs';
  response.headers.set('content-type', 'text/html; charset=utf-8');
  await request('GET', vendor);
  response.headers.set('content-type', 'text/javascript');
  await request('GET', vendor);
  online = false;
  assert.equal(await request('GET', url), 'önbellek');
  let ready;
  callbacks.activate({ waitUntil: promise => { ready = promise; } });
  await ready;
  assert.deepEqual(calls, [
    ['network', url], ['put', url, 'kopya'],
    ['network', vendor], ['network', vendor], ['put', vendor, 'kopya'], ['network', url], ['match', url, true],
    ['delete', 'tez-savunma-simulatoru-v0'], ['delete', 'tez-savunma-simulatoru-v3'], ['delete', 'tez-savunma-simulatoru-v6'], ['claim']
  ]);
});
