import { SYSTEM_PROMPT, QUICK_CHIPS, AI_PROVIDER, AI_CONFIG } from './config.js';
import { createAIProvider } from './providers/index.js';
import { MessageFormatter }   from './MessageFormatter.js';
import { ChatUI }             from './ChatUI.js';
import { ConversationManager } from './ConversationManager.js';

const WELCOME_MESSAGE =
  `<span class="emoji-big">👋</span>` +
  `Olá! Sou o <strong>FarmaBot</strong>, seu assistente farmacêutico pessoal!\n\n` +
  `Estou aqui para te ajudar a <strong>seguir seu tratamento</strong> de forma simples, sem estresse e com muita informação útil. 😊\n\n` +
  `Posso te ajudar com:\n` +
  `1. Explicar como tomar seus medicamentos\n` +
  `2. Criar alertas e lembretes personalizados\n` +
  `3. Orientar o que fazer se esquecer uma dose\n` +
  `4. Te motivar a continuar o tratamento\n\n` +
  `Para começar, <strong>como posso te chamar?</strong> E me conta: qual medicamento ou tratamento você está seguindo? 💊`;

class App {
  constructor() {
    this._formatter   = new MessageFormatter();
    this._ui          = new ChatUI('chatArea', this._formatter);
    this._conversation = new ConversationManager();
    this._aiProvider  = createAIProvider(AI_PROVIDER, AI_CONFIG[AI_PROVIDER]);
    this._input       = document.getElementById('userInput');

    this._bindEvents();
    this._renderChips();
    this._showWelcome();
  }

  // ── Setup ───────────────────────────────────────────────────

  _bindEvents() {
    document.getElementById('sendBtn').addEventListener('click', () => this._handleSend());

    this._input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this._handleSend();
      }
    });

    this._input.addEventListener('input', () => this._autoResize());
  }

  _renderChips() {
    const container = document.getElementById('quickChips');
    container.innerHTML = '';

    QUICK_CHIPS.forEach(({ label, message }) => {
      const chip = document.createElement('div');
      chip.className = 'chip';
      chip.textContent = label;
      chip.addEventListener('click', () => this._sendText(message));
      container.appendChild(chip);
    });
  }

  _showWelcome() {
    setTimeout(() => this._ui.appendMessage(WELCOME_MESSAGE, 'bot'), 400);
  }

  // ── Envio de mensagem ───────────────────────────────────────

  async _handleSend() {
    const text = this._input.value.trim();
    if (!text) return;

    this._clearInput();
    this._ui.appendMessage(text, 'user');
    this._conversation.addUserMessage(text);

    this._ui.showTyping();

    try {
      const reply = await this._aiProvider.sendMessage(
        this._conversation.getHistory(),
        SYSTEM_PROMPT
      );

      this._ui.removeTyping();
      this._conversation.addAssistantMessage(reply);

      const bubbleType = this._formatter.detectBubbleType(reply);
      this._ui.appendMessage(reply, 'bot', bubbleType);

    } catch (err) {
      this._ui.removeTyping();
      this._ui.appendMessage(
        '⚠️ Erro de conexão. Verifique sua internet e tente novamente.',
        'bot',
        'alert-box'
      );
      console.error(err);
    }
  }

  _sendText(text) {
    this._input.value = text;
    this._handleSend();
  }

  // ── Helpers de UI ───────────────────────────────────────────

  _clearInput() {
    this._input.value = '';
    this._input.style.height = 'auto';
  }

  _autoResize() {
    this._input.style.height = 'auto';
    this._input.style.height = Math.min(this._input.scrollHeight, 120) + 'px';
  }
}

window.addEventListener('load', () => new App());
