import { BaseAIProvider } from './BaseAIProvider.js';

/**
 * ⚠️ AVISO: Este provedor está DEPRECADO e é INSEGURO!
 * 
 * AnthropicProvider envia chaves de API diretamente do cliente (navegador),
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
export class AnthropicProvider extends BaseAIProvider {
  constructor({ apiKey, model = 'claude-sonnet-4-20250514', maxTokens = 1000 }) {
    super();
    
    // Aviso no console
    console.warn(
      '⚠️ AVISO DE SEGURANÇA: Você está usando AnthropicProvider!\n' +
      'Este provedor é INSEGURO - suas chaves de API são enviadas do navegador.\n' +
      'Use "secure-backend" em js/config.js para proteção.\n' +
      'Leia SEGURANÇA.md para mais detalhes.'
    );
    
    this.apiKey = apiKey;
    this.model = model;
    this.maxTokens = maxTokens;
    this.apiUrl = 'https://api.anthropic.com/v1/messages';
  }

  async sendMessage(messages, systemPrompt) {
    const response = await fetch(this.apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({
        model: this.model,
        max_tokens: this.maxTokens,
        system: systemPrompt,
        messages,
      }),
    });

    if (!response.ok) {
      throw new Error(`Anthropic API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data.content?.map(b => b.text || '').join('') || '';
  }
}
