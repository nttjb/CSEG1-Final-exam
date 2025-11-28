// Game Configuration & Data
// using Unsplash images for high-quality, reliable hosting
const CHARACTERS = {
    warrior: { 
        name: 'Vanguard', 
        role: 'warrior', 
        hp: 150, atk: 25, def: 20, speed: 10, 
        icon: 'fa-sword',
        img: 'warrior.png' // Knight
    },
    mage: { 
        name: 'Sorceress', 
        role: 'mage',    
        hp: 90,  atk: 40, def: 5,  speed: 12, 
        icon: 'fa-hat-wizard',
        img: 'mage.png' // Mystic
    },
    tank: { 
        name: 'Bastion', 
        role: 'tank',    
        hp: 220, atk: 15, def: 30, speed: 5,  
        icon: 'fa-shield-halved',
        img: 'tank.png' // Armored
    },
    archer: { 
        name: 'Ranger', 
        role: 'archer',  
        hp: 100, atk: 35, def: 10, speed: 16, 
        icon: 'fa-bow-arrow',
        img: 'archer.png' // Hooded/Nature
    },
    healer: { 
        name: 'Cleric', 
        role: 'healer',  
        hp: 85,  atk: 10, def: 10, speed: 11, 
        icon: 'fa-staff-snake',
        img: 'healer.png' // Light/Magical
    },
    assassin:{ 
        name: 'Rogue', 
        role: 'assassin',
        hp: 95,  atk: 45, def: 5,  speed: 20, 
        icon: 'fa-skull',
        img: 'assasin.png' // Dark/Shadow
    }
};

const GameState = {
    phase: 'selection',
    playerTeam: [],
    enemyTeam: [],
    turnQueue: [],
    currentTurnIndex: 0,
    selectedActor: null,
    selectedAction: null,
    isAnimating: false
};

// --- Initialization ---
function init() {
    renderCharacterSelection();
}

// --- Selection Phase Logic ---
function renderCharacterSelection() {
    const grid = document.querySelector('.character-grid');
    grid.innerHTML = '';
    
    Object.entries(CHARACTERS).forEach(([key, char]) => {
        const div = document.createElement('div');
        div.className = `char-card ${key}`;
        // Set background image via inline style
        div.style.backgroundImage = `url('${char.img}')`;
        
        div.innerHTML = `
            <div class="card-overlay"></div>
            <div class="role-badge"><i class="fas ${char.icon}"></i></div>
            <div class="card-content">
                <h3>${char.name}</h3>
                <div class="role-name">${char.role.toUpperCase()}</div>
                <div class="stats-row">
                    <div class="stat"><i class="fas fa-heart"></i> ${char.hp}</div>
                    <div class="stat"><i class="fas fa-gavel"></i> ${char.atk}</div>
                    <div class="stat"><i class="fas fa-wind"></i> ${char.speed}</div>
                </div>
            </div>
        `;
        div.onclick = () => toggleCharacterSelection(key, div);
        grid.appendChild(div);
    });
}

function toggleCharacterSelection(charKey, element) {
    if (GameState.playerTeam.find(c => c.type === charKey)) {
        GameState.playerTeam = GameState.playerTeam.filter(c => c.type !== charKey);
        element.classList.remove('selected');
    } else {
        if (GameState.playerTeam.length < 3) {
            const newChar = { ...CHARACTERS[charKey], type: charKey, id: `p_${Date.now()}_${Math.random()}`, currentHp: CHARACTERS[charKey].hp, side: 'player' };
            GameState.playerTeam.push(newChar);
            element.classList.add('selected');
        }
    }
    updateSelectionUI();
}

function updateSelectionUI() {
    document.getElementById('selection-count').innerText = GameState.playerTeam.length;
    const btn = document.getElementById('confirm-team-btn');
    btn.disabled = GameState.playerTeam.length !== 3;
    
    if(GameState.playerTeam.length === 3) {
        btn.classList.add('glow');
    } else {
        btn.classList.remove('glow');
    }
}

function confirmTeam() {
    // Generate Enemy Team (Balanced AI)
    const enemyTypes = ['tank', 'mage', 'assassin']; 
    GameState.enemyTeam = enemyTypes.map((type, i) => ({
        ...CHARACTERS[type],
        type,
        id: `e_${i}`,
        currentHp: CHARACTERS[type].hp,
        side: 'enemy',
        name: 'Dark ' + CHARACTERS[type].name,
        // Make enemy images grayscale or slightly tinted in logic if desired, 
        // but we will handle enemy look in CSS
    }));

    startGame();
}

// --- Battle Logic ---
function startGame() {
    document.getElementById('selection-phase').classList.remove('active');
    document.getElementById('selection-phase').style.display = 'none';
    
    const battlePhase = document.getElementById('battle-phase');
    battlePhase.style.display = 'flex';
    // Small timeout to allow display:block to apply before adding active class for fade-in
    setTimeout(() => battlePhase.classList.add('active'), 10);

    const allUnits = [...GameState.playerTeam, ...GameState.enemyTeam];
    GameState.turnQueue = allUnits.sort((a, b) => b.speed - a.speed);
    
    renderBattlefield();
    startTurn();
}

function renderBattlefield() {
    const pContainer = document.getElementById('player-team');
    const eContainer = document.getElementById('enemy-team');
    pContainer.innerHTML = '';
    eContainer.innerHTML = '';

    GameState.playerTeam.forEach(char => pContainer.appendChild(createBattleCard(char)));
    GameState.enemyTeam.forEach(char => eContainer.appendChild(createBattleCard(char)));
}

function createBattleCard(char) {
    const card = document.createElement('div');
    card.className = `battle-card ${char.role} ${char.side}`;
    card.id = char.id;
    card.style.backgroundImage = `url('${char.img}')`;
    card.onclick = () => handleTargetClick(char);
    
    const hpPercent = (char.currentHp / char.hp) * 100;
    
    card.innerHTML = `
        <div class="battle-overlay"></div>
        <div class="battle-info">
            <div class="name">${char.name}</div>
            <div class="hp-container">
                <div class="hp-bar ${hpPercent < 30 ? 'low' : ''}" style="width: ${hpPercent}%"></div>
            </div>
            <div class="hp-text">${char.currentHp} / ${char.hp}</div>
        </div>
        <div class="role-icon-small"><i class="fas ${char.icon}"></i></div>
    `;
    return card;
}

function startTurn() {
    const livePlayers = GameState.playerTeam.filter(c => c.currentHp > 0);
    const liveEnemies = GameState.enemyTeam.filter(c => c.currentHp > 0);

    if (livePlayers.length === 0) return endGame(false);
    if (liveEnemies.length === 0) return endGame(true);

    let actor = GameState.turnQueue[GameState.currentTurnIndex];
    
    if (actor.currentHp <= 0) {
        nextTurn();
        return;
    }

    // UI Updates for Turn
    document.querySelectorAll('.battle-card').forEach(c => c.classList.remove('active-turn'));
    const actorCard = document.getElementById(actor.id);
    if(actorCard) {
        actorCard.classList.add('active-turn');
        // Scroll into view if needed on mobile
        actorCard.scrollIntoView({behavior: "smooth", block: "center", inline: "center"});
    }

    const turnBanner = document.getElementById('turn-text');
    turnBanner.innerHTML = actor.side === 'player' 
        ? `<span style="color:var(--secondary)">Your Turn:</span> ${actor.name}` 
        : `<span style="color:var(--primary)">Enemy Turn:</span> ${actor.name}`;
    
    if (actor.side === 'player') {
        GameState.selectedActor = actor;
        enablePlayerControls(actor);
    } else {
        disablePlayerControls();
        setTimeout(() => executeEnemyAI(actor), 1200);
    }
}

function nextTurn() {
    GameState.currentTurnIndex = (GameState.currentTurnIndex + 1) % GameState.turnQueue.length;
    startTurn();
}

// --- Player Interaction ---
function enablePlayerControls(actor) {
    document.getElementById('selected-char-name').innerHTML = `Commanding <strong>${actor.name}</strong>`;
    
    const btnAttack = document.getElementById('btn-attack');
    const btnSpecial = document.getElementById('btn-special');
    const btnHeal = document.getElementById('btn-heal');

    btnAttack.disabled = false;
    btnSpecial.disabled = false;
    btnHeal.disabled = actor.role !== 'healer';

    // Update Special Button Text based on role
    const specialIcon = btnSpecial.querySelector('.icon i');
    const specialText = btnSpecial.querySelector('span');
    
    if(actor.role === 'mage') { specialText.innerText = "Fireball"; specialIcon.className = "fas fa-fire"; }
    else if(actor.role === 'tank') { specialText.innerText = "Shield Bash"; specialIcon.className = "fas fa-shield-alt"; }
    else if(actor.role === 'assassin') { specialText.innerText = "Backstab"; specialIcon.className = "fas fa-dagger"; }
    else { specialText.innerText = "Heavy Hit"; specialIcon.className = "fas fa-star"; }
}

function disablePlayerControls() {
    document.getElementById('selected-char-name').innerText = `Waiting...`;
    document.getElementById('btn-attack').disabled = true;
    document.getElementById('btn-special').disabled = true;
    document.getElementById('btn-heal').disabled = true;
}

function handleAction(actionType) {
    if(GameState.isAnimating) return;
    
    GameState.selectedAction = actionType;
    log(`Select target for ${actionType.toUpperCase()}`);
    
    const enemies = GameState.enemyTeam.filter(e => e.currentHp > 0);
    const allies = GameState.playerTeam.filter(p => p.currentHp > 0);
    
    const targets = (actionType === 'heal') ? allies : enemies;
    
    document.querySelectorAll('.battle-card').forEach(c => c.classList.remove('targetable'));
    targets.forEach(t => {
        const el = document.getElementById(t.id);
        if(el) el.classList.add('targetable');
    });
}

function handleTargetClick(target) {
    if (!GameState.selectedActor || GameState.selectedActor.side !== 'player') return;
    if (!GameState.selectedAction) return;

    const isEnemy = target.side === 'enemy';
    const isAlly = target.side === 'player';
    
    if (GameState.selectedAction === 'heal' && isEnemy) return;
    if (GameState.selectedAction !== 'heal' && isAlly) return;
    if (target.currentHp <= 0) return;

    executeAction(GameState.selectedActor, target, GameState.selectedAction);
}

// --- Combat Execution ---
function executeAction(attacker, target, action) {
    if (GameState.isAnimating) return;
    GameState.isAnimating = true;

    GameState.selectedAction = null;
    document.querySelectorAll('.battle-card').forEach(c => c.classList.remove('targetable'));
    disablePlayerControls();

    visualizeAttack(attacker, target, action, () => {
        let damage = 0;
        let isCrit = false;
        let text = "";

        if (action === 'attack') {
            const rawDmg = attacker.atk - (target.def * 0.4); // slightly reduced def scaling
            damage = Math.floor(Math.max(5, rawDmg + (Math.random() * 6 - 3)));
            text = "Attack";
        } 
        else if (action === 'special') {
            if (attacker.role === 'mage') {
                const base = 35;
                isCrit = Math.random() < 0.3;
                damage = Math.floor(base * (isCrit ? 1.5 : 1));
                text = "Fireball";
            } else if (attacker.role === 'assassin') {
                damage = Math.floor(attacker.atk * 1.8);
                isCrit = true;
                text = "Assassinate";
            } else {
                damage = Math.floor(attacker.atk * 1.4);
                text = "Smash";
            }
        }
        else if (action === 'heal') {
            const healAmount = 40;
            target.currentHp = Math.min(target.currentHp + healAmount, target.hp);
            showFloatingText(target.id, `+${healAmount}`, 'heal');
            log(`${attacker.name} heals ${target.name}.`);
            updateCardStats(target);
            GameState.isAnimating = false;
            nextTurn();
            return;
        }

        // Apply Damage
        target.currentHp = Math.max(0, target.currentHp - damage);
        
        showFloatingText(target.id, damage, isCrit ? 'crit' : 'normal');
        log(`${attacker.name} hits ${target.name} (${text}) for ${damage}!`);
        
        updateCardStats(target);
        
        if (target.currentHp <= 0) {
            handleDeath(target);
        }

        GameState.isAnimating = false;
        setTimeout(nextTurn, 800);
    });
}

function executeEnemyAI(enemy) {
    const livePlayers = GameState.playerTeam.filter(p => p.currentHp > 0);
    if (livePlayers.length === 0) return;

    // AI Logic: Attack lowest HP or Healer
    let target = livePlayers.find(p => p.role === 'healer') || 
                 livePlayers.sort((a,b) => a.currentHp - b.currentHp)[0];
    
    // If tank is alive and taunting logic existed, we'd target tank. 
    // For now, 25% chance to just hit a random person
    if(Math.random() < 0.25) {
        target = livePlayers[Math.floor(Math.random() * livePlayers.length)];
    }

    const action = (Math.random() < 0.3) ? 'special' : 'attack';
    executeAction(enemy, target, action);
}

// --- Visual System ---
function visualizeAttack(attacker, target, type, callback) {
    const startEl = document.getElementById(attacker.id);
    const endEl = document.getElementById(target.id);
    
    // Lunge animation
    startEl.style.transform = attacker.side === 'player' ? "translateX(30px)" : "translateX(-30px)";
    setTimeout(() => startEl.style.transform = "translateX(0)", 300);

    if (type === 'heal') {
        setTimeout(callback, 500);
        return;
    }

    const projectile = document.createElement('div');
    projectile.className = `projectile ${attacker.role === 'mage' ? 'fireball' : 'arrow'}`;
    
    // Special projectile for melee
    if(type === 'special' && (attacker.role === 'warrior' || attacker.role === 'tank')) {
         projectile.style.display = 'none'; // Instant hit for melee visuals usually
         setTimeout(() => {
             endEl.classList.add('shake');
             setTimeout(() => endEl.classList.remove('shake'), 400);
             callback();
         }, 300);
         return;
    }

    document.body.appendChild(projectile);

    const startRect = startEl.getBoundingClientRect();
    const endRect = endEl.getBoundingClientRect();

    const startX = startRect.left + startRect.width/2;
    const startY = startRect.top + startRect.height/2;
    const endX = endRect.left + endRect.width/2;
    const endY = endRect.top + endRect.height/2;

    projectile.style.left = `${startX}px`;
    projectile.style.top = `${startY}px`;

    // CSS Web Animations API
    const anim = projectile.animate([
        { left: `${startX}px`, top: `${startY}px`, opacity: 1 },
        { left: `${endX}px`, top: `${endY}px`, opacity: 1 }
    ], {
        duration: 400,
        easing: 'cubic-bezier(0.4, 0.0, 0.2, 1)'
    });

    anim.onfinish = () => {
        projectile.remove();
        endEl.classList.add('shake');
        setTimeout(() => endEl.classList.remove('shake'), 400);
        callback();
    };
}

function showFloatingText(elementId, text, type) {
    const el = document.getElementById(elementId);
    const float = document.createElement('div');
    float.className = `damage-text ${type}`;
    float.innerText = text;
    
    const rect = el.getBoundingClientRect();
    // Random jitter
    const jitter = (Math.random() * 40) - 20;
    
    float.style.left = `${rect.left + rect.width/2 + jitter}px`;
    float.style.top = `${rect.top}px`;
    
    document.body.appendChild(float);
    setTimeout(() => float.remove(), 1200);
}

function updateCardStats(char) {
    const card = document.getElementById(char.id);
    const bar = card.querySelector('.hp-bar');
    const txt = card.querySelector('.hp-text');
    
    const pct = (char.currentHp / char.hp) * 100;
    bar.style.width = `${pct}%`;
    txt.innerText = `${char.currentHp} / ${char.hp}`;
    
    if (pct < 30) {
        bar.classList.add('low');
        bar.classList.remove('medium');
    } else if (pct < 60) {
        bar.classList.add('medium');
        bar.classList.remove('low');
    } else {
        bar.classList.remove('low', 'medium');
    }
}

function handleDeath(char) {
    const card = document.getElementById(char.id);
    card.classList.add('dead');
    log(`${char.name} has fallen!`);
}

function log(msg) {
    const box = document.getElementById('battle-log');
    const line = document.createElement('div');
    line.className = 'log-entry';
    line.innerHTML = `<span class="log-time">${new Date().toLocaleTimeString('en-US', {hour12: false, hour: "numeric", minute: "numeric", second: "numeric"})}</span> ${msg}`;
    box.prepend(line);
}

function endGame(victory) {
    const modal = document.getElementById('game-result');
    const title = document.getElementById('result-title');
    const msg = document.getElementById('result-message');
    
    title.innerText = victory ? "VICTORY" : "DEFEAT";
    title.className = victory ? "victory-text" : "defeat-text";
    msg.innerText = victory 
        ? "Your vanguard has triumphed over the darkness!" 
        : "Your party has fallen. Re-strategize and try again.";
    
    modal.classList.add('active');
}

function toggleLog() {
    const overlay = document.querySelector('.battle-log-overlay');
    overlay.classList.toggle('minimized');
}

init();