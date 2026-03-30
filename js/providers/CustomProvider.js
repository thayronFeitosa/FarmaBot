import { BaseAIProvider } from './BaseAIProvider.js';

/**
 * Template para integrar seu próprio backend ou IA customizada.
 *
 * O endpoint deve aceitar POST com body:
 *   { messages: [...], systemPrompt: "..." }
 *
 * E retornar JSON com um dos campos:
 *   { reply: "..." }  ou  { message: "..." }  ou  { content: "..." }
 *
 * Adapte o método sendMessage() conforme o formato da sua API.
 */
export class CustomProvider extends BaseAIProvider {
  constructor({ endpoint }) {
    super();
    this.endpoint = endpoint;
  }

  async sendMessage(messages, systemPrompt) {
    const response = await fetch(this.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages, systemPrompt }),
    });

    if (!response.ok) {
      throw new Error(`Custom API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();

    // Adapte aqui se o campo de resposta da sua API tiver outro nome
    return data.reply ?? data.message ?? data.content ?? '';
  }
}
