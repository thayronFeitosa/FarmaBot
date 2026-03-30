/**
 * Responsabilidade única: formatar o texto das mensagens para HTML
 * e detectar o tipo visual da bolha.
 */
export class MessageFormatter {
  format(text) {
    text = this._formatBold(text);
    text = this._formatNumberedSteps(text);
    text = this._formatLineBreaks(text);
    return text;
  }

  /**
   * Retorna a classe CSS de destaque baseada no conteúdo da mensagem.
   * @returns {'alert-box'|'tip-box'|'success-box'|''}
   */
  detectBubbleType(text) {
    if (text.includes('🚨') || text.toUpperCase().includes('ALERTA')) return 'alert-box';
    if (text.includes('💡') || text.toUpperCase().includes('DICA'))   return 'tip-box';
    if (text.includes('💪') || text.toLowerCase().includes('parabéns')) return 'success-box';
    return '';
  }

  _formatBold(text) {
    return text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  }

  _formatNumberedSteps(text) {
    return text.replace(/(\d+)\.\s(.+)/g, (_, n, t) =>
      `<div class="step"><div class="step-num">${n}</div><div>${t}</div></div>`
    );
  }

  _formatLineBreaks(text) {
    return text.replace(/\n/g, '<br>');
  }
}
