import { AnthropicProvider } from './AnthropicProvider.js';
import { OpenAIProvider } from './OpenAIProvider.js';
import { CustomProvider } from './CustomProvider.js';
import { SecureBackendProvider } from './SecureBackendProvider.js';

// ============================================================
// REGISTRY DE PROVEDORES
//
// Para adicionar um novo provedor:
//   1. Importe sua classe acima
//   2. Adicione uma entrada no objeto PROVIDERS com uma chave string
//   3. Configure as credenciais em js/config.js
//   4. Defina AI_PROVIDER = 'sua-chave' em js/config.js
// ============================================================
const PROVIDERS = {
  anthropic: AnthropicProvider,
  openai: OpenAIProvider,
  custom: CustomProvider,
  'secure-backend': SecureBackendProvider,
};

/**
 * Factory: instancia o provedor pelo nome definido em config.js
 *
 * @param {string} name - Chave do provedor (ex: 'anthropic')
 * @param {object} config - Configurações do provedor (apiKey, model, etc.)
 * @returns {BaseAIProvider}
 */
export function createAIProvider(name, config) {
  const ProviderClass = PROVIDERS[name];

  if (!ProviderClass) {
    const available = Object.keys(PROVIDERS).join(', ');
    throw new Error(`Provedor desconhecido: "${name}". Disponíveis: ${available}`);
  }

  return new ProviderClass(config);
}
