
CREATE OR REPLACE FUNCTION public.seed_default_categories()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.categories (user_id, name, type, color, icon) VALUES
    (NEW.id, 'Alimentação', 'expense', 'hsl(200 90% 60%)', '🍔'),
    (NEW.id, 'Mercado', 'expense', 'hsl(170 80% 55%)', '🛒'),
    (NEW.id, 'Transporte', 'expense', 'hsl(38 95% 60%)', '🚗'),
    (NEW.id, 'Moradia', 'expense', 'hsl(152 84% 52%)', '🏠'),
    (NEW.id, 'Lazer', 'expense', 'hsl(280 80% 65%)', '🎬'),
    (NEW.id, 'Saúde', 'expense', 'hsl(0 75% 60%)', '💊'),
    (NEW.id, 'Assinaturas', 'expense', 'hsl(310 70% 60%)', '📱'),
    (NEW.id, 'Salário', 'income', 'hsl(152 84% 52%)', '💼'),
    (NEW.id, 'Freelance', 'income', 'hsl(170 80% 55%)', '💻'),
    (NEW.id, 'Investimentos', 'income', 'hsl(48 95% 60%)', '📈');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

REVOKE EXECUTE ON FUNCTION public.seed_default_categories() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER on_auth_user_created_seed_cats
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.seed_default_categories();
