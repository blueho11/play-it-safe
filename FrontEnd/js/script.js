document.addEventListener('DOMContentLoaded', () => {
    // ======= Dropdowns =======
    const dropdowns = document.querySelectorAll('.custom-dropdown');
    dropdowns.forEach(dropdown => {
        const selectedText = dropdown.querySelector('.selected-text');
        const options = dropdown.querySelectorAll('.dropdown-options li');
        dropdown.addEventListener('click', function(e) {
            if(e.target.tagName !== 'LI') dropdown.classList.toggle('open');
        });
        options.forEach(option => {
            option.addEventListener('click', function() {
                selectedText.textContent = this.textContent;
                selectedText.classList.add('has-value'); 
                dropdown.classList.remove('open');
                if (this.getAttribute('data-id')) dropdown.setAttribute('data-value', this.getAttribute('data-id'));
            });
        });
    });
    document.addEventListener('click', function(e) {
        dropdowns.forEach(dropdown => { if (!dropdown.contains(e.target)) dropdown.classList.remove('open'); });
    });

    // ======= Role Selection (Student / Admin) =======
    const btnStudent = document.getElementById('btnStudent');
    const btnAdmin = document.getElementById('btnAdmin');
    const studentFieldsRow = document.getElementById('studentFieldsRow');
    let currentRole = 'student'; 

    btnStudent.addEventListener('click', () => {
        currentRole = 'student';
        btnStudent.classList.add('active');
        btnAdmin.classList.remove('active');
        studentFieldsRow.style.display = 'flex';
    });

    btnAdmin.addEventListener('click', () => {
        currentRole = 'admin';
        btnAdmin.classList.add('active');
        btnStudent.classList.remove('active');
        studentFieldsRow.style.display = 'none';
    });

    // ======= Submit Form =======
    document.getElementById('setupForm').addEventListener('submit', async function(e) {
        e.preventDefault(); 
        
        const fullName = document.getElementById('username').value.trim();
        const studentId = document.getElementById('studentId').value.trim();
        const majorId = document.getElementById('majorDropdown').getAttribute('data-value');
        const levelId = document.getElementById('levelDropdown').getAttribute('data-value');

        if (!fullName || !studentId) {
            return alert('Please enter your Full Name and University ID.');
        }
        if (currentRole === 'student' && (!majorId || !levelId)) {
            return alert('Please select your Major and Level.');
        }

        const submitBtn = this.querySelector('.submit-btn');
        const originalText = submitBtn.innerHTML;
        submitBtn.innerHTML = 'Loading...';
        submitBtn.disabled = true;

        try {
            const response = await fetch('../../BackEnd/auth/login_or_register.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_id: studentId,
                    full_name: fullName,
                    role: currentRole,
                    major_id: currentRole === 'admin' ? 1 : majorId,
                    level_id: currentRole === 'admin' ? 420230 : levelId
                })
            });
            
            const result = await response.json();

            if (result.success) {
                localStorage.setItem('user_id', result.data.user_id);
                localStorage.setItem('userName', result.data.full_name);
                localStorage.setItem('userRole', result.data.role);
                localStorage.setItem('userMajorId', currentRole === 'admin' ? 1 : majorId); // 👈 السطر ده
                localStorage.setItem('userMajor', currentRole === 'admin' ? 'Computer Science (CS)' : document.querySelector('#majorDropdown .selected-text').textContent);
                localStorage.setItem('userLevel', currentRole === 'admin' ? 'Level 4' : document.querySelector('#levelDropdown .selected-text').textContent);

                if (result.data.role === 'ADMIN') window.location.href = 'admin.html';
                else window.location.href = 'dashboard.html';
            } else {
                alert(result.message);
                submitBtn.innerHTML = originalText;
                submitBtn.disabled = false;
            }
        } catch (error) {
            console.error('Error:', error);
            alert('Connection error. Please make sure XAMPP (Apache) is running.');
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    });
});