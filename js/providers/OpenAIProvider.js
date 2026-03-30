import { BaseAIProvider } from './BaseAIProvider.js';

/**
 * ⚠️ AVISO: Este provedor está DEPRECADO e é INSEGURO!
 * 
 * OpenAIProvider envia chaves de API diretamente do cliente (navegador),
 * o que expõe suas credenciais ao:
 * - Ferramentas de Desenvolvedor (F12)
 * - Requisições HTTP visíveis
 * - Qualquer pessoa com acesso ao código
 * 
 * USE APENAS para testes locais!
 * 
 * ✅ ALTERNATIVA SEGURA:
 * Configure 'secure-backend' em js/config.js
 * Este provedor se conecta a um servidor Node.js que protege as chaves.
 */
export class OpenAIProvider extends BaseAIProvider {
  constructor({ apiKey, model = 'gpt-4o', maxTokens = 1000 }) {
    super();
    
    // Aviso no console
    console.warn(
      '⚠️ AVISO DE SEGURANÇA: Você está usando OpenAIProvider!\n' +
      'Este provedor é INSEGURO - suas chaves de API são enviadas do navegador.\n' +
      'Use "secure-backend" em js/config.js para proteção.\n' +
      'Leia SEGURANÇA.md para mais detalhes.'
    );
    
    this.apiKey = apiKey;
    this.model = model;
    this.maxTokens = maxTokens;
    this.apiUrl = 'https://api.openai.com/v1/chat/completions';
  }

  async sendMessage(messages, systemPrompt) {
    // OpenAI recebe o system prompt como primeira mensagem
    const formattedMessages = [
      { role: 'system', content: systemPrompt },
      ...messages,
    ];

    const response = await fetch(this.apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        max_tokens: this.maxTokens,
        messages: formattedMessages,
      }),
    });

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content || '';
  }
}
