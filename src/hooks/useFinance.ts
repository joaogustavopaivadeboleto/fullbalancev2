import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";

export interface DBAccount {
  id: string; user_id: string; name: string; type: string; balance: number; description: string; color: string;
}
export interface DBCategory {
  id: string; user_id: string; name: string; type: "income" | "expense"; color: string; icon: string;
}
export interface DBTransaction {
  id: string; user_id: string; account_id: string | null; category_id: string | null;
  date: string; description: string; amount: number; type: "income" | "expense" | "transfer"; status: string;
  recurring_id?: string | null; occurrence_index?: number | null;
}
export interface DBGoal {
  id: string; user_id: string; name: string; target: number; current: number; deadline: string | null; category: string;
}

export const useAccounts = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["accounts", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("accounts").select("*").order("created_at");
      if (error) throw error;
      return (data || []).map((a) => ({ ...a, balance: Number(a.balance) })) as DBAccount[];
    },
  });
};

export const useCategories = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["categories", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("*").order("name");
      if (error) throw error;
      return (data || []) as DBCategory[];
    },
  });
};

export const useTransactions = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["transactions", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("transactions").select("*").order("date", { ascending: false }).limit(500);
      if (error) throw error;
      return (data || []).map((t) => ({ ...t, amount: Number(t.amount) })) as DBTransaction[];
    },
  });
};

export const useGoals = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["goals", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("goals").select("*").order("created_at");
      if (error) throw error;
      return (data || []).map((g) => ({ ...g, target: Number(g.target), current: Number(g.current) })) as DBGoal[];
    },
  });
};

export const useRecurring = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["recurring_transactions", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("recurring_transactions" as any).select("*").order("created_at");
      if (error) throw error;
      return (data || []).map((r: any) => ({ ...r, amount: Number(r.amount) }));
    },
  });
};

export const useMutate = (table: "accounts" | "categories" | "transactions" | "goals" | "recurring_transactions") => {
  const qc = useQueryClient();
  const { user } = useAuth();
  const invalidate = () => qc.invalidateQueries({ queryKey: [table, user?.id] });

  const upsert = useMutation({
    mutationFn: async (row: any) => {
      if (row.id) {
        const { id, ...rest } = row;
        const { error } = await (supabase.from(table as any) as any).update(rest).eq("id", id);
        if (error) throw error;
      } else {
        const { error } = await (supabase.from(table as any) as any).insert({ ...row, user_id: user!.id });
        if (error) throw error;
      }
    },
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase.from(table as any) as any).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: invalidate,
  });

  return { upsert, remove };
};

export const formatBRL = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const computeAccountBalance = (account: Pick<DBAccount, "id" | "balance">, txs: DBTransaction[]) => {
  const delta = txs.reduce((s, t) => {
    if (t.account_id !== account.id) return s;
    if (t.status !== "completed") return s;
    if (t.type === "income") return s + Number(t.amount);
    if (t.type === "expense") return s - Number(t.amount);
    return s;
  }, 0);
  return Number(account.balance) + delta;
};

export const useProfile = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["profile", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("*").eq("user_id", user!.id).maybeSingle();
      if (error) throw error;
      return data as { display_name: string | null; avatar_url: string | null } | null;
    },
  });
};
