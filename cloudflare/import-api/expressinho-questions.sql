-- Perguntas de visitantes para o ciclo de aprendizado do Expressinho.
-- Só a pergunta é guardada: nenhum nome, e-mail, telefone ou outro dado pessoal.
CREATE TABLE IF NOT EXISTS expressinho_questions (
  id TEXT PRIMARY KEY,
  question TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','draft','approved')),
  draft_answer TEXT DEFAULT '',
  approved_answer TEXT DEFAULT '',
  product_id TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_expressinho_questions_status ON expressinho_questions(status, created_at);
