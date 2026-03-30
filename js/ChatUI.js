/**
 * Responsabilidade única: manipular o DOM da interface de chat.
 * Não conhece a IA nem o histórico — apenas renderiza.
 */
export class ChatUI {
  /**
   * @param {string} chatAreaId - ID do elemento container das mensagens
   * @param {MessageFormatter} formatter - Instância do formatador de mensagens
   */
  constructor(chatAreaId, formatter) {
    this._chatArea = document.getElementById(chatAreaId);
    this._formatter = formatter;
  }

  appendMessage(content, sender, type = '') {
    const row     = this._createRow(sender);
    const avatar  = this._createAvatar(sender);
    const wrapper = this._createWrapper(content, type);

    row.appendChild(avatar);
    row.appendChild(wrapper);
    this._chatArea.appendChild(row);
    this._scrollToBottom();
  }

  showTyping() {
    const row = document.createElement('div');
    row.className = 'typing-row';
    row.id = 'typingIndicator';

    const avatar = this._createAvatar('bot');
    const bubble = document.createElement('div');
    bubble.className = 'typing-bubble';
    bubble.innerHTML = `
      <div class="typing-dot"></div>
      <div class="typing-dot"></div>
      <div class="typing-dot"></div>
    `;

    row.appendChild(avatar);
    row.appendChild(bubble);
    this._chatArea.appendChild(row);
    this._scrollToBottom();
  }

  removeTyping() {
    document.getElementById('typingIndicator')?.remove();
  }

  // ── Métodos privados ────────────────────────────────────────

  _createRow(sender) {
    const row = document.createElement('div');
    row.className = `msg-row ${sender}`;
    return row;
  }

  _createAvatar(sender) {
    const avatar = document.createElement('div');
    avatar.className = 'msg-avatar';
    avatar.textContent = sender === 'bot' ? '💊' : '🙋';
    return avatar;
  }

  _createWrapper(content, type) {
    const wrapper = document.createElement('div');
    wrapper.style.maxWidth = '85%';

    const bubble = document.createElement('div');
    bubble.className = `bubble ${type}`.trim();
    bubble.innerHTML = this._formatter.format(content);

    const ts = document.createElement('div');
    ts.className = 'ts';
    ts.textContent = this._getTime();

    wrapper.appendChild(bubble);
    wrapper.appendChild(ts);
    return wrapper;
  }

  _getTime() {
    return new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }

  _scrollToBottom() {
    this._chatArea.scrollTop = this._chatArea.scrollHeight;
  }
}
