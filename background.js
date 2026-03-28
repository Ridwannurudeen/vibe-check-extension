const CACHE = new Map();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

const DEFAULT_API_URL = 'https://vibecheck.base.org';

async function getSettings() {
  const result = await chrome.storage.sync.get(['apiKey', 'apiUrl', 'enabledSites']);
  return {
    apiKey: result.apiKey || '',
    apiUrl: result.apiUrl || DEFAULT_API_URL,
    enabledSites: result.enabledSites || { basescan: true, twitter: true, warpcast: true },
  };
}

async function fetchReputation(address) {
  const cacheKey = address.toLowerCase();
  const cached = CACHE.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }

  const settings = await getSettings();
  const headers = {};
  if (settings.apiKey) {
    headers['x-api-key'] = settings.apiKey;
  }

  try {
    const res = await fetch(`${settings.apiUrl}/api/v1/reputation/${encodeURIComponent(address)}`, { headers });
    if (!res.ok) throw new Error(`API error: ${res.status}`);

    const data = await res.json();
    const result = {
      score: data.ethosData?.score || 1200,
      tier: data.aiAnalysis?.oneWordSummary || 'Neutral',
      address: data.address || address,
    };

    CACHE.set(cacheKey, { data: result, timestamp: Date.now() });
    return result;
  } catch (err) {
    return { error: err.message };
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'GET_REPUTATION') {
    fetchReputation(message.address).then(sendResponse);
    return true; // async response
  }
  if (message.type === 'GET_SETTINGS') {
    getSettings().then(sendResponse);
    return true;
  }
});
