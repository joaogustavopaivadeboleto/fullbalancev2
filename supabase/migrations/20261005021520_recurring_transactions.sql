
CREATE TABLE public.recurring_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  description text NOT NULL,
  amount numeric NOT NULL DEFAULT 0,
  type text NOT NULL,
  account_id uuid,
  category_id uuid,
  frequency text NOT NULL DEFAULT 'monthly',
  "interval" integer NOT NULL DEFAULT 1,
  start_date date NOT NULL DEFAULT (now()::date),
  end_mode text NOT NULL DEFAULT 'never',
  occurrences_count integer,
  end_date date,
  status text NOT NULL DEFAULT 'active',
  skipped_occurrences integer[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.recurring_transactions TO authenticated;
GRANT ALL ON public.recurring_transactions TO service_role;

ALTER TABLE public.recurring_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "recurring_all_own" ON public.recurring_transactions
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE INDEX idx_recurring_user_status ON public.recurring_transactions(user_id, status);

CREATE TRIGGER update_recurring_updated_at
  BEFORE UPDATE ON public.recurring_transactions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.transactions
  ADD COLUMN recurring_id uuid REFERENCES public.recurring_transactions(id) ON DELETE CASCADE,
  ADD COLUMN occurrence_index integer;

CREATE INDEX idx_transactions_recurring ON public.transactions(recurring_id, occurrence_index);
