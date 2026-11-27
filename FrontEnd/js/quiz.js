document.addEventListener('DOMContentLoaded', () => {
    let selectedSubject = localStorage.getItem('selectedSubject');
    if(selectedSubject) document.querySelector('.header-section p').innerHTML = `Create a quiz for <b>${selectedSubject}</b>`;

    document.querySelectorAll('.mode-card').forEach(card => {
        card.addEventListener('click', function() { document.querySelectorAll('.mode-card').forEach(c => c.classList.remove('active')); this.classList.add('active'); });
    });
    document.querySelectorAll('.diff-btn').forEach(btn => {
        btn.addEventListener('click', function() { document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('active')); this.classList.add('active'); });
    });

    const dropdowns = document.querySelectorAll('.custom-dropdown');
    dropdowns.forEach(dropdown => {
        const selectedText = dropdown.querySelector('.selected-text');
        const options = dropdown.querySelectorAll('.dropdown-options li');
        dropdown.addEventListener('click', function(e) { if(e.target.tagName !== 'LI') dropdown.classList.toggle('open'); });
        options.forEach(option => {
            option.addEventListener('click', function() {
                selectedText.textContent = this.textContent;
                selectedText.style.color = "var(--dark-blue)"; 
                dropdown.classList.remove('open');
                if (dropdown.id === 'timerDropdown') localStorage.setItem('quizTime', parseInt(this.textContent));
                if (dropdown.id === 'questionsDropdown') localStorage.setItem('quizQuestionsCount', parseInt(this.textContent));
            });
        });
    });
    document.addEventListener('click', function(e) { dropdowns.forEach(dropdown => { if (!dropdown.contains(e.target)) dropdown.classList.remove('open'); }); });

    const uploadArea = document.getElementById('uploadArea');
    if(uploadArea) {
        uploadArea.addEventListener('click', () => document.getElementById('fileInput').click());
        document.getElementById('fileInput').addEventListener('change', () => {
            if (document.getElementById('fileInput').files.length > 0) {
                uploadArea.querySelector('h4').textContent = document.getElementById('fileInput').files[0].name;
                uploadArea.querySelector('p').textContent = "File uploaded successfully!";
                uploadArea.style.borderColor = "#28a745";
            }
        });
    }

    document.querySelector('.generate-btn').addEventListener('click', () => { window.location.href = 'exam.html'; });
});