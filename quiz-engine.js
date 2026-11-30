document.addEventListener("DOMContentLoaded", () => {
    if (typeof QUIZ_DATA === "undefined" || !Array.isArray(QUIZ_DATA)) {
        console.error("Массив QUIZ_DATA не найден на странице!");
        return;
    }

    // Ссылка на ваш веб-скрипт Google Таблицы:
    const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyak2AeD15eNLF_m-LhjENDOxStgt088gbiUmJ3ZrT3t0-d3k2_ehSmFsDEjU03fWXz/exec";

    let currentQuestionIndex = 0;
    let score = 0;
    let studentInfo = "";
    
    // Таймеры для защиты от частого обновления рекламы (15 сек)
    let lastMainAdRefreshTime = 0;
    let lastFooterAdRefreshTime = 0;
    let footerAdsInViewport = false; // Видит ли пользователь сейчас низ страницы
    const AD_COOLDOWN_MS = 15000;

    // Элементы интерфейса
    const startBox = document.getElementById("start-box");
    const studentInput = document.getElementById("student-input");
    const inputError = document.getElementById("input-error");
    const startBtn = document.getElementById("start-btn");

    const quizBox = document.getElementById("quiz-box");
    const resultBox = document.getElementById("result-box");
    const progressEl = document.getElementById("progress");
    const questionEl = document.getElementById("question-text");
    const optionsEl = document.getElementById("options-container");
    const nextBtn = document.getElementById("next-btn");
    const scoreTextEl = document.getElementById("score-text");
    const saveStatusEl = document.getElementById("save-status");
    const shareBtn = document.getElementById("share-btn");

    // 1. Рендер конкретных рекламных блоков
    function renderAdSlot(containerId, blockIdPlaceholder) {
        const container = document.getElementById(containerId);
        if (!container) return;
        
        container.innerHTML = "";
        
        /* =================================================================
           МЕСТО ДЛЯ ВСТАВКИ КОДА РСЯ ДЛЯ КОНКРЕТНОГО БЛОКА:
           
           window.yaContextCb.push(() => {
               Ya.Context.AdvManager.render({
                   "blockId": blockIdPlaceholder, // Замените на реальный ID блока РСЯ
                   "renderTo": containerId
               });
           });
        ================================================================= */

        // Временная заглушка (удалить после подключения РСЯ)
        container.innerHTML = `<span>Реклама #${containerId} (${new Date().toLocaleTimeString()})</span>`;
    }

    // 2. Обновление верхнего и среднего баннеров (#ad-top и #ad-bottom)
    function refreshAds(force = false) {
        const now = Date.now();
        if (!force && (now - lastMainAdRefreshTime < AD_COOLDOWN_MS)) {
            return;
        }
        lastMainAdRefreshTime = now;

        renderAdSlot("ad-top", "R-A-XXXXXX-1");
        renderAdSlot("ad-bottom", "R-A-XXXXXX-2");

        // Если пользователь в этот момент смотрит на нижние баннеры — обновим и их
        if (footerAdsInViewport) {
            refreshFooterAds(force);
        }
    }

    // 3. Обновление нижних баннеров (#ad-footer-1 и #ad-footer-2)
    function refreshFooterAds(force = false) {
        const now = Date.now();
        if (!force && (now - lastFooterAdRefreshTime < AD_COOLDOWN_MS)) {
            return;
        }
        lastFooterAdRefreshTime = now;

        renderAdSlot("ad-footer-1", "R-A-XXXXXX-3");
        renderAdSlot("ad-footer-2", "R-A-XXXXXX-4");
    }

    // 4. Настройка Lazy Load (ленивой загрузки) для нижних баннеров
    const footerAdsWrapper = document.getElementById("footer-ads-wrapper");
    if (footerAdsWrapper && "IntersectionObserver" in window) {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                footerAdsInViewport = entry.isIntersecting;
                if (entry.isIntersecting) {
                    // Загружаем рекламу только когда пользователь доскроллил до конца
                    refreshFooterAds(lastFooterAdRefreshTime === 0);
                }
            });
        }, {
            rootMargin: "100px" // Начать загрузку за 100px до появления в кадре
        });
        observer.observe(footerAdsWrapper);
    }

    // 5. Обработка старта теста (проверка ФИО и класса)
    startBtn.addEventListener("click", () => {
        const val = studentInput.value.trim();
        if (val.length < 4) {
            inputError.classList.remove("hidden");
            studentInput.focus();
            return;
        }
        inputError.classList.add("hidden");
        studentInfo = val;

        startBox.classList.add("hidden");
        quizBox.classList.remove("hidden");
        renderQuestion();
        refreshAds();
    });

    // 6. Отрисовка вопроса
    function renderQuestion() {
        const currentQ = QUIZ_DATA[currentQuestionIndex];
        
        progressEl.textContent = `Вопрос ${currentQuestionIndex + 1} из ${QUIZ_DATA.length}`;
        questionEl.textContent = currentQ.question;
        optionsEl.innerHTML = "";
        nextBtn.classList.add("hidden");

        currentQ.options.forEach((optionText, index) => {
            const btn = document.createElement("button");
            btn.className = "option-btn";
            btn.textContent = optionText;
            btn.addEventListener("click", () => handleAnswer(index, btn));
            optionsEl.appendChild(btn);
        });
    }

    // 7. Проверка ответа
    function handleAnswer(selectedIndex, selectedBtn) {
        const currentQ = QUIZ_DATA[currentQuestionIndex];
        const allButtons = optionsEl.querySelectorAll(".option-btn");

        allButtons.forEach(btn => btn.disabled = true);

        if (selectedIndex === currentQ.correct) {
            selectedBtn.classList.add("correct");
            score++;
        } else {
            selectedBtn.classList.add("wrong");
            allButtons[currentQ.correct].classList.add("correct");
        }

        nextBtn.classList.remove("hidden");
    }

    // 8. Кнопка "Следующий вопрос"
    nextBtn.addEventListener("click", () => {
        currentQuestionIndex++;

        if (currentQuestionIndex < QUIZ_DATA.length) {
            renderQuestion();
            refreshAds();
        } else {
            showResults();
        }
    });

    // 9. Отправка результатов в Google Таблицу
    function sendResultsToGoogle() {
        if (!GOOGLE_SCRIPT_URL || GOOGLE_SCRIPT_URL.includes("ВАШ_ИДЕНТИФИКАТОР")) {
            saveStatusEl.textContent = "Результаты не отправлены (не указана ссылка Google Script).";
            return;
        }

        const payload = {
            student: studentInfo,
            quizTitle: document.querySelector("h1")?.textContent || document.title,
            score: `${score} из ${QUIZ_DATA.length}`
        };

        fetch(GOOGLE_SCRIPT_URL, {
            method: "POST",
            mode: "no-cors", // Позволяет отправлять данные в Google Script без ошибок CORS
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        })
        .then(() => {
            saveStatusEl.textContent = "✓ Результат успешно сохранен в ведомости учителя!";
            saveStatusEl.style.backgroundColor = "#d4edda";
            saveStatusEl.style.color = "#155724";
        })
        .catch(() => {
            saveStatusEl.textContent = "Ошибка при отправке результата. Покажите экран учителю.";
            saveStatusEl.style.backgroundColor = "#f8d7da";
            saveStatusEl.style.color = "#721c24";
        });
    }

    // 10. Финальный экран
    function showResults() {
        quizBox.classList.add("hidden");
        resultBox.classList.remove("hidden");
        scoreTextEl.textContent = `${studentInfo}, ваш результат: ${score} из ${QUIZ_DATA.length}!`;
        
        refreshAds();
        sendResultsToGoogle();
    }

    // Кнопка "Поделиться"
    if (shareBtn) {
        shareBtn.addEventListener("click", () => {
            const shareUrl = window.location.href;
            navigator.clipboard.writeText(shareUrl).then(() => {
                const originalText = shareBtn.textContent;
                shareBtn.textContent = "Ссылка скопирована!";
                setTimeout(() => shareBtn.textContent = originalText, 2500);
            }).catch(() => {
                alert("Скопируйте ссылку: " + shareUrl);
            });
        });
    }

    // Загружаем верхние баннеры при открытии страницы
    refreshAds(true);
});
