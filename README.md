# FullBalance V2

Cópia independente do FullBalance, com frontend React/Vite, Supabase (PostgreSQL + Auth + RLS) e hospedagem Vercel. O repositório V2 começa com histórico Git novo: **não herda o `.env` nem as credenciais do projeto anterior**.

## Estado e isolamento

- O V2 usa o projeto **Supabase `ktcyyxzgfzcocellrhig`** (São Paulo), separado do projeto Lovable. Nunca use a chave `service_role` no frontend nem no Vercel como variável `VITE_*`.
- Sem `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`, a página exibe **Configuração do banco de dados pendente** e não se conecta ao projeto antigo.
- `supabase/migrations/` contém o esquema com RLS e a migração de endurecimento, que impede vínculos de contas, categorias ou recorrências entre usuários distintos.
- O login por email/senha funciona quando o novo Supabase estiver configurado; o login Google fica oculto até o provedor OAuth ser configurado explicitamente.
- Não existe migração automática de usuários, senhas ou transações do projeto anterior. O banco novo começa vazio. **Faça backup antes de migrar dados reais** e planeje a migração de `auth.users` separadamente; copiar apenas linhas das tabelas públicas quebra os IDs de usuários.

## Banco criado e ligado

O banco separado está ativo com cinco migrations aplicadas e política RLS nas seis tabelas. O histórico local em `supabase/migrations/` foi alinhado às versões registradas no banco. Para futuras migrations, instale a [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started), faça `supabase login` e, neste diretório, execute:

   ```bash
   supabase link --project-ref ktcyyxzgfzcocellrhig
   supabase db push
   ```

No [Supabase Auth → URL Configuration](https://supabase.com/dashboard/project/ktcyyxzgfzcocellrhig/auth/url-configuration), Site URL e Redirect URLs estão configurados para `https://fullbalancev2.vercel.app`. Isso permite confirmar contas e redirecionar para o site correto. Mantenha confirmação de email e proteção contra abuso/rate limit ativadas. Quando conectar um domínio próprio, substitua Site URL e inclua o novo domínio HTTPS nos redirects. Para Google, configure credenciais próprias em **Authentication → Providers → Google**, adicione o callback informado pelo Supabase ao Google Cloud e só então ative `VITE_ENABLE_GOOGLE_OAUTH=true` no Vercel.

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

1. O repositório `joaogustavopaivadeboleto/fullbalancev2` já está conectado ao projeto Vercel **fullbalancev2**. A configuração `vercel.json` define build, saída `dist`, roteamento SPA e cabeçalhos de segurança.
2. As variáveis públicas do projeto Supabase novo já foram cadastradas no Vercel para Production e Preview:

   ```text
   VITE_SUPABASE_URL=https://ktcyyxzgfzcocellrhig.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=<chave publica do projeto novo>
   ```

3. Após alterar variáveis de ambiente, faça um novo deploy. Verifique `/auth` e o refresh em `/transacoes` (deve voltar à autenticação sem erro 404). Teste cadastro com email de teste, login, isolamento entre dois usuários e inserção/consulta de transações.

O Vercel mantém **Vercel Authentication** ativado nos endereços `vercel.app` deste projeto: visitantes sem permissão no time verão uma etapa adicional de acesso antes do login do app. A configuração padrão exclui domínios personalizados dessa proteção; ao vincular seu domínio, o login Supabase e as políticas RLS continuam obrigatórios. Não desative a proteção do Vercel sem decidir explicitamente que deseja tornar o endereço temporário público.
4. Adicione o domínio em **Vercel → Settings → Domains** e crie no seu DNS os registros indicados pelo Vercel. Só após o HTTPS funcionar, atualize os URLs permitidos em Supabase Auth.

O `robots.txt` e o `noindex` evitam indexação do painel financeiro; **não substituem autenticação nem RLS**. Os tokens do Supabase ficam no armazenamento local do navegador: proteja o dispositivo, evite extensões não confiáveis e mantenha uma CSP rigorosa. Para cookies HttpOnly seria necessário redesenhar a aplicação com backend/BFF próprio.
