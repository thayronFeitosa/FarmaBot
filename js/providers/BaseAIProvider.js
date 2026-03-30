/**
 * Contrato base para todos os provedores de IA.
 *
 * Para criar um novo provedor:
 *   1. Crie um arquivo novo em js/providers/ (ex: MeuProvedor.js)
 *   2. Estenda BaseAIProvider e implemente sendMessage()
 *   3. Registre-o no factory em js/providers/index.js
 *   4. Adicione as configurações em js/config.js
 */
export class BaseAIProvider {
  /**
   * Envia o histórico de mensagens para a IA e retorna a resposta.
   *
   * @param {Array<{role: string, content: string}>} messages - Histórico da conversa
   * @param {string} systemPrompt - Prompt de sistema com as instruções do bot
   * @returns {Promise<string>} Texto da resposta da IA
   */
  async sendMessage(messages, systemPrompt) {
    throw new Error(`${this.constructor.name} deve implementar o método sendMessage()`);
  }
}
