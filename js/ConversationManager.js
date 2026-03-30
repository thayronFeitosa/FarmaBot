/**
 * Responsabilidade única: gerenciar o histórico da conversa.
 */
export class ConversationManager {
  constructor() {
    this._history = [];
  }

  addUserMessage(content) {
    this._history.push({ role: 'user', content });
  }

  addAssistantMessage(content) {
    this._history.push({ role: 'assistant', content });
  }

  /** Retorna uma cópia do histórico para não expor o array interno */
  getHistory() {
    return [...this._history];
  }

  clear() {
    this._history = [];
  }
}
