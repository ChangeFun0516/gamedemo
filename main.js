const bgContainer = document.getElementById('bg-container');
const textBox = document.getElementById('text-box');
const choicesContainer = document.getElementById('choices');
const toast = document.getElementById('toast');

let typingTimer = null;
let currentSceneId = "start";
let isTyping = false;
let fullText = "";
let typingCallback = null;

function updateUI() {
    document.getElementById('ui-hp').innerText = player.hp;
    document.getElementById('ui-mp').innerText = player.mp;
    document.getElementById('ui-stamina').innerText = player.stamina;
    document.getElementById('ui-gold').innerText = player.gold;
}

function showToast(msg) {
    toast.innerText = msg;
    toast.style.opacity = 1;
    clearTimeout(window.toastTimer);
    window.toastTimer = setTimeout(() => { toast.style.opacity = 0; }, 2500);
}

function unlockAchievement(name, desc) {
    if (!player.achievements.find(a => a.name === name)) {
        player.achievements.push({ name: name, desc: desc });
        setTimeout(() => { showToast(`🏆 成就解锁：${name}`); }, 1000);
    }
}

function addExp(profKey, amount) {
    const prof = player.proficiencies[profKey];
    if (!prof) return;

    prof.exp += amount;
    let leveledUp = false;

    while (prof.level < LEVELS.length - 1 && prof.exp >= EXP_THRESHOLDS[prof.level]) {
        prof.exp -= EXP_THRESHOLDS[prof.level];
        prof.level++;
        leveledUp = true;
    }

    showToast(`【${prof.name}】经验 +${amount}`);
    if (leveledUp) {
        setTimeout(() => { showToast(`✨ 专精提升！【${prof.name}】升至 ${LEVELS[prof.level]} 级！`); }, 1500);
    }
}

function openModal(type) {
    const modal = document.getElementById('modal');
    const title = document.getElementById('modal-title');
    const body = document.getElementById('modal-body');
    
    if (type === 'inventory') {
        title.innerText = "背包";
        body.innerHTML = player.inventory.length === 0 ? "<p>空空如也。</p>" : 
            "<ul>" + player.inventory.map(item => `<li>🔸 ${item}</li>`).join('') + "</ul>";
    } else if (type === 'achievements') {
        title.innerText = "成就";
        body.innerHTML = player.achievements.length === 0 ? "<p>还没有解锁任何成就。</p>" : 
            "<ul>" + player.achievements.map(a => `<li style="margin-bottom:10px;"><strong style="color:#ffcc00;">[${a.name}]</strong><br><span style="font-size:14px;color:#aaa;">${a.desc}</span></li>`).join('') + "</ul>";
    } else if (type === 'proficiency') {
        title.innerText = "专精面板";
        let html = "";
        for (const key in player.proficiencies) {
            const p = player.proficiencies[key];
            const levelName = LEVELS[p.level];
            const nextExp = p.level < LEVELS.length - 1 ? EXP_THRESHOLDS[p.level] : "MAX";
            const percent = p.level < LEVELS.length - 1 ? (p.exp / EXP_THRESHOLDS[p.level]) * 100 : 100;
            
            html += `
                <div class="prof-item">
                    <div class="prof-header">
                        <span class="prof-name">${p.name}</span>
                        <span class="prof-level">${levelName}</span>
                    </div>
                    <div class="prof-bar-bg">
                        <div class="prof-bar-fill" style="width: ${percent}%"></div>
                    </div>
                    <div style="font-size:12px; color:#888; text-align:right; margin-top:5px;">
                        ${p.level < LEVELS.length - 1 ? `${p.exp} / ${nextExp} EXP` : 'MAX LEVEL'}
                    </div>
                </div>
            `;
        }
        body.innerHTML = html;
    } else if (type === 'save') {
        title.innerText = "系统";
        body.innerHTML = `
            <button onclick="saveGame()" style="width:100%; margin-bottom:10px; padding:12px; background:#4caf50; color:white; border:none; cursor:pointer; font-weight:bold;">保存当前进度</button>
            <button onclick="loadGame()" style="width:100%; padding:12px; background:#2196f3; color:white; border:none; cursor:pointer; font-weight:bold;">读取上次存档</button>
        `;
    }
    modal.style.display = 'flex';
}

function closeModal() {
    document.getElementById('modal').style.display = 'none';
}

function saveGame() {
    const saveData = { playerState: player, sceneId: currentSceneId };
    localStorage.setItem('wasteland_save', JSON.stringify(saveData));
    showToast("✅ 游戏进度已保存");
    closeModal();
}

function loadGame() {
    const saved = localStorage.getItem('wasteland_save');
    if (saved) {
        const data = JSON.parse(saved);
        player = data.playerState;
        currentSceneId = data.sceneId;
        updateUI();
        closeModal();
        goToScene(currentSceneId);
        showToast("✅ 读取存档成功");
    } else {
        showToast("❌ 没有找到存档");
    }
}

function loadBackground(imageName) {
    bgContainer.style.backgroundImage = `url('${imageName}')`;
}

function typeWriter(text, callback) {
    textBox.innerHTML = '';
    fullText = text;
    typingCallback = callback;
    isTyping = true;
    
    let i = 0;
    choicesContainer.classList.remove('show');
    choicesContainer.innerHTML = '';
    if (typingTimer) clearTimeout(typingTimer);

    function type() {
        if (i < text.length) {
            if (text.charAt(i) === '\n') { textBox.innerHTML += '<br>'; } 
            else { textBox.innerHTML += text.charAt(i); }
            i++;
            typingTimer = setTimeout(type, 25); 
        } else {
            isTyping = false;
            if (callback) callback();
        }
    }
    type();
}

function skipTyping() {
    if (isTyping) {
        clearTimeout(typingTimer);
        textBox.innerHTML = fullText.replace(/\n/g, '<br>');
        isTyping = false;
        if (typingCallback) typingCallback();
    }
}

function renderChoices(choices) {
    choicesContainer.innerHTML = '';
    choices.forEach(choice => {
        const btn = document.createElement('button');
        btn.className = 'choice-btn';
        let disabled = false;
        
        if (choice.requireProf) {
            const prof = player.proficiencies[choice.requireProf];
            if (prof.level < 1) { 
                disabled = true;
                btn.innerText = choice.text + ` (${prof.name}等级不足)`;
            }
        }
        
        if (choice.requireMP && player.mp < choice.requireMP) {
            disabled = true;
            btn.innerText = choice.text + " (MP不足)";
        }

        if (choice.isDeath) {
            btn.classList.add('death-restart');
        }

        if (disabled) {
            btn.disabled = true;
        } else {
            if (!choice.isDeath) btn.innerText = choice.text;
            btn.onclick = () => {
                if (choice.action) choice.action();
                goToScene(choice.next);
            };
        }
        choicesContainer.appendChild(btn);
    });
    choicesContainer.classList.add('show');
}

function goToScene(sceneId) {
    const scene = story[sceneId];
    if (!scene) return;

    currentSceneId = sceneId; 
    loadBackground(scene.bg);
    if (scene.onEnter) scene.onEnter(); 
    
    choicesContainer.classList.remove('show'); 
    
    typeWriter(scene.text, () => {
        renderChoices(scene.choices);
    });
}

// ==========================================
// AI 接口调用区域
// ==========================================
// ==========================================
// AI 接口（流式模拟版，防跨域、防断网）
// ==========================================
async function callAIForDeath() {
    // 1. 清空界面，显示加载提示
    textBox.innerHTML = "【🤖 正在连接废土大模型，分析宿主惨状...】";
    choicesContainer.classList.remove('show');
    choicesContainer.innerHTML = '';

    // 2. 准备高能死法文案库
    const fallbackTexts = [
        "系统提示：由于你的狗叫太像挑衅，双头狗对你进行了深度物理超度。由于你的潜力太大，狗左边脑袋吃撑了，右边脑袋觉得你有点硌牙。",
        "检测到宿主正在尝试跨物种交流。结果：大失败。双头狗用行动向你证明了废土法则——不会讲道理的，统统变成嚼嚼嚼的加餐。",
        "你走了。你试图用汪星语感化一只变异的双头疯狗，最后你变成了一堆蕴含极高蛋白质的废土有机肥料。",
        "大狗嚼嚼嚼：你的胆量值得钦佩，你的智商不予置评。废土又少了一个有潜力的傻子，这就是生存法则。"
    ];

    // 3. 模拟网络延迟（1.2秒），然后开始流式输出
    setTimeout(() => {
        const randomIndex = Math.floor(Math.random() * fallbackTexts.length);
        const finalText = fallbackTexts[randomIndex];
        
        textBox.innerHTML = "";
        let i = 0;
        
        // 模拟大模型的“打字机”流式返回效果
        const streamTimer = setInterval(() => {
            if (i < finalText.length) {
                textBox.innerHTML += finalText.charAt(i);
                i++;
            } else {
                clearInterval(streamTimer);
                // 输出完毕，显示按钮
                renderChoices(story['death_dog'].choices);
            }
        }, 40); // 每个字间隔40毫秒

    }, 1200);
}

window.onload = () => {
    player = getInitialPlayer(); 
    updateUI();
    goToScene('start');
};