import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const [index, app, config] = await Promise.all([
  readFile(new URL('../index.html', import.meta.url), 'utf8'),
  readFile(new URL('../app.js', import.meta.url), 'utf8'),
  readFile(new URL('../config.js', import.meta.url), 'utf8')
]);

test('busca normaliza acentos e usa sinônimos comerciais', () => {
  assert.match(app, /normalize\('NFD'\)/);
  assert.match(app, /\['porta terco', 'porta rosario/);
  assert.match(app, /\['fatima', 'nossa senhora fatima/);
  assert.match(app, /terms\.every\(term => text\.includes\(term\)\)/);
});

test('categorias sem produtos ficam ocultas', () => {
  assert.match(app, /function updateCategoryVisibility\(\)/);
  assert.match(app, /button\.hidden = !available\.has\(button\.dataset\.category\)/);
});

test('vitrine não usa selo selecionado nem textos de rascunho', () => {
  assert.doesNotMatch(app, /SELECIONADO/);
  assert.doesNotMatch(index, /CATÁLOGO EM DESENVOLVIMENTO|RASCUNHO|preço provisório|Total provisório/);
  assert.match(config, /draftMode: false/);
});

test('Aparecida usa o preço público atual no fallback', () => {
  assert.match(index, /R\$ 30,00/);
  assert.match(config, /religioso-001'.*price: 30\.00.*draft: false/);
});

test('produtos sem preço não entram no pedido a R$ 0,00', () => {
  assert.match(app, /disabled aria-disabled="true">Consulte o valor/);
  assert.match(app, /product\.priceLabel === 'consulte o valor'/);
  assert.doesNotMatch(index + config, /preço atual/);
});

test('catálogo mostra todos os produtos ao abrir, sem categoria ou busca', () => {
  assert.match(app, /catalog\.hidden = false;/);
  assert.match(app, /'Todos os produtos'/);
  assert.match(index, /Todos os produtos/);
});

test('mensagem do WhatsApp inclui preços, subtotal e dados do pedido', () => {
  assert.match(app, /Subtotal dos produtos:/);
  assert.match(app, /Bairro\/cidade:/);
  assert.match(app, /Retirada ou entrega:/);
  assert.match(app, /Forma de pagamento:/);
});

test('HTML não duplica o id inicio nem força Instagram em inglês', () => {
  assert.equal((index.match(/id="inicio"/g) || []).length, 1);
  assert.doesNotMatch(index + config, /hl=en/);
});

test('catálogo tem buscas populares e navegação inferior mobile', () => {
  assert.match(index, /data-search-chip="Fátima"/);
  assert.match(index, /class="mobile-bottom-nav"/);
  assert.match(index, /id="bottomOrderCount"/);
  assert.match(app, /data-search-chip/);
});
