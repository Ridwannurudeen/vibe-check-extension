const DEFAULT_API_URL = 'https://vibecheck.base.org';

function getScoreColor(score) {
  if (score >= 2000) return '#22c55e';
  if (score >= 1600) return '#3b82f6';
  if (score >= 1200) return '#eab308';
  if (score >= 800) return '#f97316';
  return '#ef4444';
}

// Load settings
async function loadSettings() {
  const result = await chrome.storage.sync.get(['apiKey', 'enabledSites']);
  document.getElementById('apiKeyInput').value = result.apiKey || '';
  const sites = result.enabledSites || { basescan: true, twitter: true, warpcast: true };
  document.getElementById('toggleBasescan').checked = sites.basescan;
  document.getElementById('toggleTwitter').checked = sites.twitter;
  document.getElementById('toggleWarpcast').checked = sites.warpcast;
}

// Save settings on change
function saveSettings() {
  chrome.storage.sync.set({
    apiKey: document.getElementById('apiKeyInput').value.trim(),
    enabledSites: {
      basescan: document.getElementById('toggleBasescan').checked,
      twitter: document.getElementById('toggleTwitter').checked,
      warpcast: document.getElementById('toggleWarpcast').checked,
    },
  });
}

// Search
async function searchAddress() {
  const input = document.getElementById('addressInput').value.trim();
  if (!input) return;

  const btn = document.getElementById('searchBtn');
  const errorEl = document.getElementById('error');
  const resultEl = document.getElementById('result');

  btn.disabled = true;
  btn.textContent = 'Checking...';
  errorEl.classList.remove('active');
  resultEl.classList.remove('active');

  try {
    const result = await chrome.runtime.sendMessage({ type: 'GET_REPUTATION', address: input });

    if (result.error) {
      errorEl.textContent = result.error;
      errorEl.classList.add('active');
      return;
    }

    const color = getScoreColor(result.score);
    document.getElementById('scoreNumber').textContent = result.score;
    document.getElementById('scoreNumber').style.color = color;

    const badge = document.getElementById('tierBadge');
    badge.textContent = result.tier;
    badge.style.backgroundColor = color + '20';
    badge.style.color = color;
    badge.style.border = `1px solid ${color}40`;

    document.getElementById('viewFull').href = `${DEFAULT_API_URL}/?address=${encodeURIComponent(result.address || input)}`;

    resultEl.classList.add('active');
  } catch (err) {
    errorEl.textContent = err.message || 'Something went wrong';
    errorEl.classList.add('active');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Check Vibe';
  }
}

// Event listeners
document.getElementById('searchBtn').addEventListener('click', searchAddress);
document.getElementById('addressInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') searchAddress();
});

document.getElementById('toggleBasescan').addEventListener('change', saveSettings);
document.getElementById('toggleTwitter').addEventListener('change', saveSettings);
document.getElementById('toggleWarpcast').addEventListener('change', saveSettings);
document.getElementById('apiKeyInput').addEventListener('change', saveSettings);

loadSettings();
