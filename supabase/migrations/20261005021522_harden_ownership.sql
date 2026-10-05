-- Executar depois das migrations originais. A migração é não destrutiva;
-- falha se já existirem referências cruzadas, para revisão manual dos dados.

-- Os pares (user_id, id) permitem FKs que verificam o MESMO usuário.
ALTER TABLE public.accounts ADD CONSTRAINT accounts_user_id_id_key UNIQUE (user_id, id);
ALTER TABLE public.categories ADD CONSTRAINT categories_user_id_id_key UNIQUE (user_id, id);
ALTER TABLE public.recurring_transactions
  ADD CONSTRAINT recurring_transactions_user_id_id_key UNIQUE (user_id, id);

ALTER TABLE public.recurring_transactions
  ADD CONSTRAINT recurring_user_fk FOREIGN KEY (user_id)
    REFERENCES auth.users(id) ON DELETE CASCADE,
  ADD CONSTRAINT recurring_account_owner_fk FOREIGN KEY (user_id, account_id)
    REFERENCES public.accounts(user_id, id) ON DELETE SET NULL (account_id),
  ADD CONSTRAINT recurring_category_owner_fk FOREIGN KEY (user_id, category_id)
    REFERENCES public.categories(user_id, id) ON DELETE SET NULL (category_id),
  ADD CONSTRAINT recurring_type_check CHECK (type IN ('income', 'expense')),
  ADD CONSTRAINT recurring_frequency_check CHECK (frequency IN ('daily', 'weekly', 'monthly', 'yearly')),
  ADD CONSTRAINT recurring_interval_check CHECK ("interval" > 0),
  ADD CONSTRAINT recurring_end_mode_check CHECK (end_mode IN ('never', 'count', 'until')),
  ADD CONSTRAINT recurring_status_check CHECK (status IN ('active', 'paused', 'ended')),
  ADD CONSTRAINT recurring_occurrences_check CHECK (occurrences_count IS NULL OR occurrences_count > 0);

ALTER TABLE public.transactions
  ADD CONSTRAINT transactions_account_owner_fk FOREIGN KEY (user_id, account_id)
    REFERENCES public.accounts(user_id, id) ON DELETE SET NULL (account_id),
  ADD CONSTRAINT transactions_category_owner_fk FOREIGN KEY (user_id, category_id)
    REFERENCES public.categories(user_id, id) ON DELETE SET NULL (category_id),
  ADD CONSTRAINT transactions_recurring_owner_fk FOREIGN KEY (user_id, recurring_id)
    REFERENCES public.recurring_transactions(user_id, id) ON DELETE CASCADE;

-- Funções de gatilho não devem resolver objetos usando um schema mutável.
ALTER FUNCTION public.handle_new_user() SET search_path = '';
ALTER FUNCTION public.seed_default_categories() SET search_path = '';
ALTER FUNCTION public.update_updated_at_column() SET search_path = '';
