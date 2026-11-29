let currentQuestion = 0;
let score = 0;
let lastAdRefresh = Date.now();
const AD_COOLDOWN_MS = 15000; // Защита: не обновлять баннеры чаще, чем раз в 15 секунд

const quizContainer = document.getElementById('quiz-content');

function refreshAds() {
    const now = Date.now();
    if (now - lastAdRefresh < AD_COOLDOWN_MS) {
        return; // Слишком быстрый клик, пропускаем обновление рекламы
    }
    lastAdRefresh = now;

    const topAd = document.getElementById('ad-top');
    const bottomAd = document.getElementById('ad-bottom');

    if (topAd) {
        topAd.innerHTML = 'Рекламный блок 1 (обновлен)';
        // СЮДА ПОЗЖЕ ВСТАВИТЕ КОД ВЫЗОВА БЛОКА РСЯ №1:
        // Ya.Context.AdvManager.render({ blockId: "R-A-XXXXXX-1", renderTo: "ad-top" });
    }

    if (bottomAd) {
        bottomAd.innerHTML = 'Рекламный блок 2 (обновлен)';
        // СЮДА ПОЗЖЕ ВСТАВИТЕ КОД ВЫЗОВА БЛОКА РСЯ №2:
        // Ya.Context.AdvManager.render({ blockId: "R-A-XXXXXX-2", renderTo: "ad-bottom" });
    }
}

function renderQuestion() {
    const q = quizData[currentQuestion];
    let optionsHtml = '';

    q.options.forEach((opt, index) => {
        optionsHtml += `<button class="option-btn" onclick="checkAnswer(${index}, this)">${opt}</button>`;
    });

    quizContainer.innerHTML = `
        <div class="progress">Вопрос ${currentQuestion + 1} из ${quizData.length}</div>
        <div class="question-text">${q.question}</div>
        <div class="options" id="options-list">${optionsHtml}</div>
        <div class="explanation" id="explanation">${q.explanation}</div>
    `;

    document.getElementById('next-btn').style.display = 'none';
}

function checkAnswer(selectedIndex, btnElement) {
    const q = quizData[currentQuestion];
    const buttons = document.querySelectorAll('.option-btn');
    
    buttons.forEach(btn => btn.disabled = true);

    if (selectedIndex === q.correct) {
        btnElement.classList.add('correct');
        score++;
    } else {
        btnElement.classList.add('wrong');
        buttons[q.correct].classList.add('correct');
    }

    document.getElementById('explanation').style.display = 'block';
    const nextBtn = document.getElementById('next-btn');
    nextBtn.style.display = 'block';
    nextBtn.textContent = (currentQuestion + 1 < quizData.length) ? 'Следующий вопрос' : 'Узнать результат';
}

function nextStep() {
    currentQuestion++;
    refreshAds(); // Обновляем баннеры при переходе к следующему экрану

    if (currentQuestion < quizData.length) {
        renderQuestion();
    } else {
        showResult();
    }
}

function showResult() {
    // СЮДА ПОЗЖЕ МОЖНО ДОБАВИТЬ ВЫЗОВ ПОЛНОЭКРАННОГО БАННЕРА РСЯ (Fullscreen)
    document.getElementById('next-btn').style.display = 'none';
    quizContainer.innerHTML = `
        <h2>Тест завершен!</h2>
        <p style="font-size: 20px; margin: 16px 0;">Ваш результат: <strong>${score} из ${quizData.length}</strong></p>
        <button class="btn-primary" onclick="copyLink()">Поделиться тестом с друзьями</button>
        <a href="/index.html" class="btn-primary" style="background: #555; margin-top: 10px;">Выбрать другой тест</a>
    `;
}

function copyLink() {
    navigator.clipboard.writeText(window.location.href);
    alert('Ссылка на тест скопирована!');
}

// Запуск первого вопроса при загрузке страницы
renderQuestion();
