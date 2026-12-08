import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const [index, app, config, expressinho, descriptions] = await Promise.all([
  readFile(new URL('../index.html', import.meta.url), 'utf8'),
  readFile(new URL('../app.js', import.meta.url), 'utf8'),
  readFile(new URL('../config.js', import.meta.url), 'utf8'),
  readFile(new URL('../expressinho.js', import.meta.url), 'utf8'),
  readFile(new URL('../product-descriptions.js', import.meta.url), 'utf8')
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

test('Expressinho repassa a foto do produto para a conversa', () => {
  assert.match(app, /cover: product\.cover \|\| ''/);
  assert.match(expressinho, /expressinho-photos/);
  assert.match(expressinho, /addPhotos\(bubble, answer\.photos\)/);
  assert.match(expressinho, /Imagem não disponível/);
});

test('Expressinho prioriza promoções, entende ocasião e registra dúvidas sem resposta', () => {
  assert.match(expressinho, /Number\(Boolean\(b\.promotion\)\)/);
  assert.match(expressinho, /presepio/);
  assert.match(expressinho, /expressinho-duvidas-sem-resposta-v1/);
  assert.match(index, /id="expressinhoUnansweredToggle"/);
  assert.match(index, /id="expressinhoUnanswered"/);
  assert.match(index, /id="expressinhoUnansweredList"/);
  assert.match(index, /id="expressinhoUnansweredCount"/);
  assert.match(index, /id="expressinhoUnansweredCopy"/);
  assert.match(index, /id="expressinhoUnansweredClear"/);
});

test('Expressinho envia dúvidas sem resposta ao servidor, sem travar a resposta', () => {
  assert.match(expressinho, /fetch\('\/import-api\/api\/expressinho\/questions', \{/);
  assert.match(expressinho, /method: 'POST'/);
  assert.match(expressinho, /body: JSON\.stringify\(\{ question \}\)/);
  assert.doesNotMatch(expressinho, /expressinho\/questions[\s\S]{0,300}history/);
  assert.match(expressinho, /const reportedUnanswered = new Set\(\)/);
  assert.match(expressinho, /reportedUnanswered\.has\(key\)/);
  assert.match(expressinho, /question\.length < 3 \|\| question\.length > 600/);
  assert.match(expressinho, /\.catch\(\(\) => \{[^}]*\}\)/);
  assert.match(expressinho, /function recordUnanswered\(message\)[\s\S]{0,1500}reportUnansweredToServer\(message\)/);
});

test('Expressinho usa respostas aprovadas antes do endpoint remoto e do fallback', () => {
  assert.match(expressinho, /const APPROVED_ANSWERS_URL = '\/import-api\/api\/expressinho\/answers'/);
  assert.match(expressinho, /approvedAnswersCache/);
  assert.match(expressinho, /approvedAnswersPromise/);
  assert.match(expressinho, /\.catch\(\(\) => \{ approvedAnswersCache = \[\]; return approvedAnswersCache; \}\)/);
  assert.match(expressinho, /normalizedKey\(item\.question\) === normalizedKey\(message\)/);
  assert.match(expressinho, /covers\(questionTerms, messageTerms\) \|\| covers\(messageTerms, questionTerms\)/);
  assert.match(expressinho, /Resposta conferida pela Express’Arte/);
  assert.ok(expressinho.indexOf('const answer = await shopAnswer(message);') < expressinho.indexOf('findApprovedAnswer(message, await loadApprovedAnswers())'),
    'as regras do catálogo respondem antes das respostas aprovadas');
  assert.ok(expressinho.indexOf('findApprovedAnswer(message, await loadApprovedAnswers())') < expressinho.indexOf('fetch(endpoint'),
    'a resposta aprovada deve ser procurada antes do endpoint remoto');
  assert.ok(expressinho.indexOf('findApprovedAnswer(message, await loadApprovedAnswers())') < expressinho.indexOf('return shopFallback(message)'),
    'a resposta aprovada deve ser procurada antes do fallback');
});

test('Expressinho explica o ciclo de aprendizado sem prometer aprendizado automático', () => {
  assert.doesNotMatch(expressinho, /ainda não salvo novas informações como memória permanente/);
  assert.match(expressinho, /anoto a sua pergunta para a loja revisar/);
  assert.match(expressinho, /cadastra a resposta aprovada/);
  assert.match(expressinho, /Nada vira resposta automática/);
});

test('fichas prioritárias usam só dados confirmados da API', () => {
  assert.match(descriptions, /imported-ea495197-b84d-41ba-9c12-928c8855ab0a/);
  assert.match(descriptions, /imported-ddded041-7194-4080-a067-efa2b5987434/);
  assert.match(descriptions, /imported-4745a291-6ab0-41cd-a02f-c4d943a8acec/);
  assert.match(descriptions, /imported-f16b33c8-ea91-4e9e-95c0-6a342000f5f0/);
  assert.match(descriptions, /imported-98a00c09-4c8a-4bf3-aca4-f69dd4d6bf9d/);
  assert.match(descriptions, /Figure do Grinch com 26 cm de altura/);
  assert.match(descriptions, /Figure do Jedi Mickey com 21 cm de altura/);
  assert.doesNotMatch(descriptions, /material|prazo|filamento/i);
  assert.match(index, /product-descriptions\.js/);
  assert.match(app, /EXPRESSARTE_DESCRIPTIONS/);
});
