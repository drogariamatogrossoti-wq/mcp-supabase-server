import express from "express";
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());

// ======================================
// 🔐 AUTENTICAÇÃO DO MCP VIA HEADER
// ======================================
function validateMCP(req, res, next) {
  const apiKey = req.headers["x-api-key"];
  if (!apiKey || apiKey !== process.env.MCP_SECRET) {
    return res.status(401).json({ error: "Acesso MCP não autorizado" });
  }
  next();
}

app.use(validateMCP);

// ======================================
// 🗄️ SUPABASE CLIENT
// ======================================
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

// ======================================
// 🔍 FUNÇÃO DE BUSCA
// ======================================
async function searchProducts(term) {
  const { data, error } = await supabase
    .from("Produtos")
    .select("*")
    .or(
      `title.ilike.%${term}%,description.ilike.%${term}%,brand.ilike.%${term}%,principio_ativo.ilike.%${term}%,principio_ativo_normalizado.ilike.%${term}%`
    )
    .limit(20);

  if (error) {
    console.error(error);
    return [];
  }

  return data || [];
}

// ======================================
// 🧰 JSON DE FERRAMENTAS MCP
// ======================================
const toolsInfo = {
  tools: [
    {
      name: "searchProduct",
      description:
        "Busca produtos da farmácia pelo nome, marca ou princípio ativo.",
      input_schema: {
        type: "object",
        properties: {
          query: { type: "string" }
        },
        required: ["query"]
      }
    }
  ]
};

// ======================================
// 🌐 ROTAS PRINCIPAIS PARA MCP
// ======================================

// ✔ MCP OFICIAL — SendPulse usa POST /
app.post("/", (req, res) => {
  return res.json(toolsInfo);
});

// ✔ GET / — suporte para testes no navegador e para compatibilidade do painel
app.get("/", (req, res) => {
  return res.json({
    status: "online",
    message: "MCP funcionando",
    tools: toolsInfo.tools.length
  });
});

// ✔ Rota alternativa MCP (algumas plataformas chamam /mcp)
app.post("/mcp", (req, res) => {
  return res.json(toolsInfo);
});

// ======================================
// 🔧 ROTA DA FERRAMENTa
// ======================================
app.post("/searchProduct", async (req, res) => {
  try {
    const { query } = req.body;
    if (!query) {
      return res.status(400).json({ error: "query é obrigatório" });
    }

    const results = await searchProducts(query);
    return res.json(results);
  } catch (err) {
    console.error("Erro no /searchProduct:", err);
    return res.status(500).json({ error: "Erro interno" });
  }
});

// ======================================
// 🚀 START
// ======================================
app.listen(process.env.PORT, () => {
  console.log(`MCP Online 🚀 Rodando na porta ${process.env.PORT}`);
});