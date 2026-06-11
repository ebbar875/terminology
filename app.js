// ===== DATA MANAGEMENT =====
let flashcardSets = [];
let currentStudySet = null;
let currentStudyCards = [];
let currentCardIndex = 0;
let testsCompleted = 0;
let testAnswers = [];

// Load data from localStorage on page load
function loadData() {
    const saved = localStorage.getItem('flashcardSets');
    if (saved) {
        flashcardSets = JSON.parse(saved);
    }
    const savedTests = localStorage.getItem('testsCompleted');
    if (savedTests) {
        testsCompleted = JSON.parse(savedTests);
    }
    updateDashboard();
}

// Save data to localStorage
function saveData() {
    localStorage.setItem('flashcardSets', JSON.stringify(flashcardSets));
    localStorage.setItem('testsCompleted', JSON.stringify(testsCompleted));
}

// ===== NAVIGATION =====
document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        const section = e.target.dataset.section;
        goToSection(section);
    });
});

function goToSection(sectionName) {
    // Hide all sections
    document.querySelectorAll('.section').forEach(section => {
        section.classList.remove('active');
    });

    // Remove active class from nav buttons
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
    });

    // Show selected section
    const section = document.getElementById(sectionName);
    if (section) {
        section.classList.add('active');
        document.querySelector(`[data-section="${sectionName}"]`).classList.add('active');

        // Initialize section-specific content
        if (sectionName === 'sets') {
            displaySets();
        } else if (sectionName === 'study') {
            initializeStudy();
        } else if (sectionName === 'test') {
            initializeTest();
        } else if (sectionName === 'dashboard') {
            updateDashboard();
        }
    }
}

// ===== DASHBOARD =====
function updateDashboard() {
    let totalCards = 0;
    let starredCards = 0;

    flashcardSets.forEach(set => {
        totalCards += set.cards.length;
        starredCards += set.cards.filter(card => card.starred).length;
    });

    document.getElementById('totalSets').textContent = flashcardSets.length;
    document.getElementById('totalCards').textContent = totalCards;
    document.getElementById('starredCards').textContent = starredCards;
    document.getElementById('testsCompleted').textContent = testsCompleted;
}

// ===== SETS MANAGEMENT =====
function displaySets() {
    const setsList = document.getElementById('setsList');
    setsList.innerHTML = '';

    if (flashcardSets.length === 0) {
        setsList.innerHTML = '<div class="no-cards"><p>No sets created yet. Create your first set!</p></div>';
        return;
    }

    flashcardSets.forEach((set, index) => {
        const starredCount = set.cards.filter(card => card.starred).length;
        const card = document.createElement('div');
        card.className = 'set-card';
        card.innerHTML = `
            <div class="set-card-title">${set.name}</div>
            <div class="set-card-description">${set.description || 'No description'}</div>
            <div class="set-card-info">
                <span>📚 ${set.cards.length} cards</span>
                <span>⭐ ${starredCount} starred</span>
            </div>
            <div class="set-card-actions">
                <button class="btn btn-primary" onclick="editSet(${index})">Edit</button>
                <button class="btn btn-outline" onclick="deleteSet(${index})">Delete</button>
            </div>
        `;
        setsList.appendChild(card);
    });
}

function showCreateSetModal() {
    document.getElementById('setId').value = '';
    document.getElementById('setName').value = '';
    document.getElementById('setDescription').value = '';
    document.getElementById('setModalTitle').textContent = 'Create New Set';
    document.getElementById('cardsContainer').innerHTML = '';
    addCardToSet();
    addCardToSet();
    document.getElementById('setModal').classList.remove('hidden');
}

function editSet(index) {
    const set = flashcardSets[index];
    document.getElementById('setId').value = index;
    document.getElementById('setName').value = set.name;
    document.getElementById('setDescription').value = set.description || '';
    document.getElementById('setModalTitle').textContent = 'Edit Set';

    const cardsContainer = document.getElementById('cardsContainer');
    cardsContainer.innerHTML = '';
    set.cards.forEach(card => {
        addCardToSet(card.term, card.definition);
    });

    document.getElementById('setModal').classList.remove('hidden');
}

function addCardToSet(term = '', definition = '') {
    const cardsContainer = document.getElementById('cardsContainer');
    const cardId = Date.now() + Math.random();
    const cardDiv = document.createElement('div');
    cardDiv.className = 'card-input-group';
    cardDiv.innerHTML = `
        <input type="text" placeholder="Term" value="${term}" class="card-term" data-card-id="${cardId}">
        <input type="text" placeholder="Definition/Answer" value="${definition}" class="card-definition" data-card-id="${cardId}">
        <button type="button" class="remove-card-btn" onclick="this.parentElement.remove()">Remove Card</button>
    `;
    cardsContainer.appendChild(cardDiv);
}

function closeSetModal() {
    document.getElementById('setModal').classList.add('hidden');
}

function saveSet() {
    const setId = document.getElementById('setId').value;
    const name = document.getElementById('setName').value.trim();
    const description = document.getElementById('setDescription').value.trim();

    if (!name) {
        alert('Please enter a set name');
        return;
    }

    const cards = [];
    document.querySelectorAll('.card-input-group').forEach(group => {
        const term = group.querySelector('.card-term').value.trim();
        const definition = group.querySelector('.card-definition').value.trim();
        if (term && definition) {
            cards.push({ term, definition, starred: false });
        }
    });

    if (cards.length === 0) {
        alert('Please add at least one card');
        return;
    }

    if (setId) {
        // Edit existing set
        const index = parseInt(setId);
        flashcardSets[index].name = name;
        flashcardSets[index].description = description;
        flashcardSets[index].cards = cards;
    } else {
        // Create new set
        flashcardSets.push({
            id: Date.now(),
            name,
            description,
            cards
        });
    }

    saveData();
    closeSetModal();
    displaySets();
    updateDashboard();
}

function deleteSet(index) {
    if (confirm('Are you sure you want to delete this set?')) {
        flashcardSets.splice(index, 1);
        saveData();
        displaySets();
        updateDashboard();
    }
}

// ===== STUDY MODE =====
function initializeStudy() {
    const setSelectList = document.getElementById('setSelectList');
    setSelectList.innerHTML = '';

    flashcardSets.forEach((set, index) => {
        const label = document.createElement('label');
        label.className = 'checkbox-label';
        label.innerHTML = `
            <input type="checkbox" data-set-index="${index}" onchange="updateStudyCards()">
            <span>${set.name} (${set.cards.length})</span>
        `;
        setSelectList.appendChild(label);
    });

    if (flashcardSets.length === 0) {
        document.getElementById('studyContent').innerHTML = '<div class="no-cards"><p>No flashcard sets. Create one to get started!</p></div>';
    }
}

function updateStudyCards() {
    const selectedSets = [];
    document.querySelectorAll('#setSelectList input:checked').forEach(checkbox => {
        selectedSets.push(parseInt(checkbox.dataset.setIndex));
    });

    if (selectedSets.length === 0) {
        document.getElementById('flashcardContainer').classList.add('hidden');
        document.getElementById('studyContent').innerHTML = '<div class="no-cards"><p>Select a set to study</p></div>';
        return;
    }

    currentStudyCards = [];
    selectedSets.forEach(setIndex => {
        const set = flashcardSets[setIndex];
        let cards = [...set.cards];

        // Filter for starred only
        if (document.getElementById('starredOnly').checked) {
            cards = cards.filter(card => card.starred);
        }

        currentStudyCards.push(...cards);
    });

    if (currentStudyCards.length === 0) {
        document.getElementById('flashcardContainer').classList.add('hidden');
        document.getElementById('studyContent').innerHTML = '<div class="no-cards"><p>No cards match your filters</p></div>';
        return;
    }

    // Shuffle if enabled
    if (document.getElementById('shuffleCards').checked) {
        currentStudyCards = shuffleArray(currentStudyCards);
    }

    currentCardIndex = 0;
    displayStudyCard();
    document.getElementById('flashcardContainer').classList.remove('hidden');
    document.getElementById('studyContent').style.display = 'none';
}

function displayStudyCard() {
    const card = currentStudyCards[currentCardIndex];
    const startWith = document.querySelector('input[name="startWith"]:checked').value;

    // Reset flip
    document.getElementById('flashcard').classList.remove('flipped');

    if (startWith === 'definition') {
        document.getElementById('cardLabel').textContent = 'Definition';
        document.getElementById('cardContent').textContent = card.definition;
        document.getElementById('cardDefinition').textContent = card.term;
        document.getElementById('flashcard').classList.add('flipped');
    } else {
        document.getElementById('cardLabel').textContent = 'Term';
        document.getElementById('cardContent').textContent = card.term;
        document.getElementById('cardDefinition').textContent = card.definition;
    }

    // Update progress
    document.getElementById('cardCount').textContent = `${currentCardIndex + 1}/${currentStudyCards.length}`;
    const progress = ((currentCardIndex + 1) / currentStudyCards.length) * 100;
    document.getElementById('progressFill').style.width = progress + '%';

    // Update star button
    updateStarButton();
}

function flipCard() {
    document.getElementById('flashcard').classList.toggle('flipped');
}

function nextCard() {
    if (currentCardIndex < currentStudyCards.length - 1) {
        currentCardIndex++;
        displayStudyCard();
    }
}

function previousCard() {
    if (currentCardIndex > 0) {
        currentCardIndex--;
        displayStudyCard();
    }
}

function toggleStar() {
    // Find the actual card in the original set and toggle its starred property
    const card = currentStudyCards[currentCardIndex];
    
    flashcardSets.forEach(set => {
        const foundCard = set.cards.find(c => c.term === card.term && c.definition === card.definition);
        if (foundCard) {
            foundCard.starred = !foundCard.starred;
            // Update the card in currentStudyCards for UI purposes
            card.starred = foundCard.starred;
        }
    });

    saveData();
    updateStarButton();
    updateDashboard();
}

function updateStarButton() {
    const card = currentStudyCards[currentCardIndex];
    const starBtn = document.getElementById('starBtn');
    if (card.starred) {
        starBtn.classList.add('starred');
        starBtn.textContent = '★ Starred';
    } else {
        starBtn.classList.remove('starred');
        starBtn.textContent = '☆ Star';
    }
}

function exitStudy() {
    document.getElementById('flashcardContainer').classList.add('hidden');
    document.getElementById('studyContent').style.display = 'block';
}

function studyStarredOnly() {
    goToSection('study');
    setTimeout(() => {
        // Check starred only
        document.getElementById('starredOnly').checked = true;
        // Select all sets
        document.querySelectorAll('#setSelectList input[type="checkbox"]').forEach(checkbox => {
            checkbox.checked = true;
        });
        updateStudyCards();
    }, 100);
}

// ===== TEST MODE =====
function initializeTest() {
    const testSetSelectList = document.getElementById('testSetSelectList');
    testSetSelectList.innerHTML = '';

    flashcardSets.forEach((set, index) => {
        const label = document.createElement('label');
        label.className = 'checkbox-label';
        label.innerHTML = `
            <input type="checkbox" data-set-index="${index}" checked>
            <span>${set.name}</span>
        `;
        testSetSelectList.appendChild(label);
    });
}

function startTest() {
    const selectedSets = [];
    document.querySelectorAll('#testSetSelectList input:checked').forEach(checkbox => {
        selectedSets.push(parseInt(checkbox.dataset.setIndex));
    });

    if (selectedSets.length === 0) {
        alert('Please select at least one set');
        return;
    }

    let testCards = [];
    selectedSets.forEach(setIndex => {
        const set = flashcardSets[setIndex];
        let cards = [...set.cards];

        // Filter for starred only
        if (document.getElementById('testStarredOnly').checked) {
            cards = cards.filter(card => card.starred);
        }

        testCards.push(...cards);
    });

    if (testCards.length === 0) {
        alert('No cards match your filters');
        return;
    }

    // Shuffle
    testCards = shuffleArray(testCards);

    // Limit to requested number
    const testCount = Math.min(parseInt(document.getElementById('testCount').value), testCards.length);
    testCards = testCards.slice(0, testCount);

    testAnswers = new Array(testCount).fill(null);

    // Generate test questions
    const testType = document.querySelector('input[name="testType"]:checked').value;
    displayTestQuestions(testCards, testType);

    document.getElementById('testSetup').style.display = 'none';
    document.getElementById('testContent').classList.remove('hidden');
    document.getElementById('testContent').style.display = 'block';
}

function displayTestQuestions(cards, testType) {
    const testContent = document.getElementById('testContent');
    testContent.innerHTML = '';

    cards.forEach((card, index) => {
        const questionDiv = document.createElement('div');
        questionDiv.className = 'test-question';

        if (testType === 'multiple') {
            // Generate wrong answers
            const allAnswers = cards.map(c => c.definition);
            const shuffledAnswers = shuffleArray(allAnswers).slice(0, 3);
            
            if (!shuffledAnswers.includes(card.definition)) {
                shuffledAnswers[Math.floor(Math.random() * 3)] = card.definition;
            }

            const options = shuffleArray([...new Set(shuffledAnswers)]);

            questionDiv.innerHTML = `
                <div class="test-question-number">Question ${index + 1} of ${cards.length}</div>
                <div class="test-question-text">${card.term}</div>
                <div class="test-options">
                    ${options.map((option, optIndex) => `
                        <label class="test-option">
                            <input type="radio" name="question-${index}" value="${option}" data-question-index="${index}" onchange="recordAnswer(${index}, this.value)">
                            ${option}
                        </label>
                    `).join('')}
                </div>
            `;
        } else {
            // Fill in the blank
            questionDiv.innerHTML = `
                <div class="test-question-number">Question ${index + 1} of ${cards.length}</div>
                <div class="test-question-text">${card.term}</div>
                <input type="text" class="fill-blank-input" data-question-index="${index}" placeholder="Type your answer..." onchange="recordAnswer(${index}, this.value)">
            `;
        }

        testContent.appendChild(questionDiv);
    });

    // Add submit button
    const submitBtn = document.createElement('button');
    submitBtn.className = 'btn btn-primary btn-large';
    submitBtn.textContent = 'Submit Test';
    submitBtn.onclick = () => submitTest(cards, testType);
    testContent.appendChild(submitBtn);
}

function recordAnswer(questionIndex, answer) {
    testAnswers[questionIndex] = answer;
}

function submitTest(cards, testType) {
    let correct = 0;

    cards.forEach((card, index) => {
        const userAnswer = testAnswers[index];
        if (!userAnswer) return;

        if (testType === 'multiple') {
            if (userAnswer === card.definition) {
                correct++;
            }
        } else {
            // Case-insensitive comparison for fill in the blank
            if (userAnswer.toLowerCase().trim() === card.definition.toLowerCase().trim()) {
                correct++;
            }
        }
    });

    const accuracy = Math.round((correct / cards.length) * 100);

    displayTestResults(correct, cards.length, accuracy);
}

function displayTestResults(correct, total, accuracy) {
    testsCompleted++;
    saveData();

    const resultsDiv = document.getElementById('testResults');
    resultsDiv.classList.add('active');
    document.getElementById('testContent').classList.add('hidden');

    document.getElementById('accuracyScore').textContent = accuracy + '%';
    document.getElementById('accuracyDetails').textContent = `${correct}/${total} Correct`;

    let message = '';
    if (accuracy === 100) {
        message = '🎉 Perfect Score! You\'re a master!';
    } else if (accuracy >= 90) {
        message = '🌟 Excellent work! Outstanding performance!';
    } else if (accuracy >= 80) {
        message = '👏 Great job! Keep up the good work!';
    } else if (accuracy >= 70) {
        message = '📚 Good effort! Keep practicing!';
    } else if (accuracy >= 60) {
        message = '💪 Getting there! Review and try again!';
    } else {
        message = '📖 Keep studying! You\'ll improve with practice!';
    }

    document.getElementById('resultsMessage').textContent = message;

    // Trigger fireworks if 90% or above
    if (accuracy >= 90) {
        triggerFireworks();
    }
}

function resetTest() {
    document.getElementById('testSetup').style.display = 'block';
    document.getElementById('testContent').classList.add('hidden');
    document.getElementById('testResults').classList.remove('active');
    testAnswers = [];
    updateDashboard();
}

// ===== UTILITY FUNCTIONS =====
function shuffleArray(array) {
    const newArray = [...array];
    for (let i = newArray.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }
    return newArray;
}

// ===== FIREWORKS =====
class Particle {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.vx = (Math.random() - 0.5) * 12;
        this.vy = (Math.random() - 0.5) * 12 - 3;
        this.life = 1;
        this.size = Math.random() * 4 + 2;
        this.color = this.randomColor();
    }

    randomColor() {
        const colors = ['#FFD700', '#87CEEB', '#FFB6C1', '#98D8C8', '#F7DC6F'];
        return colors[Math.floor(Math.random() * colors.length)];
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vy += 0.2; // gravity
        this.life -= 0.015;
    }

    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.life;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

let particles = [];
const canvas = document.getElementById('fireworksCanvas');
const ctx = canvas.getContext('2d');

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

window.addEventListener('resize', () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
});

function triggerFireworks() {
    // Create multiple bursts
    for (let burst = 0; burst < 8; burst++) {
        setTimeout(() => {
            const x = Math.random() * canvas.width;
            const y = Math.random() * canvas.height * 0.5;

            for (let i = 0; i < 30; i++) {
                particles.push(new Particle(x, y));
            }
        }, burst * 150);
    }
}

function animateFireworks() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (let i = particles.length - 1; i >= 0; i--) {
        particles[i].update();
        particles[i].draw(ctx);

        if (particles[i].life <= 0) {
            particles.splice(i, 1);
        }
    }

    if (particles.length > 0) {
        requestAnimationFrame(animateFireworks);
    }
}

// Start animation loop
function startAnimationLoop() {
    if (particles.length > 0) {
        animateFireworks();
    } else {
        requestAnimationFrame(startAnimationLoop);
    }
}

startAnimationLoop();

// Initialize on page load
window.addEventListener('DOMContentLoaded', loadData);