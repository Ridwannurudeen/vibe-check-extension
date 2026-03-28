const ADDRESS_REGEX = /0x[a-fA-F0-9]{40}/g;

// Score color mapping
function getScoreColor(score) {
  if (score >= 2000) return '#22c55e'; // green
  if (score >= 1600) return '#3b82f6'; // blue
  if (score >= 1200) return '#eab308'; // yellow
  if (score >= 800) return '#f97316'; // orange
  return '#ef4444'; // red
}

function createBadge(score, tier) {
  const badge = document.createElement('span');
  badge.className = 'vibe-check-badge';
  badge.style.cssText = `
    display: inline-flex;
    align-items: center;
    gap: 3px;
    padding: 1px 6px;
    border-radius: 9999px;
    font-size: 11px;
    font-weight: 600;
    font-family: -apple-system, BlinkMacSystemFont, sans-serif;
    margin-left: 4px;
    vertical-align: middle;
    cursor: pointer;
    transition: opacity 0.2s;
  `;

  const color = getScoreColor(score);
  badge.style.backgroundColor = color + '20';
  badge.style.color = color;
  badge.style.border = `1px solid ${color}40`;

  // Circle + score
  badge.innerHTML = `<span style="width:8px;height:8px;border-radius:50%;background:${color};display:inline-block;"></span> ${score}`;
  badge.title = `Vibe Check: ${score}/2800 (${tier})`;

  badge.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    window.open(`https://vibecheck.base.org/?address=${badge.dataset.address}`, '_blank');
  });

  return badge;
}

// Track injected badges to avoid duplicates
const injectedAddresses = new Set();

async function processAddress(element, address) {
  const key = `${address}-${element.textContent}`;
  if (injectedAddresses.has(key)) return;
  injectedAddresses.add(key);

  try {
    const result = await chrome.runtime.sendMessage({ type: 'GET_REPUTATION', address });
    if (result.error) return;

    const badge = createBadge(result.score, result.tier);
    badge.dataset.address = address;

    // Insert after the address text
    if (element.nextSibling) {
      element.parentNode.insertBefore(badge, element.nextSibling);
    } else {
      element.parentNode.appendChild(badge);
    }
  } catch {}
}

function scanPage() {
  // Basescan: address elements
  if (window.location.hostname.includes('basescan')) {
    // Main address heading
    document.querySelectorAll('h1 span[data-highlight-target], .hash-tag a, a[href*="/address/0x"]').forEach(el => {
      const match = el.textContent.match(ADDRESS_REGEX);
      if (match) processAddress(el, match[0]);
    });
  }

  // X/Twitter: bio text containing addresses
  if (window.location.hostname.includes('x.com') || window.location.hostname.includes('twitter.com')) {
    document.querySelectorAll('[data-testid="UserDescription"] span, [data-testid="UserName"] span').forEach(el => {
      const match = el.textContent.match(ADDRESS_REGEX);
      if (match) processAddress(el, match[0]);
    });
  }

  // Warpcast: profile bios
  if (window.location.hostname.includes('warpcast.com')) {
    document.querySelectorAll('.bio, [class*="bio"], [class*="profile"] p').forEach(el => {
      const match = el.textContent.match(ADDRESS_REGEX);
      if (match) processAddress(el, match[0]);
    });
  }
}

// Initial scan + observe DOM changes for SPAs
async function init() {
  const settings = await chrome.runtime.sendMessage({ type: 'GET_SETTINGS' });
  const hostname = window.location.hostname;

  if (hostname.includes('basescan') && !settings.enabledSites?.basescan) return;
  if ((hostname.includes('x.com') || hostname.includes('twitter.com')) && !settings.enabledSites?.twitter) return;
  if (hostname.includes('warpcast') && !settings.enabledSites?.warpcast) return;

  scanPage();

  const observer = new MutationObserver(() => {
    scanPage();
  });
  observer.observe(document.body, { childList: true, subtree: true });
}

init();
