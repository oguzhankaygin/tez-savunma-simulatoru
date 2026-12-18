import test from 'node:test';
import assert from 'node:assert/strict';
import { kayitTuruSec, mikrofonHatasi, sureBicimle, turkceSesSec } from '../docs/lib/ses.js';

test('Türkçe ses seçimi yerel sesi önceler', () => {
  const sesler = [{ lang: 'en-US', localService: true }, { lang: 'tr-TR', localService: false, ad: 'bulut' }, { lang: 'tr_TR', localService: true, ad: 'yerel' }];
  assert.equal(turkceSesSec(sesler).ad, 'yerel');
  assert.equal(turkceSesSec([{ lang: 'tr-TR', ad: 'tek' }]).ad, 'tek');
  assert.equal(turkceSesSec([{ lang: 'en-GB' }, { lang: 'tre' }]), null);
  assert.equal(turkceSesSec(), null);
});

test('kayıt biçimi desteklenen ilk türdür, hata veren denetim atlanır', () => {
  assert.equal(kayitTuruSec(t => t === 'audio/mp4'), 'audio/mp4');
  assert.equal(kayitTuruSec(t => t.startsWith('audio/webm')), 'audio/webm;codecs=opus');
  assert.equal(kayitTuruSec(() => { throw new Error('x'); }), '');
  assert.equal(kayitTuruSec(), '');
});

test('süre dakika:saniye biçimindedir', () => {
  assert.equal(sureBicimle(0), '0:00');
  assert.equal(sureBicimle(65_400), '1:05');
  assert.equal(sureBicimle(300_000), '5:00');
  assert.equal(sureBicimle(-5), '0:00');
  assert.equal(sureBicimle(NaN), '0:00');
});

test('mikrofon hataları Türkçe açıklanır', () => {
  assert.match(mikrofonHatasi({ name: 'NotAllowedError' }), /izni verilmedi/);
  assert.match(mikrofonHatasi({ name: 'NotFoundError' }), /bulunamadı/);
  assert.match(mikrofonHatasi({ name: 'NotReadableError' }), /başka bir uygulama/);
  assert.match(mikrofonHatasi(undefined), /başlatılamadı/);
});
