document.addEventListener('DOMContentLoaded', () => {
    
    // ==========================================
    // 1. المتغيرات الأساسية
    // ==========================================
    const uploadBox = document.getElementById('uploadBox');
    const fileInput = document.getElementById('adminPdf');
    const uploadText = document.getElementById('uploadText');
    const extractAiBtn = document.getElementById('extractAiBtn');
    
    const questionList = document.getElementById('questionList');
    const qCountDisplay = document.getElementById('q-count');
    let qCount = 0;
    let addedQuestions = []; 

    const levelDropdown = document.getElementById('levelDropdown');
    const majorDropdown = document.getElementById('majorDropdown');
    const subjectDropdown = document.getElementById('subjectDropdown');
    const subjectOptionsList = subjectDropdown.querySelector('.dropdown-options');
    const subjectSelectedText = subjectDropdown.querySelector('.selected-text');
    const courseCodeInput = document.getElementById('courseCodeInput');

    const displayCorrectAnswer = document.getElementById('displayCorrectAnswer');

    // ==========================================
    // 2. كود رفع الملفات (Upload)
    // ==========================================
    uploadBox.addEventListener('click', (e) => {
        if (e.target.id === 'extractAiBtn' || e.target.closest('#extractAiBtn')) return;
        fileInput.click();
    });

    fileInput.addEventListener('change', () => {
        if (fileInput.files.length > 0) {
            uploadText.textContent = fileInput.files[0].name;
            uploadText.style.color = "#28a745";
            extractAiBtn.style.display = 'block';
        } else {
            extractAiBtn.style.display = 'none';
            uploadText.textContent = 'Upload PDF or Image';
            uploadText.style.color = '';
        }
    });

    // ==========================================
    // 3. دوال القوايم المخصصة (Dropdowns)
    // ==========================================
    const dropdowns = document.querySelectorAll('.custom-dropdown');
    dropdowns.forEach(dropdown => {
        dropdown.addEventListener('click', function(e) {
            if(e.target.tagName !== 'LI' && e.target.tagName !== 'INPUT') {
                dropdown.classList.toggle('open');
            }
        });
    });

    document.addEventListener('click', function(e) {
        dropdowns.forEach(dropdown => {
            if (!dropdown.contains(e.target)) dropdown.classList.remove('open');
        });
    });

    async function fetchMaterials() {
        const levelId = levelDropdown.getAttribute('data-value');
        const majorId = majorDropdown.getAttribute('data-value');
        if (!levelId || !majorId) return; 

        subjectSelectedText.textContent = 'Loading...';
        subjectSelectedText.classList.remove('has-value');
        subjectDropdown.removeAttribute('data-value');
        subjectOptionsList.innerHTML = '';
        courseCodeInput.value = '';

        try {
            const url = `../../BackEnd/admin/get_materials_for_admin.php?major_id=${majorId}&level_id=${levelId}`;
            const res = await fetch(url);
            const data = await res.json();

            if (data.success && data.data.materials.length > 0) {
                subjectSelectedText.textContent = 'Select Subject';
                data.data.materials.forEach(m => {
                    const li = document.createElement('li');
                    li.textContent = m.material_name;
                    li.setAttribute('data-id', m.material_id);
                    li.setAttribute('data-code', m.course_code || 'N/A');
                    subjectOptionsList.appendChild(li);
                    
                    li.addEventListener('click', (e) => {
                        e.stopPropagation();
                        subjectSelectedText.textContent = li.textContent;
                        subjectSelectedText.classList.add('has-value');
                        subjectDropdown.setAttribute('data-value', li.getAttribute('data-id'));
                        courseCodeInput.value = li.getAttribute('data-code');
                        subjectDropdown.classList.remove('open');
                    });
                });
            } else {
                subjectSelectedText.textContent = 'No subjects available';
            }
        } catch (err) {
            subjectSelectedText.textContent = 'Error loading data';
        }
    }

    levelDropdown.querySelectorAll('.dropdown-options li').forEach(opt => {
        opt.addEventListener('click', (e) => {
            e.stopPropagation();
            levelDropdown.querySelector('.selected-text').textContent = opt.textContent;
            levelDropdown.querySelector('.selected-text').classList.add('has-value');
            levelDropdown.setAttribute('data-value', opt.getAttribute('data-id'));
            levelDropdown.classList.remove('open');
            fetchMaterials();
        });
    });

    majorDropdown.querySelectorAll('.dropdown-options li').forEach(opt => {
        opt.addEventListener('click', (e) => {
            e.stopPropagation();
            majorDropdown.querySelector('.selected-text').textContent = opt.textContent;
            majorDropdown.querySelector('.selected-text').classList.add('has-value');
            majorDropdown.setAttribute('data-value', opt.getAttribute('data-id'));
            majorDropdown.classList.remove('open');
            fetchMaterials();
        });
    });

    // ==========================================
    // 4. استدعاء الـ AI
    // ==========================================
    extractAiBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        e.preventDefault(); 
        
        if (!fileInput.files.length) return alert('Please select a file first.');
        
        const formData = new FormData();
        formData.append('file', fileInput.files[0]);
        formData.append('lang', 'auto');

        const originalText = extractAiBtn.innerHTML;
        extractAiBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Extracting...';
        extractAiBtn.disabled = true;

        try {
            const res = await fetch('../../BackEnd/admin/extract_ai.php', { method: 'POST', body: formData });
            const data = await res.json();

            if (data.success && data.data.questions.length > 0) {
                window.aiQuestionsQueue = data.data.questions; 
                // إظهار عدد الأسئلة اللي الـ AI طلعها
                alert(`AI Extracted ${window.aiQuestionsQueue.length} questions successfully!`);
                loadNextAiQuestion();
            } else {
                alert(data.message || 'No questions found.');
            }
        } catch (err) {
            console.error(err);
            alert('Error communicating with AI.');
        } finally {
            extractAiBtn.innerHTML = originalText;
            extractAiBtn.disabled = false;
            fileInput.value = '';
            extractAiBtn.style.display = 'none';
            uploadText.textContent = 'Upload PDF or Image';
            uploadText.style.color = '';
        }
    });

    // دالة بتعرض السؤال في الفورم (عشان تختار الإجابة الصح)
    function loadNextAiQuestion() {
        if (!window.aiQuestionsQueue || window.aiQuestionsQueue.length === 0) {
            alert("All AI questions have been loaded into the form!");
            return;
        }

        const q = window.aiQuestionsQueue.shift(); 
        
        document.querySelector('.question-section textarea').value = q.question;
        
        const optRows = document.querySelectorAll('.opt-row');
        optRows.forEach((row, index) => {
            const textInput = row.querySelector('.opt-text');
            const radioBtn = row.querySelector('input[type="radio"]');
            
            if (q.choices[index]) {
                row.style.display = 'flex';
                textInput.value = q.choices[index];
                radioBtn.value = q.choices[index];
                
                if (q.correct_answer === q.choices[index]) {
                    radioBtn.checked = true;
                } else {
                    radioBtn.checked = false;
                }
            } else {
                row.style.display = 'none';
            }
        });

        document.querySelector('.question-section textarea').style.backgroundColor = '#f0eaff';
    }

    // ==========================================
    // 5. إضافة السؤال للقائمة (Add Question)
    // ==========================================
    document.getElementById('addQBtn').addEventListener('click', () => {
        const qText = document.querySelector('.question-section textarea').value.trim();
        const qType = document.querySelector('#typeGroup .active').textContent.trim();
        
        const opts = [];
        const optRows = document.querySelectorAll('.opt-row');
        let correctAnswer = '';

        optRows.forEach(row => {
            if (row.style.display !== 'none') {
                const val = row.querySelector('.opt-text').value.trim();
                const isChecked = row.querySelector('input[type="radio"]').checked;
                if (val) {
                    opts.push(val);
                    if (isChecked) correctAnswer = val;
                }
            }
        });

        if (!qText) return alert('Please enter the question text.');
        if (qType === 'Multiple Choice' && opts.length < 2) return alert('Please add at least 2 options.');
        if (qType === 'Multiple Choice' && !correctAnswer) return alert('Please select the correct answer using the radio button.');

        addedQuestions.push({
            question: qText,
            choices: opts,
            correct_answer: correctAnswer,
            question_type: qType === 'Multiple Choice' ? 'MCQ' : 'TRUE_FALSE'
        });

        renderQuestionsInList();

        // تفريغ الفورم
        document.querySelector('.question-section textarea').value = '';
        document.querySelector('.question-section textarea').style.backgroundColor = '';
        optRows.forEach(row => {
            row.style.display = 'flex';
            row.querySelector('.opt-text').value = '';
            row.querySelector('input[type="radio"]').checked = false;
        });
        displayCorrectAnswer.value = '';

        // عرض السؤال اللي بعده لو موجود
        if (window.aiQuestionsQueue && window.aiQuestionsQueue.length > 0) {
            loadNextAiQuestion();
        }
    });

    // ==========================================
    // 6. عرض الأسئلة في القائمة اليمين (تم حل مشكلة الـ HTML)
    // ==========================================
    function renderQuestionsInList() {
        questionList.innerHTML = '';
        qCount = addedQuestions.length;
        qCountDisplay.textContent = qCount;

        if (qCount === 0) {
            questionList.innerHTML = `
                <div class="empty-state">
                    <i class="fa-solid fa-file-circle-plus"></i>
                    <h4>No Questions Added Yet</h4>
                    <p>Upload a file or add questions to see them there.</p>
                </div>
            `;
            questionList.style.justifyContent = 'center';
            return;
        }

        questionList.style.justifyContent = 'flex-start';
        addedQuestions.forEach((q, index) => {
            const newCard = document.createElement('div');
            newCard.style.cssText = `
                width: 100%; background: #faf9fe; border: 1px solid #e5dbff;
                border-radius: 10px; padding: 15px; margin-bottom: 10px;
                text-align: left; display: flex; justify-content: space-between; align-items: center;
            `;

            // ✨ التعديل هنا: استخدمنا عناصر DOM وخزنا النص بـ textContent عشان نمنع الـ HTML Injection
            const textContainer = document.createElement('div');
            textContainer.style.maxWidth = '85%';

            const titleSpan = document.createElement('span');
            titleSpan.style.cssText = 'font-weight: 600; color: #0b1535; font-size: 13px; display: block; margin-bottom: 5px;';
            // textContent بتخلي المتصفح يعرض النص زي ما هو حتى لو فيه <style>
            titleSpan.textContent = `Q${index + 1}: ${q.question}`;

            const answerSpan = document.createElement('span');
            answerSpan.style.cssText = 'font-size: 11px; color: #28a745; display: block;';
            answerSpan.textContent = `Ans: ${q.correct_answer}`;

            textContainer.appendChild(titleSpan);
            textContainer.appendChild(answerSpan);

            const delBtn = document.createElement('button');
            delBtn.style.cssText = 'background: none; border: none; color: #dc3545; cursor: pointer; font-size: 16px;';
            delBtn.innerHTML = '<i class="fa-solid fa-trash-can"></i>';
            
            delBtn.addEventListener('click', () => {
                addedQuestions.splice(index, 1);
                renderQuestionsInList();
            });

            newCard.appendChild(textContainer);
            newCard.appendChild(delBtn);
            questionList.appendChild(newCard);
        });
    }

    // ==========================================
    // 7. الحفظ النهائي في الداتابيز
    // ==========================================
    document.getElementById('saveQuestionsBtn').addEventListener('click', async () => {
        const materialId = subjectDropdown.getAttribute('data-value');
        
        if (!materialId) return alert('Please select Level, Major, and Subject first from the top.');
        if (addedQuestions.length === 0) return alert('No questions added to save.');

        const btn = document.getElementById('saveQuestionsBtn');
        const originalText = btn.textContent;
        btn.textContent = 'Saving...';
        btn.disabled = true;

        try {
            const res = await fetch('../../BackEnd/admin/save_questions.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    material_id: parseInt(materialId),
                    questions: addedQuestions
                })
            });
            const data = await res.json();

            if (data.success) {
                alert(`Saved ${data.data.saved_count} questions successfully to the database!`);
                addedQuestions = [];
                renderQuestionsInList();
            } else {
                alert(data.message);
            }
        } catch (err) {
            alert('Connection error.');
        } finally {
            btn.textContent = originalText;
            btn.disabled = false;
        }
    });

    // إعداد أزرار التوجل
    function setupToggleGroup(groupId) {
        const group = document.getElementById(groupId);
        if (!group) return;
        const buttons = group.querySelectorAll('button');
        buttons.forEach(btn => {
            btn.addEventListener('click', () => {
                buttons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            });
        });
    }
    setupToggleGroup('difficultyGroup');
    setupToggleGroup('typeGroup');

    // إضافة اختيار جديد
    const addOptBtn = document.getElementById('addOptBtn');
    let optionCount = 4;
    const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
    addOptBtn.addEventListener('click', () => {
        if (optionCount >= letters.length) return;
        const letter = letters[optionCount];
        const newRow = document.createElement('div');
        newRow.className = 'opt-row';
        newRow.innerHTML = `
            <input type="radio" name="correct_answer" value="" style="margin-right: 10px; transform: scale(1.5); accent-color: var(--primary); cursor: pointer;">
            <span class="opt-letter">${letter}</span>
            <input type="text" placeholder="Option ${letter}" class="opt-text">
            <button class="del-btn"><i class="fa-solid fa-trash-can"></i></button>
        `;
        document.getElementById('optionsList').appendChild(newRow);
        
        const radio = newRow.querySelector('input[type="radio"]');
        const textInput = newRow.querySelector('.opt-text');
        textInput.addEventListener('input', () => { radio.value = textInput.value; });
        
        optionCount++;
    });

    // مسح الاختيار
    document.getElementById('optionsList').addEventListener('click', (e) => {
        if (e.target.closest('.del-btn')) {
            e.target.closest('.opt-row').remove();
            optionCount--;
        }
    });

    // دالة بتتحدث لما تختار راديو
    document.getElementById('optionsList').addEventListener('change', (e) => {
        if (e.target.type === 'radio') {
            displayCorrectAnswer.value = e.target.value;
        }
    });
});