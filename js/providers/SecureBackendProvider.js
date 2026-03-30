import { BaseAIProvider } from './BaseAIProvider.js';

/**
 * SecureBackendProvider
 *
 * Comunica com o servidor backend que mantém as chaves de API.
 * As chaves NUNCA são enviadas ao navegador.
 */
export class SecureBackendProvider extends BaseAIProvider {
  constructor({ endpoint }) {
    super();
    this.endpoint = endpoint;
  }

  async sendMessage(messages, systemPrompt) {
    const url = `${this.endpoint}/api/chat`;

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages, systemPrompt }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        `Erro do servidor: ${response.status} — ${errorData.error ?? 'Erro desconhecido'}`
      );
    }

    const data = await response.json();
    return data.reply ?? '';
  }
}
