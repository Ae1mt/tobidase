let currentHourVal = -1;
let activeIdx = 0;
let isFading = false;
let audioCtx, analyser, dataArray, sourceA, sourceB;

const players = [document.getElementById('player-a'), document.getElementById('player-b')];
const volumeCtrl = document.getElementById('volume-slider');
const cursorEl = document.getElementById('custom-cursor');
const canvas = document.getElementById('visualizer');
const ctx = canvas.getContext('2d');

// カーソル移動
document.addEventListener('mousemove', (e) => {
    cursorEl.style.left = e.clientX + 'px';
    cursorEl.style.top = e.clientY + 'px';
});

// オーディオコンテキストの初期化（NCS波形用）
function initAudio() {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 256;
    dataArray = new Uint8Array(analyser.frequencyBinCount);

    sourceA = audioCtx.createMediaElementSource(players[0]);
    sourceB = audioCtx.createMediaElementSource(players[1]);
    
    sourceA.connect(analyser);
    sourceB.connect(analyser);
    analyser.connect(audioCtx.destination);
    
    drawVisualizer();
}

// NCS風波形描画
function drawVisualizer() {
    requestAnimationFrame(drawVisualizer);
    analyser.getByteFrequencyData(dataArray);

    canvas.width = 600;
    canvas.height = 600;
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = 150;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.8)";
    ctx.lineWidth = 4;

    for (let i = 0; i < dataArray.length; i++) {
        const barHeight = dataArray[i] * 0.6;
        const angle = (i / dataArray.length) * Math.PI * 2;
        
        const xStart = centerX + Math.cos(angle) * radius;
        const yStart = centerY + Math.sin(angle) * radius;
        const xEnd = centerX + Math.cos(angle) * (radius + barHeight);
        const yEnd = centerY + Math.sin(angle) * (radius + barHeight);

        ctx.beginPath();
        ctx.moveTo(xStart, yStart);
        ctx.lineTo(xEnd, yEnd);
        ctx.stroke();
    }
}

// 時計更新
function updateClock() {
    const now = new Date();
    const s = now.getSeconds(), m = now.getMinutes(), h = now.getHours();
    document.getElementById('sec-hand').style.transform = `translateX(-50%) rotate(${(s/60)*360}deg)`;
    document.getElementById('min-hand').style.transform = `translateX(-50%) rotate(${(m/60)*360+(s/60)*6}deg)`;
    document.getElementById('hour-hand').style.transform = `translateX(-50%) rotate(${(h/12)*360+(m/60)*30}deg)`;
}

// クロスフェード再生
async function crossfadeTo(hour) {
    if (isFading) return;
    isFading = true;

    const nextIdx = 1 - activeIdx;
    const oldP = players[activeIdx];
    const newP = players[nextIdx];
    newP.src = `assets/music/${encodeURIComponent(CONFIG.songs[hour])}`;
    newP.volume = 0;

    try {
        await newP.play();
        document.getElementById('now-playing').innerText = `Now Playing: ${hour}:00 BGM`;
        let step = 0;
        let interval = setInterval(() => {
            step++;
            const liveVol = parseFloat(volumeCtrl.value);
            newP.volume = (step / 20) * liveVol;
            oldP.volume = Math.max(0, oldP.volume - (liveVol / 20));
            if (step >= 20) {
                clearInterval(interval);
                oldP.pause();
                activeIdx = nextIdx;
                isFading = false;
            }
        }, 100);
    } catch (e) { isFading = false; }
}

// 監視
setInterval(() => {
    updateClock();
    const h = new Date().getHours();
    const p = players[activeIdx];
    if (currentHourVal !== -1) {
        if (h !== currentHourVal) { currentHourVal = h; crossfadeTo(h); }
        else if (p.duration > 0 && p.currentTime > p.duration - 3) { crossfadeTo(h); }
    }
}, 1000);

// スタートボタン（最初のクリックで全て起動）
document.getElementById('start-overlay').addEventListener('click', async function() {
    this.style.display = 'none';
    initAudio();
    const h = new Date().getHours();
    currentHourVal = h;
    players[activeIdx].src = `assets/music/${encodeURIComponent(CONFIG.songs[h])}`;
    players[activeIdx].volume = volumeCtrl.value;
    await players[activeIdx].play();
    document.getElementById('now-playing').innerText = `Now Playing: ${h}:00 BGM`;
    document.getElementById('bg-container').style.backgroundImage = `url(${CONFIG.backgrounds[0]})`;
});

// ボリューム操作
volumeCtrl.addEventListener('input', (e) => {
    if (!isFading) players[activeIdx].volume = e.target.value;
});

// 背景切替
let bgIdx = 0;
document.getElementById('bg-button').addEventListener('click', () => {
    bgIdx = (bgIdx + 1) % CONFIG.backgrounds.length;
    document.getElementById('bg-container').style.backgroundImage = `url(${CONFIG.backgrounds[bgIdx]})`;
});