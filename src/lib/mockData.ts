export type TxType = "income" | "expense" | "transfer";

export interface Transaction {
  id: string;
  date: string; // ISO
  description: string;
  category: string;
  account: string;
  amount: number; // positive number
  type: TxType;
  status: "completed" | "pending" | "scheduled";
}

export interface Account {
  id: string;
  name: string;
  type: "checking" | "savings" | "credit" | "investment" | "cash";
  balance: number;
  description: string;
  color: string; // tailwind gradient classes
}

export interface Category {
  id: string;
  name: string;
  type: "income" | "expense";
  color: string; // hsl string
  icon: string; // emoji
}

export interface Goal {
  id: string;
  name: string;
  target: number;
  current: number;
  deadline: string;
  category: string;
}

export interface Budget {
  id: string;
  category: string;
  limit: number;
  spent: number;
}

export const accounts: Account[] = [
  { id: "a1", name: "Conta Corrente", type: "checking", balance: 12480.55, description: "Movimentações do dia a dia", color: "from-violet-500 to-fuchsia-500" },
  { id: "a2", name: "Poupança", type: "savings", balance: 24890.0, description: "Reserva de longo prazo", color: "from-orange-500 to-amber-500" },
  { id: "a3", name: "Cartão de Crédito", type: "credit", balance: -3420.18, description: "Fatura aberta", color: "from-zinc-700 to-zinc-900" },
  { id: "a4", name: "Investimentos", type: "investment", balance: 58210.4, description: "Carteira diversificada", color: "from-emerald-500 to-teal-500" },
  { id: "a5", name: "Carteira", type: "cash", balance: 320.0, description: "Dinheiro em espécie", color: "from-lime-500 to-green-500" },
];

export const categoriesList: Category[] = [
  { id: "c1", name: "Alimentação", type: "expense", color: "hsl(200 90% 60%)", icon: "🍔" },
  { id: "c2", name: "Mercado", type: "expense", color: "hsl(170 80% 55%)", icon: "🛒" },
  { id: "c3", name: "Transporte", type: "expense", color: "hsl(38 95% 60%)", icon: "🚗" },
  { id: "c4", name: "Moradia", type: "expense", color: "hsl(152 84% 52%)", icon: "🏠" },
  { id: "c5", name: "Lazer", type: "expense", color: "hsl(280 80% 65%)", icon: "🎬" },
  { id: "c6", name: "Saúde", type: "expense", color: "hsl(0 75% 60%)", icon: "💊" },
  { id: "c7", name: "Educação", type: "expense", color: "hsl(220 80% 65%)", icon: "📚" },
  { id: "c8", name: "Assinaturas", type: "expense", color: "hsl(310 70% 60%)", icon: "📱" },
  { id: "c9", name: "Restaurante", type: "expense", color: "hsl(20 85% 60%)", icon: "🍽️" },
  { id: "c10", name: "Salário", type: "income", color: "hsl(152 84% 52%)", icon: "💼" },
  { id: "c11", name: "Freelance", type: "income", color: "hsl(170 80% 55%)", icon: "💻" },
  { id: "c12", name: "Investimentos", type: "income", color: "hsl(48 95% 60%)", icon: "📈" },
];

const categories = [
  "Alimentação", "Transporte", "Moradia", "Lazer", "Saúde",
  "Educação", "Salário", "Freelance", "Investimentos", "Assinaturas", "Mercado", "Restaurante",
];

const descriptionsByCat: Record<string, string[]> = {
  Alimentação: ["iFood", "Padaria do Zé", "Hortifruti"],
  Mercado: ["Carrefour", "Pão de Açúcar", "Sam's Club"],
  Transporte: ["Uber", "99 Pop", "Posto Shell"],
  Moradia: ["Aluguel", "Condomínio", "Energia Elektro"],
  Lazer: ["Cinemark", "Spotify Family", "Steam"],
  Saúde: ["Drogasil", "Plano Amil", "Academia Smart Fit"],
  Educação: ["Alura", "Curso Inglês", "Livraria Cultura"],
  Salário: ["Salário Mensal"],
  Freelance: ["Projeto Cliente", "Consultoria"],
  Investimentos: ["Aporte Tesouro", "Dividendos"],
  Assinaturas: ["Netflix", "Notion", "iCloud"],
  Restaurante: ["Outback", "Sushi Yassu", "Madero"],
};

function rand(seed: number) {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

export const transactions: Transaction[] = Array.from({ length: 48 }).map((_, i) => {
  const cat = categories[Math.floor(rand(i + 1) * categories.length)];
  const isIncome = ["Salário", "Freelance", "Investimentos"].includes(cat);
  const acc = accounts[Math.floor(rand(i + 11) * accounts.length)];
  const desc = descriptionsByCat[cat]?.[Math.floor(rand(i + 7) * 3)] ?? cat;
  const day = 1 + Math.floor(rand(i + 3) * 26);
  const month = 9 + Math.floor(rand(i + 5) * 3); // out/nov/dez 2026
  const date = new Date(2026, month, day).toISOString();
  const amount = isIncome
    ? 1500 + Math.floor(rand(i + 9) * 8500)
    : 12 + Math.floor(rand(i + 13) * 780);
  return {
    id: `t${i}`,
    date,
    description: desc,
    category: cat,
    account: acc.name,
    amount,
    type: isIncome ? "income" : "expense",
    status: rand(i + 21) > 0.85 ? "pending" : "completed",
  };
});

export const goals: Goal[] = [
  { id: "g1", name: "Viagem Japão 🗾", target: 18000, current: 11200, deadline: "2027-03-01", category: "Lazer" },
  { id: "g2", name: "Reserva de Emergência", target: 30000, current: 24890, deadline: "2026-12-31", category: "Segurança" },
  { id: "g3", name: "MacBook Pro M5", target: 22000, current: 6400, deadline: "2026-09-01", category: "Tecnologia" },
  { id: "g4", name: "Entrada Apartamento", target: 90000, current: 32000, deadline: "2028-01-01", category: "Moradia" },
];

export const budgets: Budget[] = [
  { id: "b1", category: "Alimentação", limit: 1200, spent: 980 },
  { id: "b2", category: "Transporte", limit: 600, spent: 410 },
  { id: "b3", category: "Lazer", limit: 500, spent: 612 },
  { id: "b4", category: "Mercado", limit: 1500, spent: 1180 },
  { id: "b5", category: "Assinaturas", limit: 250, spent: 218 },
  { id: "b6", category: "Saúde", limit: 800, spent: 340 },
];

export const monthlySeries = [
  { month: "Mai", entradas: 8200, saidas: 5400 },
  { month: "Jun", entradas: 9100, saidas: 6100 },
  { month: "Jul", entradas: 8700, saidas: 5800 },
  { month: "Ago", entradas: 10200, saidas: 6900 },
  { month: "Set", entradas: 9600, saidas: 7200 },
  { month: "Out", entradas: 11800, saidas: 7400 },
  { month: "Nov", entradas: 10400, saidas: 6800 },
  { month: "Dez", entradas: 12600, saidas: 8900 },
];

export const categoryBreakdown = [
  { name: "Moradia", value: 2400, color: "hsl(152 84% 52%)" },
  { name: "Mercado", value: 1180, color: "hsl(170 80% 55%)" },
  { name: "Alimentação", value: 980, color: "hsl(200 90% 60%)" },
  { name: "Transporte", value: 410, color: "hsl(38 95% 60%)" },
  { name: "Lazer", value: 612, color: "hsl(280 80% 65%)" },
  { name: "Outros", value: 720, color: "hsl(217 12% 50%)" },
];

export const totals = {
  saldoAtual: accounts.reduce((s, a) => s + a.balance, 0),
  entradas: transactions.filter(t => t.type === "income").reduce((s, t) => s + t.amount, 0),
  saidas: transactions.filter(t => t.type === "expense").reduce((s, t) => s + t.amount, 0),
  count: transactions.length,
};

export const formatBRL = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
