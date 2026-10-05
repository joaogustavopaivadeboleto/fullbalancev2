import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import App from "../App";
import { supabaseConfigured } from "../integrations/supabase/client";

describe("configuração segura do FullBalance V2", () => {
  it("não conecta ao banco antigo quando faltam variáveis de ambiente", () => {
    expect(supabaseConfigured).toBe(false);
    render(<App />);
    expect(screen.getByText(/Configuração do banco de dados pendente/)).toBeInTheDocument();
  });
});
