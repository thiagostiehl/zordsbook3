# Colocar o ZordsBook online (grátis)

Duas ferramentas gratuitas:

1. **Supabase** — banco + login (todos veem os mesmos posts)
2. **Netlify** — link público para mandar no grupo

Tempo estimado: **30–45 minutos** na primeira vez.

---

## Parte 1 — Supabase (nuvem)

### 1. Criar conta

1. Acesse [https://supabase.com](https://supabase.com)
2. Cadastre-se (pode usar GitHub ou e-mail)
3. **New project** → nome: `zordsbook` → senha do banco (anote) → região **South America (São Paulo)** se existir
4. Aguarde o projeto ficar verde (1–2 min)

### 2. Criar tabelas

1. Menu **SQL Editor** → **New query**
2. Abra o arquivo `supabase/schema.sql` deste projeto, copie **tudo**, cole no editor
3. **Run** — deve aparecer “Success”

### 3. Desativar confirmação de e-mail (recomendado para grupo de amigos)

1. **Authentication** → **Providers** → **Email**
2. Desligue **Confirm email** (ou “Enable email confirmations” = off)
3. Salve

Assim o amigo cadastra e já entra, sem esperar e-mail.

### 4. Copiar chaves para o site

1. **Settings** (engrenagem) → **API Keys**
2. Copie:
   - **Project URL** (em General ou Data API): `https://SEU-ID.supabase.co` → `SUPABASE_URL`
   - **Publishable key** (`sb_publishable_...`) → `SUPABASE_ANON_KEY`  
     (é a chave pública do site; **não** use Secret key)
3. Se aparecer **anon public** em vez de Publishable, use a **anon** — as duas servem no navegador.
4. Abra `js/config.js` no projeto e cole os valores:

```javascript
window.ZORDSBOOK_CONFIG = {
  SUPABASE_URL: "https://xxxxx.supabase.co",
  SUPABASE_ANON_KEY: "eyJhbGciOi...",
  GROUP_INVITE_CODE: "ZORDS2026",  // mude se quiser outro código
};
```

4. Salve o arquivo

### 5. Testar no PC

1. Abra `index.html` no navegador (duplo clique)
2. Crie uma conta com o código **ZORDS2026**
3. Poste algo no mural
4. Abra em outro navegador (ou celular) com **outro e-mail** — deve ver o mesmo post

---

## Parte 2 — Netlify (link público)

### Opção simples (sem Git)

1. Acesse [https://www.netlify.com](https://www.netlify.com) e crie conta grátis
2. Arraste a pasta **inteira** `facebook-antigo` para a área “drag and drop” do Netlify
3. Em ~1 min você ganha um link: `https://algo-aleatorio.netlify.app`
4. **Site configuration** → **Domain management** → pode renomear para algo como `zordsbook.netlify.app`

### Importante antes de publicar

- `js/config.js` **precisa** estar preenchido com URL e chave do Supabase
- O código do grupo (`GROUP_INVITE_CODE`) é o que você manda só para amigos

### Atualizar o site depois

Arraste a pasta de novo no Netlify (substitui o deploy) ou conecte GitHub se instalar Git depois.

---

## Mensagem para o grupo de amigos

```
Pessoal, nossa rede fechada: ZordsBook

Link: https://SEU-LINK.netlify.app
Código do grupo (só na hora do cadastro): ZORDS2026

1) Abra o link no celular ou PC
2) Criar conta → use seu e-mail real
3) Postem no mural!

Regras: sem dados sensíveis, respeito, só nosso grupo.
```

Troque o link e o código se você alterou no `config.js`.

---

## Limites do plano grátis

| Serviço | Grátis costuma bastar para |
|---------|----------------------------|
| Supabase | Dezenas de amigos, milhares de posts |
| Netlify | Tráfego moderado de um grupo |

Se passar do limite, o Supabase avisa — para amigos quase nunca acontece.

---

## Atualização v2 (comunidades, fotos, depoimentos)

1. No Supabase → **SQL Editor**, rode o arquivo **`supabase/migration-v2.sql`** (copie e cole tudo, como no schema).
2. Se der erro nos buckets: **Storage** → **New bucket** → crie `avatars` e `covers` (públicos).
3. Arraste a pasta de novo no Netlify.

Comunidades: **Ximbinhas**, **Soberanos**, **Marcianos** (abas na home). Depoimentos e fotos no perfil.

---

## Problemas comuns

| Problema | Solução |
|----------|---------|
| Tela “Configurar nuvem” | Preencher `js/config.js` |
| Cadastro não entra | Desativar confirmação de e-mail no Supabase |
| Código do grupo inválido | Mesmo texto que `GROUP_INVITE_CODE` no config |
| Mural vazio para todos | Rodar `schema.sql` de novo no SQL Editor |
| Erro ao curtir/comentar | Estar logado; conferir políticas RLS (schema.sql) |

---

## Segurança (grupo fechado)

- Não é app bancário; use e-mail e senha só para brincadeira entre amigos
- Quem tiver o **link + código** pode se cadastrar — mude o código se vazar
- A chave `anon` do Supabase pode ficar no site; as regras RLS no servidor protegem os dados
