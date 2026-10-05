# FullBalance V2

Cópia independente do FullBalance, com frontend React/Vite, Supabase (PostgreSQL + Auth + RLS) e hospedagem Vercel. O repositório V2 começa com histórico Git novo: **não herda o `.env` nem as credenciais do projeto anterior**.

## Estado e isolamento

- O V2 exige um projeto **Supabase novo**, separado do projeto Lovable. Nunca use a chave `service_role` no frontend nem no Vercel como variável `VITE_*`.
- Sem `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`, a página exibe **Configuração do banco de dados pendente** e não se conecta ao projeto antigo.
- `supabase/migrations/` contém o esquema com RLS e a migração de endurecimento, que impede vínculos de contas, categorias ou recorrências entre usuários distintos.
- O login por email/senha funciona quando o novo Supabase estiver configurado; o login Google fica oculto até o provedor OAuth ser configurado explicitamente.
- Não existe migração automática de usuários, senhas ou transações do projeto anterior. O banco novo começa vazio. **Faça backup antes de migrar dados reais** e planeje a migração de `auth.users` separadamente; copiar apenas linhas das tabelas públicas quebra os IDs de usuários.

## Criar e ligar o novo banco

1. Crie um projeto Supabase na sua própria organização, preferencialmente na região mais próxima dos usuários. Guarde a senha de banco no gerenciador de senhas.
2. Instale a [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started), faça `supabase login` e, neste diretório, execute:

   ```bash
   supabase link --project-ref NOVA_REF_DO_PROJETO
   supabase db push
   ```

3. Confirme no painel Supabase que as migrations foram aplicadas e revise as políticas RLS de `profiles`, `accounts`, `categories`, `transactions`, `goals` e `recurring_transactions`.
4. Em **Authentication → URL Configuration**, defina o URL principal do Vercel e os URLs de redirecionamento HTTPS permitidos. Mantenha confirmação de email e proteção contra abuso/rate limit ativadas. Para Google, configure credenciais próprias em **Authentication → Providers → Google**, adicione o callback informado pelo Supabase ao Google Cloud e só então ative `VITE_ENABLE_GOOGLE_OAUTH=true` no Vercel.

## Executar localmente

Use Node.js 22 e npm:

```bash
npm ci
cp .env.example .env.local
# Preencha em .env.local os dados PÚBLICOS do NOVO projeto Supabase.
npm run dev
npm run build
npm test
```

`.env.local` não deve ser versionado. Para rodar sem banco, deixe as variáveis vazias e valide a tela de configuração pendente.

## Publicar no Vercel

1. Importe `joaogustavopaivadeboleto/fullbalancev2` como projeto **Vite** no Vercel. A configuração `vercel.json` define build, saída `dist`, roteamento SPA e cabeçalhos de segurança.
2. Em **Settings → Environment Variables**, configure para Production (e, quando necessário, Preview):

   ```text
   VITE_SUPABASE_URL=https://NOVA_REF.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=<chave publica do projeto novo>
   ```

3. Faça um novo deploy **depois** de salvar as variáveis. Verifique `/auth` e o refresh em `/transacoes` (deve voltar à autenticação sem erro 404). Teste cadastro com email de teste, login, isolamento entre dois usuários e inserção/consulta de transações.
4. Adicione o domínio em **Vercel → Settings → Domains** e crie no seu DNS os registros indicados pelo Vercel. Só após o HTTPS funcionar, atualize os URLs permitidos em Supabase Auth.

O `robots.txt` e o `noindex` evitam indexação do painel financeiro; **não substituem autenticação nem RLS**. Os tokens do Supabase ficam no armazenamento local do navegador: proteja o dispositivo, evite extensões não confiáveis e mantenha uma CSP rigorosa. Para cookies HttpOnly seria necessário redesenhar a aplicação com backend/BFF próprio.
