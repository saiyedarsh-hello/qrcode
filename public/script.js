const form = document.getElementById('url-form');
const urlInput = document.getElementById('url-input');
const generateBtn = document.getElementById('generate-btn');
const btnText = generateBtn.querySelector('span');
const spinner = document.getElementById('loading-spinner');

const resultArea = document.getElementById('result-area');
const qrcodeContainer = document.getElementById('qrcode');
const shortUrlEl = document.getElementById('short-url');
const scanCountEl = document.getElementById('scan-count');

let currentPollInterval = null;
let currentScanCount = 0;

form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const url = urlInput.value.trim();
    if (!url) return;
    
    // UI Loading state
    btnText.style.display = 'none';
    spinner.classList.remove('hidden');
    generateBtn.disabled = true;

    try {
        const response = await fetch('/api/shorten', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ url })
        });

        if (!response.ok) {
            throw new Error('Failed to generate short URL');
        }

        const data = await response.json();
        
        // Show result area and populate data
        displayResult(data.shortUrl, data.id);

    } catch (err) {
        alert(err.message);
    } finally {
        // Restore UI state
        btnText.style.display = 'block';
        spinner.classList.add('hidden');
        generateBtn.disabled = false;
    }
});

function displayResult(shortUrl, id) {
    // Reveal container
    resultArea.classList.remove('hidden');
    
    // Clear previous QR Code
    qrcodeContainer.innerHTML = '';
    
    // Generate new QR Code
    new QRCode(qrcodeContainer, {
        text: shortUrl,
        width: 200,
        height: 200,
        colorDark : "#0f172a",
        colorLight : "#ffffff",
        correctLevel : QRCode.CorrectLevel.H
    });

    // Update Link text and href
    shortUrlEl.href = shortUrl;
    shortUrlEl.textContent = shortUrl;
    
    // Reset stats
    currentScanCount = 0;
    scanCountEl.textContent = '0';
    
    // Clear old interval if exists
    if (currentPollInterval) {
        clearInterval(currentPollInterval);
    }

    // Start polling for stats
    startPolling(id);
}

function startPolling(id) {
    // Poll every 2 seconds
    currentPollInterval = setInterval(async () => {
        try {
            const res = await fetch(`/api/stats/${id}`);
            if (res.ok) {
                const data = await res.json();
                
                if (data.scanCount > currentScanCount) {
                    currentScanCount = data.scanCount;
                    animateCounterUpdate(currentScanCount);
                }
            }
        } catch (e) {
            console.error('Error fetching stats:', e);
        }
    }, 2000);
}

function animateCounterUpdate(newValue) {
    scanCountEl.textContent = newValue;
    
    // Add bump animation class
    scanCountEl.classList.add('bump');
    
    // Remove class after animation completes
    setTimeout(() => {
        scanCountEl.classList.remove('bump');
    }, 300);
}
