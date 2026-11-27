document.addEventListener('DOMContentLoaded', async () => {
    
    // ==========================================
    // 1. جلب بيانات الامتحان من الداتابيز (بدل الـ Hardcoded)
    // ==========================================
    const materialId = localStorage.getItem('selectedMaterialId');
    const requestedCount = parseInt(localStorage.getItem('quizQuestionsCount')) || 5;

    if (!materialId) {
        alert("No subject selected. Redirecting to dashboard...");
        window.location.href = 'dashboard.html';
        return;
    }

    let quizData = [];
    let attemptId = null; 
    
    document.getElementById('question-text').textContent = "Loading questions from database...";

    try {
        const res = await fetch('../../BackEnd/quiz/generate_quiz.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                material_id: parseInt(materialId), 
                count: requestedCount 
            })
        });
        
        const data = await res.json();
        
        if (!data.success) {
            alert(data.message || "No questions available for this subject yet.");
            window.location.href = 'quiz.html';
            return;
        }

        attemptId = data.data.attempt_id;
        
        // ترتيب البيانات عشان تناسب الـ Frontend بتاعنا
        quizData = data.data.questions.map(q => ({
            question_id: q.question_id,
            question: q.question_text,
            // بنخزن الاختيارات كـ objects عشان نحتاج الـ ID بتاعها وقت التسليم
            options: q.options, // {option_id, option_text, option_label}
            correctAnswer: null // مش بنعرفها في الـ Frontend (أمان)
        }));

    } catch (err) {
        console.error(err);
        alert("Connection error. Could not load questions.");
        window.location.href = 'quiz.html';
        return;
    }

    // ==========================================
    // 2. المتغيرات الأساسية وعرض الأسئلة
    // ==========================================
    let currentIndex = 0;
    let userAnswers = new Array(quizData.length).fill(null);
    
    const questionText = document.getElementById('question-text');
    const optionsContainer = document.getElementById('options-container');
    const sidebarList = document.getElementById('sidebar-list');
    const currentQBadge = document.getElementById('current-q-badge');
    const progressFill = document.getElementById('progress-fill');
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    document.getElementById('total-questions-badge').textContent = `(${quizData.length})`;

    function loadQuestion(index) {
        const canvas = document.getElementById('drawingCanvas');
        if(canvas) canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);

        currentQBadge.textContent = `Q${index + 1}`;
        progressFill.style.width = `${((index + 1) / quizData.length) * 100}%`;
        questionText.textContent = quizData[index].question;
        optionsContainer.innerHTML = '';

        quizData[index].options.forEach((opt) => {
            const label = document.createElement('label');
            label.className = 'option';
            // بنقارن الـ option_id اللي اتخزن في userAnswers
            const isChecked = userAnswers[index] === opt.option_id ? 'checked' : '';
            label.innerHTML = `
                <input type="radio" name="q" value="${opt.option_id}" ${isChecked}>
                <span class="custom-radio"></span>
                <span class="option-text">${opt.option_label}. ${opt.option_text}</span>
            `;
            optionsContainer.appendChild(label);
            
            label.querySelector('input').addEventListener('change', (e) => {
                userAnswers[index] = parseInt(e.target.value); // بنخزن الـ option_id (رقم)
                markSidebarAnswered(index);
            });
        });

        updateSidebar(index);
        prevBtn.disabled = index === 0;
        nextBtn.innerHTML = index === quizData.length - 1 ? `Finish <i class="fa-solid fa-check"></i>` : `Next Question <i class="fa-solid fa-arrow-right"></i>`;
    }

    function buildSidebar() {
        sidebarList.innerHTML = '';
        quizData.forEach((_, i) => {
            const li = document.createElement('li');
            li.innerHTML = `<div class="q-left"><div class="q-dot"></div><span class="q-num">Q${i + 1}</span></div><i class="fa-regular fa-circle check-mark"></i>`;
            li.addEventListener('click', () => { currentIndex = i; loadQuestion(currentIndex); });
            sidebarList.appendChild(li);
        });
    }

    function updateSidebar(activeIndex) {
        sidebarList.querySelectorAll('li').forEach((item, i) => { 
            if (i === activeIndex) item.classList.add('active'); 
            else item.classList.remove('active'); 
        });
    }

    function markSidebarAnswered(index) {
        const item = sidebarList.querySelectorAll('li')[index];
        item.classList.add('answered');
        const icon = item.querySelector('.check-mark');
        icon.classList.remove('fa-regular', 'fa-circle');
        icon.classList.add('fa-solid', 'fa-circle-check');
    }

    // ==========================================
    // 3. تسليم الامتحان وحساب الدرجة
    // ==========================================
    async function finishQuiz() {
        clearInterval(timerInterval);
        
        const submitAnswers = quizData.map((q, i) => ({
            question_id: q.question_id,
            selected_option_id: userAnswers[i] // لو مفيش إجابة هتكون null
        }));

        nextBtn.innerHTML = 'Submitting...';
        nextBtn.disabled = true;

        try {
            const res = await fetch('../../BackEnd/quiz/submit_quiz.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    attempt_id: attemptId,
                    answers: submitAnswers
                })
            });
            const data = await res.json();
            
            if (data.success) {
                // حفظ النتيجة للـ Results Page
                localStorage.setItem('quizScore', data.data.correct_answers);
                localStorage.setItem('quizTotal', data.data.total_questions);
                localStorage.setItem('quizPercentage', data.data.score);
                localStorage.setItem('quizWrong', data.data.wrong_answers);
                window.location.href = 'results.html';
            } else {
                alert("Error submitting quiz: " + data.message);
                nextBtn.innerHTML = `Finish <i class="fa-solid fa-check"></i>`;
                nextBtn.disabled = false;
            }
        } catch (err) {
            console.error(err);
            alert("Connection error during submission.");
            nextBtn.innerHTML = `Finish <i class="fa-solid fa-check"></i>`;
            nextBtn.disabled = false;
        }
    }

    // أزرار التنقل
    nextBtn.addEventListener('click', () => { 
        if (currentIndex < quizData.length - 1) { 
            currentIndex++; 
            loadQuestion(currentIndex); 
        } else {
            // تأكيد قبل التسليم
            if(confirm("Are you sure you want to finish and submit the quiz?")) {
                finishQuiz(); 
            }
        } 
    });
    prevBtn.addEventListener('click', () => { if (currentIndex > 0) { currentIndex--; loadQuestion(currentIndex); } });

    // ==========================================
    // 4. الساعة (Timer)
    // ==========================================
    let savedTime = localStorage.getItem('quizTime');
    let timeInSeconds = (savedTime ? parseInt(savedTime) : 20) * 60; 
    const timeDisplay = document.getElementById('time-display');
    let timerInterval;
    
    function updateTimer() {
        const m = Math.floor(timeInSeconds / 60), s = timeInSeconds % 60;
        timeDisplay.textContent = `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
        if (timeInSeconds > 0) timeInSeconds--; 
        else { 
            clearInterval(timerInterval); 
            alert("Time is up! Submitting your answers...");
            finishQuiz(); 
        }
    }
    updateTimer(); timerInterval = setInterval(updateTimer, 1000);

    // ==========================================
    // 5. الأدوات (الرسم الناعم)
    // ==========================================
    const canvas = document.getElementById('drawingCanvas');
    const ctx = canvas.getContext('2d');
    const mainContent = document.querySelector('.main-content'); 
    
    const dpr = window.devicePixelRatio || 1;
    canvas.width = mainContent.offsetWidth * dpr;
    canvas.height = mainContent.offsetHeight * dpr;
    canvas.style.width = mainContent.offsetWidth + 'px';
    canvas.style.height = mainContent.offsetHeight + 'px';
    ctx.scale(dpr, dpr);

    let isDrawing = false;
    let currentTool = '';
    let lastX = 0;
    let lastY = 0;

    document.querySelectorAll('.tool-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            let tool = btn.getAttribute('data-tool');
            if (tool === 'note') { createStickyNote(); return; }

            if (currentTool === tool) {
                currentTool = '';
                canvas.style.pointerEvents = 'none'; 
                canvas.classList.remove('active-tool');
                document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
            } else {
                currentTool = tool;
                canvas.style.pointerEvents = 'auto'; 
                canvas.classList.add('active-tool');
                document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active'); 

                ctx.beginPath(); 
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.globalCompositeOperation = 'source-over';

                if (currentTool === 'pen') {
                    ctx.strokeStyle = '#0b1535'; 
                    ctx.lineWidth = 2; 
                } else if (currentTool === 'highlighter') {
                    ctx.strokeStyle = '#ffeb3b'; 
                    ctx.lineWidth = 20;
                } else if (currentTool === 'eraser') {
                    ctx.globalCompositeOperation = 'destination-out'; 
                    ctx.strokeStyle = 'rgba(0,0,0,1)'; 
                    ctx.lineWidth = 30;
                }
            }
        });
    });

    canvas.addEventListener('mousedown', (e) => {
        if (!currentTool) return;
        isDrawing = true;
        const rect = canvas.getBoundingClientRect();
        lastX = e.clientX - rect.left;
        lastY = e.clientY - rect.top;
        ctx.beginPath();
        ctx.moveTo(lastX, lastY);
        e.preventDefault();
    });

    canvas.addEventListener('mousemove', (e) => {
        if (!isDrawing || !currentTool) return;
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        ctx.lineTo(x, y);
        ctx.stroke();
        lastX = x;
        lastY = y;
    });

    canvas.addEventListener('mouseup', () => { isDrawing = false; ctx.beginPath(); });
    canvas.addEventListener('mouseout', () => { isDrawing = false; ctx.beginPath(); });

    function createStickyNote() {
        const note = document.createElement('div'); note.className = 'sticky-note';
        note.innerHTML = `<div class="note-header"><span>Note</span><button class="note-close">&times;</button></div><textarea placeholder="Type your note here..."></textarea>`;
        document.querySelector('.quiz-card').appendChild(note);
        note.querySelector('.note-close').addEventListener('click', () => note.remove());
        const header = note.querySelector('.note-header'); 
        let isDragging = false; let offsetX, offsetY;
        header.addEventListener('mousedown', (e) => { isDragging = true; offsetX = e.clientX - note.getBoundingClientRect().left; offsetY = e.clientY - note.getBoundingClientRect().top; e.stopPropagation(); });
        document.addEventListener('mousemove', (e) => { if (isDragging) { note.style.left = (e.clientX - offsetX) + 'px'; note.style.top = (e.clientY - offsetY) + 'px'; } });
        document.addEventListener('mouseup', () => isDragging = false);
    }

    // ==========================================
    // 6. التشغيل
    // ==========================================
    buildSidebar(); 
    loadQuestion(0);
});