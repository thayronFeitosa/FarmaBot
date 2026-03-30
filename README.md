![FarmaBot](img/imagem.png)

# FarmaBot

Chatbot farmacêutico focado em adesão ao tratamento. Auxilia pacientes a entender seus medicamentos, criar lembretes e manter a motivação durante o tratamento.

## O que faz

- Explica como tomar medicamentos de forma simples
- Orienta o que fazer quando uma dose é esquecida
- Sugere estratégias para criar lembretes eficientes
- Motiva o paciente a continuar o tratamento
- Alerta sobre situações de emergência (SAMU 192)

## Arquitetura

```
Frontend (HTML/JS) → Backend Node.js → API de IA
```

O frontend nunca expõe chaves de API — toda comunicação com os provedores de IA passa pelo servidor.

**Provedores suportados (por ordem de prioridade):**
1. Google Gemini (primário — gratuito)
2. Anthropic Claude (secundário)
3. OpenAI GPT (fallback)

O servidor usa cache local para evitar chamadas repetidas à API.

## Configuração

**1. Instale as dependências:**
```bash
npm install
```

**2. Crie o arquivo `.env` na raiz do projeto:**
```env
# Pelo menos uma chave é necessária
GEMINI_API_KEY=sua_chave_aqui
ANTHROPIC_API_KEY=sua_chave_aqui   # opcional
OPENAI_API_KEY=sua_chave_aqui      # opcional

PORT=3000
ALLOWED_ORIGIN=http://localhost:3000
```

**3. Inicie o servidor:**
```bash
npm start
```

**4. Acesse no navegador:**
```
http://localhost:3000
```

## Atalhos rápidos

A interface oferece chips de atalho para perguntas comuns:

| Chip | Pergunta enviada |
|------|-----------------|
| Meus remédios | Medicamentos de hoje |
| Esqueci a dose | O que fazer ao esquecer |
| Lembretes | Como criar lembretes eficientes |
| Efeitos colaterais | Quais os efeitos colaterais |
| Me motive! | Motivação para continuar o tratamento |
| Por que aderir? | Importância da adesão |
