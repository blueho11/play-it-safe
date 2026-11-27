document.addEventListener('DOMContentLoaded', () => {
    
    // 1. جلب النتيجة من الذاكرة (اللي حفظناها في صفحة الامتحان)
    let score = parseInt(localStorage.getItem('quizScore')) || 0;
    let total = parseInt(localStorage.getItem('quizTotal')) || 10;
    let wrong = parseInt(localStorage.getItem('quizWrong')) || 10;
    let percentage = parseFloat(localStorage.getItem('quizPercentage')) || 0;

    // 2. تحديث الأرقام في الصفحة
    document.getElementById('score-display').innerHTML = `<span class="score-purple">${score}</span><span class="score-black">/${total}</span>`;
    document.getElementById('correct-count').textContent = score;
    document.getElementById('wrong-count').textContent = wrong;

    // 3. تطبيق شرط النجاح أو الرسوب
    if (percentage >= 50) {
        // 🟢 حالة النجاح (50% أو أكثر)
        document.getElementById('main-title').textContent = "Congratulations!";
        document.getElementById('sub-title').textContent = "You have successfully completed the quiz!";
        // الكأس هيفضل ظاهر زي ما هو
    } else {
        // 🔴 حالة الرسوب (أقل من 50%)
        document.getElementById('main-title').textContent = "Keep Practicing!";
        document.getElementById('sub-title').textContent = "You didn't pass this time, but you can try again!";
        
        // إخفاء الكأس
        document.getElementById('trophy-container').style.display = 'none';
    }
});